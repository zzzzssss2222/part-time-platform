import { config } from 'dotenv'
import { resolve } from 'node:path'

// 测试环境使用独立 schema，避免污染开发数据
config({ path: resolve(process.cwd(), '.env.test'), override: true })
