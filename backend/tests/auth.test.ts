import { beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import app from '../src/app'
import { prisma } from '../src/lib/prisma'

const JWT_SECRET = process.env.JWT_SECRET as string
const EMAIL = 'alice@example.com'
const PASSWORD = 'password123'

async function register(overrides: Record<string, unknown> = {}) {
  return request(app)
    .post('/api/auth/register')
    .send({ email: EMAIL, password: PASSWORD, ...overrides })
}

async function registerAndLogin() {
  await register()
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: EMAIL, password: PASSWORD })

  return res.body.data as {
    token: string
    user: { id: number; email: string; role: string }
  }
}

beforeEach(async () => {
  await prisma.user.deleteMany()
})

describe('POST /api/auth/register', () => {
  it('注册成功返回 201，且响应中不含密码或哈希', async () => {
    const res = await register()

    expect(res.status).toBe(201)
    expect(res.body).toEqual({
      success: true,
      data: { id: expect.any(Number), email: EMAIL, role: 'seeker' },
    })
    expect(JSON.stringify(res.body)).not.toMatch(/password/i)
  })

  it('库里存的是 bcrypt 哈希，不是明文', async () => {
    await register()

    const user = await prisma.user.findUnique({ where: { email: EMAIL } })

    expect(user).not.toBeNull()
    expect(user!.passwordHash).not.toBe(PASSWORD)
    expect(await bcrypt.compare(PASSWORD, user!.passwordHash)).toBe(true)
  })

  it('邮箱大小写与首尾空白会被归一化', async () => {
    const res = await register({ email: '  Alice@Example.COM  ' })

    expect(res.status).toBe(201)
    expect(res.body.data.email).toBe(EMAIL)

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ALICE@example.com', password: PASSWORD })

    expect(login.status).toBe(200)
  })

  it('重复邮箱返回 409', async () => {
    await register()
    const res = await register({ email: 'ALICE@example.com' })

    expect(res.status).toBe(409)
    expect(res.body).toEqual({ success: false, message: '邮箱已注册' })
  })

  it('客户端传 role 会被忽略，始终是 seeker', async () => {
    await register({ role: 'admin' })

    const user = await prisma.user.findUnique({ where: { email: EMAIL } })
    expect(user!.role).toBe('seeker')
  })

  it('email 缺失或不是字符串返回 400', async () => {
    for (const email of [undefined, '', '   ', 123, ['a@b.com']]) {
      const res = await register({ email })

      expect(res.status).toBe(400)
      expect(res.body.message).toBe('邮箱不能为空')
    }
  })

  it('email 格式非法返回 400', async () => {
    for (const email of ['abc', 'a b@c.com', 'a@b', '@b.com', `${'a'.repeat(250)}@b.com`]) {
      const res = await register({ email })

      expect(res.status).toBe(400)
      expect(res.body.message).toBe('邮箱格式不合法')
    }
  })

  it('password 缺失或不是字符串返回 400', async () => {
    for (const password of [undefined, '', 12345678]) {
      const res = await register({ password })

      expect(res.status).toBe(400)
      expect(res.body.message).toBe('密码不能为空')
    }
  })

  it('密码少于 8 位返回 400', async () => {
    const res = await register({ password: '1234567' })

    expect(res.status).toBe(400)
    expect(res.body.message).toBe('密码长度不能少于 8 位')
  })

  it('密码超过 72 字节返回 400（73 个 ASCII 字符）', async () => {
    const res = await register({ password: 'a'.repeat(73) })

    expect(res.status).toBe(400)
    expect(res.body.message).toBe('密码过长（最多 72 字节，约 24 个汉字）')
  })

  it('25 个汉字（75 字节）超过上限', async () => {
    const res = await register({ password: '密'.repeat(25) })

    expect(res.status).toBe(400)
    expect(res.body.message).toBe('密码过长（最多 72 字节，约 24 个汉字）')
  })

  it('8 位、72 个 ASCII 字符、24 个汉字都能注册', async () => {
    for (const password of ['12345678', 'a'.repeat(72), '密'.repeat(24)]) {
      const res = await register({ password, email: `u${password.length}${password[0]}@example.com` })

      expect(res.status).toBe(201)
    }
  })

  it('body 不是普通对象返回 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('[1, 2]')

    expect(res.status).toBe(400)
    expect(res.body.message).toBe('请求参数不合法')
  })

  it('畸形 JSON 返回统一格式的 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"email": ')

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ success: false, message: '请求体不是合法 JSON' })
  })
})

