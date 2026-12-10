import { execSync } from 'node:child_process'
import { config } from 'dotenv'
import { resolve } from 'node:path'

export default async function setup() {
  config({ path: resolve(process.cwd(), '.env.test'), override: true })

  execSync('npx --no-install prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env },
  })

  const { PrismaClient } = await import('../src/generated/prisma/client')
  const prisma = new PrismaClient()

  await prisma.application.deleteMany()
  await prisma.user.deleteMany()
  await prisma.job.deleteMany()
  await prisma.job.createMany({
    data: [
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
    ],
  })

  await prisma.$disconnect()
}
