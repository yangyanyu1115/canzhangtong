# 🍜 餐账通 SaaS

餐饮管理工具 · 账单 + 采购 + 排班一体化

## 当前状态

**MVP v0.1** - 已完成账单模块的可运行版本
- ✅ 用户注册/登录
- ✅ 多店铺管理
- ✅ 账单上传(支持微信/支付宝/美团/饿了么 xlsx)
- ✅ 月度报表(收入/支出/分类/趋势)
- ✅ CSV 导出

## 技术栈

| 层 | 选型 |
|---|---|
| 前端 | Next.js 14 + Tailwind + ECharts |
| 后端 | Next.js API Routes (Node.js runtime) |
| 数据库 | PostgreSQL (Prisma) |
| 认证 | JWT + bcrypt |
| 文件解析 | xlsx |
| 部署 | Vercel + Vercel Postgres |

## 本地开发

```bash
# 1. 安装依赖
npm install

# 2. 配置数据库(SQLite 本地开发)
#    见 prisma/schema.prisma,本地用 SQLite,生产用 PostgreSQL

# 3. 初始化数据库
npx prisma db push
npx prisma generate
node prisma/seed.js

# 4. 启动
npm run dev
```

打开 http://localhost:3000

**演示账号:** demo@canzhangtong.com / demo123

## 部署到 Vercel

详见 [DEPLOY.md](./DEPLOY.md)

## 目录结构

```
canzhangtong/
├── app/                    # Next.js App Router
│   ├── api/                # API 路由
│   │   ├── auth/           # 登录注册
│   │   ├── billing/        # 账单上传/管理
│   │   ├── stores/         # 店铺
│   │   └── transactions/   # 交易查询
│   ├── billing/            # 账单页面
│   │   ├── page.tsx        # 上传
│   │   └── report/         # 报表
│   ├── dashboard/          # 老板驾驶舱
│   ├── login/              # 登录
│   └── layout.tsx
├── lib/                    # 工具库
│   ├── auth.ts             # JWT 认证
│   ├── parser.ts           # 账单解析
│   └── prisma.ts
├── prisma/
│   ├── schema.prisma       # 数据库模型
│   └── seed.js             # 种子数据
├── vercel.json             # Vercel 配置
└── package.json
```

## 注意事项

- 生产环境必须设置 `JWT_SECRET` 环境变量
- 生产环境必须设置 `DATABASE_URL` 环境变量(Vercel Postgres 会自动注入)
- 文件上传目前无大小限制,生产环境需要限制(50MB 以内)
