import { Router, type NextFunction, type Request, type Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt, { TokenExpiredError, type SignOptions } from 'jsonwebtoken'
import { prisma } from '../lib/prisma'

const BCRYPT_ROUNDS = 10
const TOKEN_TTL: SignOptions['expiresIn'] = '7d'
const JWT_SECRET = process.env.JWT_SECRET

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('缺少或过短的 JWT_SECRET 环境变量（至少 32 个字符）')
}

// 用户不存在时也跑一次 bcrypt 比较，抹平响应时延，避免被用来枚举账号
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', BCRYPT_ROUNDS)

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface AuthUser {
  id: number
  email: string
  role: string
}

export interface AuthedRequest extends Request {
  user?: AuthUser
}

type ValidatedCredentials =
  | { ok: true; email: string; password: string }
  | { ok: false; message: string }

function validateCredentials(body: unknown): ValidatedCredentials {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { ok: false, message: '请求参数不合法' }
  }

  const { email, password } = body as Record<string, unknown>

  if (typeof email !== 'string' || email.trim() === '') {
    return { ok: false, message: '邮箱不能为空' }
  }

  const normalizedEmail = email.trim().toLowerCase()

  if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
    return { ok: false, message: '邮箱格式不合法' }
  }

  if (typeof password !== 'string' || password === '') {
    return { ok: false, message: '密码不能为空' }
  }

  if (Array.from(password).length < 8) {
    return { ok: false, message: '密码长度不能少于 8 位' }
  }

  // bcrypt 只使用前 72 个字节，必须按字节拒绝，否则密码尾部会被静默截断
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return { ok: false, message: '密码过长（最多 72 字节，约 24 个汉字）' }
  }

  return { ok: true, email: normalizedEmail, password }
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'P2002'
  )
}

function signToken(user: AuthUser): string {
  return jwt.sign({ email: user.email, role: user.role }, JWT_SECRET, {
    subject: String(user.id),
    expiresIn: TOKEN_TTL,
    algorithm: 'HS256',
  })
}

type AuthResult =
  | { ok: true; user: AuthUser }
  | { ok: false; status: 401 | 500; message: string }

// requireAuth 和 optionalAuth 共用的解析流程：读头 → 验签 → 回查用户
async function resolveAuth(req: Request): Promise<AuthResult> {
  const header = req.headers.authorization

  if (!header) {
    return { ok: false, status: 401, message: '未提供登录凭证' }
  }

  if (!header.startsWith('Bearer ')) {
    return { ok: false, status: 401, message: '登录凭证格式错误' }
  }

  const token = header.slice('Bearer '.length).trim()

  if (!token) {
    return { ok: false, status: 401, message: '登录凭证格式错误' }
  }

  let subject: unknown

  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })

    if (typeof payload === 'string') {
      return { ok: false, status: 401, message: '登录凭证无效' }
    }

    subject = payload.sub
  } catch (error) {
    const message =
      error instanceof TokenExpiredError ? '登录凭证已过期' : '登录凭证无效'
    return { ok: false, status: 401, message }
  }

  const userId = Number(subject)

  if (!Number.isInteger(userId) || userId < 1 || userId > 2147483647) {
    return { ok: false, status: 401, message: '登录凭证无效' }
  }

  try {
    // 回查数据库：用户被删除或角色变更后立即生效，不依赖 token 里的旧快照
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true },
    })

    if (!user) {
      return { ok: false, status: 401, message: '登录凭证无效' }
    }

    return { ok: true, user }
  } catch (error) {
    console.error('查询登录用户失败：', error)
    return { ok: false, status: 500, message: '获取当前用户失败' }
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const result = await resolveAuth(req)

  if (!result.ok) {
    return res
      .status(result.status)
      .json({ success: false, message: result.message })
  }

  ;(req as AuthedRequest).user = result.user
  next()
}

// 用于公开接口：带了有效 token 就把用户挂到 req.user，没带或无效都静默放行
export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const result = await resolveAuth(req)

  if (result.ok) {
    ;(req as AuthedRequest).user = result.user
  }

  next()
}

export const authRouter = Router()

authRouter.post('/register', async (req, res) => {
  const input = validateCredentials(req.body)

  if (!input.ok) {
    return res.status(400).json({ success: false, message: input.message })
  }

  try {
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS)

    // 不先查后插：直接依赖唯一索引，并发注册也不会产生重复账号
    const user = await prisma.user.create({
      data: { email: input.email, passwordHash, role: 'seeker' },
      select: { id: true, email: true, role: true },
    })

    res.status(201).json({ success: true, data: user })
  } catch (error) {
    if (isUniqueViolation(error)) {
      return res.status(409).json({ success: false, message: '邮箱已注册' })
    }

    console.error('注册失败：', error)
    res.status(500).json({ success: false, message: '注册失败' })
  }
})

authRouter.post('/login', async (req, res) => {
  const input = validateCredentials(req.body)

  if (!input.ok) {
    return res.status(400).json({ success: false, message: input.message })
  }

  try {
    const user = await prisma.user.findUnique({ where: { email: input.email } })
    const passwordMatches = await bcrypt.compare(
      input.password,
      user?.passwordHash ?? DUMMY_HASH,
    )

    // 邮箱不存在和密码错误用同一句文案，避免被用来枚举账号
    if (!user || !passwordMatches) {
      return res.status(401).json({ success: false, message: '邮箱或密码错误' })
    }

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      role: user.role,
    }

    res.json({
      success: true,
      data: { token: signToken(authUser), user: authUser },
    })
  } catch (error) {
    console.error('登录失败：', error)
    res.status(500).json({ success: false, message: '登录失败' })
  }
})

authRouter.get('/me', requireAuth, (req, res) => {
  const user = (req as AuthedRequest).user

  if (!user) {
    return res.status(401).json({ success: false, message: '登录凭证无效' })
  }

  res.json({ success: true, data: user })
})
