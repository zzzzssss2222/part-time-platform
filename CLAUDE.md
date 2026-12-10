# 兼职直聘（part-time-platform）

一个兼职岗位展示与搜索的练手项目，目标是走通从开发到部署的完整链路。

## 项目结构

```
backend/     Express + Prisma API
frontend/    Vue 3 单页应用
.github/     GitHub Actions CI
```

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Vue 3 + TypeScript + Vite + vue-router 4 |
| 后端 | Express 5 + TypeScript（tsx 直接运行） |
| 鉴权 | JWT（jsonwebtoken，HS256，有效期 7 天）+ bcryptjs 密码哈希 |
| 数据 | PostgreSQL 16 + Prisma 6 |
| 测试 | Vitest + supertest |
| 部署 | Nginx + pm2 + Docker（PostgreSQL 容器） |

## 本地开发

后端（端口 3000）：

```bash
cd backend
npm run dev
```

`backend/.env` 除 `DATABASE_URL` 外还需要 `JWT_SECRET`（至少 32 个字符），缺失时后端启动即报错。

前端（端口 5173，`/api` 由 Vite proxy 转发到 3000）：

```bash
cd frontend
npm run dev
```

## 接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/jobs` | 岗位列表，游标分页（`keyword`、`cursor`、`limit`） |
| GET | `/api/jobs/:id` | 岗位详情；非法 id 返回 400，查无返回 404 |
| POST | `/api/auth/register` | 注册（`email`、`password`），返回 201 与用户信息，不返回密码 |
| POST | `/api/auth/login` | 登录，返回 JWT 与用户信息；邮箱不存在与密码错误统一 401 |
| GET | `/api/auth/me` | 当前用户，需 `Authorization: Bearer <token>` |
| POST | `/api/jobs/:id/applications` | 投递岗位，需登录；重复投递 409 |
| DELETE | `/api/jobs/:id/applications` | 撤销投递，需登录；硬删除，撤销后可重新投递 |
| GET | `/api/applications` | 我的投递列表，需登录，游标分页，最新在前 |
| 任意 | 其他路径 | 兜底中间件返回 404 `接口不存在` |

- 列表分页：`limit` 默认 20（取值 1–50），`cursor` 传上一页响应里的 `nextCursor`；响应含 `total`、`nextCursor`、`hasMore`
- 密码规则：8 个字符起，UTF-8 编码不超过 72 字节（bcrypt 上限）；邮箱存储前 trim 并转小写
- token 为 HS256、7 天有效；401 文案按「缺失 / 格式错误 / 过期 / 无效」区分
- 完整契约见 `docs/openapi.yaml`（OpenAPI 3.0.3）

## 数据库

- 连接串在 `backend/.env` 的 `DATABASE_URL`，不要提交到仓库
- 模型定义：`backend/prisma/schema.prisma`（`Job`、`User`、`Application`）
- 修改模型后：

```bash
cd backend
npx prisma migrate dev --name <变更说明>
```

- 写入示例数据：`npx tsx src/seed.ts`

**注意**：Prisma Client 生成在 `backend/src/generated/prisma`，该目录已被 gitignore。新克隆项目后必须先执行：

```bash
cd backend
npx prisma generate
```

## 测试

```bash
cd backend
npm test        # 单次运行
npm run test:watch
```

- 测试使用独立 schema `ptp_test`（见 `backend/.env.test`），不会污染开发数据
- `tests/global-setup.ts` 会在每次跑测试前自动执行 migration 并写入固定 fixtures（3 条岗位）
- `src/app.ts` 用 `require.main === module` 守卫监听逻辑，测试导入时不会占用端口
- 目前覆盖：列表分页与关键词、详情 200/400/404、兜底 404，注册 / 登录 / me 的全部成功与错误分支，以及投递、我的投递列表与撤销（共 65 条）
- `JWT_SECRET` 在 CI 里由 workflow 的 `env` 提供；本地在 `.env.test` 里配置

## CI

`.github/workflows/ci.yml`：push 到 `main` 或开 PR 时触发，在临时 Ubuntu 机器上启动 PostgreSQL 服务容器，执行 `npm ci` → `prisma generate` → `npm test`。

## 部署

生产环境为腾讯云轻量服务器（Ubuntu 24.04），访问方式不记录在仓库中。

- 前端构建产物托管在 `/var/www/part-time-platform`，Nginx 同时把 `/api` 反代到 `127.0.0.1:3000`
- 后端由 pm2 以 `ptp-api` 名称守护
- 数据库是 Docker 容器 `ptp-postgres`，只监听 `127.0.0.1:5432`，数据卷 `ptp_pgdata`
- 目前是手动部署：传代码 → `npm ci` → 构建 → 同步静态文件 → 重载 Nginx
- **打包上传代码时必须排除 `backend/.env`**：服务器上的 `.env` 连生产库（用户 `ptp`），本地 `.env` 连开发库（用户 `postgres`），覆盖后所有接口立刻 500
- 只改后端代码、没动依赖和 schema 时，上传后 `pm2 restart ptp-api` 即可，不必 `npm ci` / `prisma generate`
- 前端用 history 路由，Nginx 已配 `try_files $uri $uri/ /index.html`，刷新 `/jobs/1` 这类地址不会 404

## 约定

- 接口统一返回 `{ success, total?, data?, message? }`
- 前端调用 API 一律使用相对路径 `/api/...`，不要写死 `localhost`
- 提交信息用中文，功能类提交以 `feat:` / `fix:` / `chore:` 开头
- 分支：`main` 为主分支，功能开发用 `feature/<名称>`
- 不要提交 `.env`、`.env.test`、`node_modules`

## 已知待办

- `salary`、`location` 是字符串，无法按薪资排序或按区筛选
- 前端从列表进详情再返回时，搜索关键词和滚动位置不会保留
- 投递记录只有「已投递」一种状态，不能填写附言，也没有招聘方审核（撤销已支持，为硬删除）
- 线上库混有约 1 万条「测试…」造数数据，需要清理
- 没有结构化日志、监控与备份策略