describe('POST /api/auth/login', () => {
  it('登录成功返回 token 和用户信息', async () => {
    await register()

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: EMAIL, password: PASSWORD })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(typeof res.body.data.token).toBe('string')
    expect(res.body.data.user).toEqual({
      id: expect.any(Number),
      email: EMAIL,
      role: 'seeker',
    })
    expect(JSON.stringify(res.body)).not.toMatch(/password/i)
  })

  it('token 为 HS256，sub 是用户 id，有效期 7 天', async () => {
    await register()
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: EMAIL, password: PASSWORD })

    const payload = jwt.verify(login.body.data.token, JWT_SECRET, {
      algorithms: ['HS256'],
    }) as jwt.JwtPayload

    expect(payload.sub).toBe(String(login.body.data.user.id))
    expect(payload.email).toBe(EMAIL)
    expect(payload.role).toBe('seeker')
    expect((payload.exp as number) - (payload.iat as number)).toBe(7 * 24 * 3600)
  })

  it('密码错误和邮箱不存在返回完全相同的 401', async () => {
    await register()

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: EMAIL, password: 'wrong-password' })
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: PASSWORD })

    expect(wrongPassword.status).toBe(401)
    expect(unknownEmail.status).toBe(401)
    expect(wrongPassword.body).toEqual({ success: false, message: '邮箱或密码错误' })
    expect(unknownEmail.body).toEqual(wrongPassword.body)
  })

  it('登录同样校验入参格式', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: EMAIL, password: '1234567' })

    expect(res.status).toBe(400)
    expect(res.body.message).toBe('密码长度不能少于 8 位')
  })
})

describe('GET /api/auth/me', () => {
  it('携带合法 token 返回当前用户', async () => {
    const { token, user } = await registerAndLogin()

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ success: true, data: user })
  })

  it('没有 Authorization 头返回 401', async () => {
    const res = await request(app).get('/api/auth/me')

    expect(res.status).toBe(401)
    expect(res.body).toEqual({ success: false, message: '未提供登录凭证' })
  })

  it('不是 Bearer 格式返回 401', async () => {
    for (const header of ['abc', 'Bearer', 'Token abc']) {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', header)

      expect(res.status).toBe(401)
      expect(res.body.message).toBe('登录凭证格式错误')
    }
  })

  it('乱码 token 返回 401 登录凭证无效', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer abc.def.ghi')

    expect(res.status).toBe(401)
    expect(res.body.message).toBe('登录凭证无效')
  })

  it('过期 token 返回 401 登录凭证已过期', async () => {
    const { user } = await registerAndLogin()
    const expired = jwt.sign({ email: EMAIL, role: 'seeker' }, JWT_SECRET, {
      subject: String(user.id),
      expiresIn: -1,
    })

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expired}`)

    expect(res.status).toBe(401)
    expect(res.body.message).toBe('登录凭证已过期')
  })

  it('签名不合法返回 401 登录凭证无效', async () => {
    const { user } = await registerAndLogin()
    const forged = jwt.sign(
      { email: EMAIL, role: 'seeker' },
      'another-secret-0123456789abcdef0123456789',
      { subject: String(user.id), expiresIn: '7d' },
    )

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${forged}`)

    expect(res.status).toBe(401)
    expect(res.body.message).toBe('登录凭证无效')
  })

  it('sub 不是数字返回 401 登录凭证无效', async () => {
    const forged = jwt.sign({ email: EMAIL }, JWT_SECRET, {
      subject: 'not-a-number',
      expiresIn: '7d',
    })

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${forged}`)

    expect(res.status).toBe(401)
    expect(res.body.message).toBe('登录凭证无效')
  })

  it('token 合法但用户已删除返回 401', async () => {
    const { token } = await registerAndLogin()
    await prisma.user.deleteMany()

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(401)
    expect(res.body.message).toBe('登录凭证无效')
  })
})
