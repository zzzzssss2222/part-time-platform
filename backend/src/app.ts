
import express from 'express'
import cors from 'cors'

const app = express()
const PORT = 3000

// 开发阶段允许本地前端访问
app.use(cors({
  origin: 'http://localhost:5173',
}))

// 让 Express 能够解析 JSON 请求体
app.use(express.json())

// 演示岗位数据：后续会改为从数据库读取
const jobs = [
  {
    id: 1,
    title: '周末餐厅服务员',
    salary: '150–200 元/天',
    location: '上海 · 静安区',
    time: '周末兼职',
    type: '餐饮服务',
  },
  {
    id: 2,
    title: '电商仓库打包员',
    salary: '22–28 元/小时',
    location: '上海 · 闵行区',
    time: '晚班兼职',
    type: '仓储物流',
  },
  {
    id: 3,
    title: '商场活动协助',
    salary: '180 元/天',
    location: '上海 · 徐汇区',
    time: '短期兼职',
    type: '活动执行',
  },
]

// 健康检查接口：检查服务是否运行
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: '兼职直聘后端运行正常',
  })
})

// 岗位列表接口
app.get('/api/jobs', (req, res) => {
  const keyword = String(req.query.keyword ?? '')
    .trim()
    .toLowerCase()

  const result = jobs.filter((job) => {
    const searchableText =
      `${job.title} ${job.location} ${job.type}`.toLowerCase()

    return searchableText.includes(keyword)
  })

  res.json({
    success: true,
    total: result.length,
    data: result,
  })
})

// 统一处理未知接口
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: '接口不存在',
  })
})

app.listen(PORT, () => {
  console.log(`兼职直聘后端已启动：http://localhost:${PORT}`)
})
