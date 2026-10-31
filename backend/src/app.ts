import 'dotenv/config'
import { PrismaClient } from './generated/prisma/client'
import express from 'express'
import cors from 'cors'

const prisma = new PrismaClient()
const app = express()
const PORT = 3000

// 开发阶段允许本地前端访问
app.use(cors({
  origin: 'http://localhost:5173',
}))

// 让 Express 能够解析 JSON 请求体
app.use(express.json())

// 岗位列表接口
app.get('/api/jobs', async (req, res) => {
  try {
    const keyword =
      typeof req.query.keyword === 'string'
        ? req.query.keyword.trim()
        : ''

    const jobs = await prisma.job.findMany({
      where: keyword
        ? {
            OR: [
              {
                title: {
                  contains: keyword,
                  mode: 'insensitive',
                },
              },
              {
                location: {
                  contains: keyword,
                  mode: 'insensitive',
                },
              },
              {
                type: {
                  contains: keyword,
                  mode: 'insensitive',
                },
              },
            ],
          }
        : undefined,
      orderBy: {
        id: 'asc',
      },
    })

    res.json({
      success: true,
      total: jobs.length,
      data: jobs,
    })
  } catch (error) {
    console.error('获取岗位列表失败：', error)
    res.status(500).json({
      success: false,
      message: '获取岗位列表失败',
    })
  }
})

// 统一处理未知接口
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: '接口不存在',
  })
})

// 只有直接运行时才启动端口；被测试导入时不监听，避免端口冲突
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`兼职直聘后端已启动：http://localhost:${PORT}`)
  })
}

export default app
