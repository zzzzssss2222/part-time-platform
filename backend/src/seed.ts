import 'dotenv/config'
import { PrismaClient } from './generated/prisma/client'

const prisma = new PrismaClient()

async function main() {
  const jobs = [
    {
      title: '周末餐厅服务员',
      salary: '150–200 元/天',
      location: '上海 · 静安区',
      time: '周末兼职',
      type: '餐饮服务',
    },
    {
      title: '电商仓库打包员',
      salary: '22–28 元/小时',
      location: '上海 · 闵行区',
      time: '晚班兼职',
      type: '仓储物流',
    },
    {
      title: '商场活动协助',
      salary: '180 元/天',
      location: '上海 · 徐汇区',
      time: '短期兼职',
      type: '活动执行',
    },
  ]

  for (const job of jobs) {
    await prisma.job.upsert({
      where: { id: jobs.indexOf(job) + 1 },
      update: job,
      create: job,
    })
  }

  console.log('岗位示例数据写入完成')
}

main()
  .catch((error) => {
    console.error('写入岗位数据失败：', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
