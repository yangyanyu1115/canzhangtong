# 部署指南

## 1. 准备 GitHub 仓库

```bash
git init
git add .
git commit -m "initial commit"
git branch -M main
git remote add origin https://github.com/你的用户名/canzhangtong.git
git push -u origin main
```

## 2. 在 Vercel 创建项目

1. 打开 https://vercel.com,用 GitHub 登录
2. 点 **Add New → Project**
3. 选择刚才创建的仓库
4. 点 **Deploy**(不用改配置)

## 3. 创建 Vercel Postgres

1. 进入项目 → **Storage** 标签
2. 点 **Create Database** → 选 **Postgres** → 选 **Hobby**(免费)
3. 命名后点 **Create**
4. 在 Connect 项目里勾选你的 canzhangtong 项目
5. 点 **Connect**

会自动注入 `DATABASE_URL`、`POSTGRES_URL` 等环境变量。

## 4. 配置环境变量

进入项目 → **Settings** → **Environment Variables**:

| Key | Value |
|---|---|
| `JWT_SECRET` | 一串随机字符串(如 `openssl rand -hex 32`) |

## 5. 初始化数据库

Vercel 部署完成后,在本地连接生产数据库初始化:

```bash
# 把 Vercel 提供的 DATABASE_URL 复制到本地 .env
echo "DATABASE_URL=postgres://..." > .env

npx prisma db push
node prisma/seed.js
```

## 6. 重新部署

触发 Vercel 重新部署即可。或者直接 push 代码触发。

## 7. 访问

Vercel 会给你一个 `https://canzhangtong-xxx.vercel.app` 的链接,任何人都能访问。
