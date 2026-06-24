const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  // 创建示例用户
  const password = await bcrypt.hash('demo123', 10);
  const user = await prisma.user.upsert({
    where: { email: 'demo@canzhangtong.com' },
    update: {},
    create: {
      email: 'demo@canzhangtong.com',
      password,
      name: '示例老板',
      role: 'owner',
    },
  });

  // 创建示例店铺
  const store = await prisma.store.create({
    data: {
      name: '总店(示例)',
      address: '北京市朝阳区xxx',
      ownerId: user.id,
    },
  });

  // 创建示例交易数据
  const now = new Date();
  const sampleTx = [
    { amount: 2850, isIncome: true, category: '收入', desc: '美团订单收入' },
    { amount: 1280, isIncome: true, category: '收入', desc: '堂食收入' },
    { amount: 580, isIncome: false, category: '餐饮', desc: '午餐食材采购' },
    { amount: 1200, isIncome: false, category: '餐饮', desc: '晚餐食材采购' },
    { amount: 8000, isIncome: false, category: '人工', desc: '员工工资' },
    { amount: 4500, isIncome: false, category: '房租', desc: '店面租金' },
    { amount: 380, isIncome: false, category: '水电', desc: '水电费' },
    { amount: 120, isIncome: false, category: '交通', desc: '打车配送' },
  ];

  for (const t of sampleTx) {
    const d = new Date(now.getFullYear(), now.getMonth(), Math.floor(Math.random() * 28) + 1);
    await prisma.transaction.create({
      data: {
        storeId: store.id,
        date: d,
        amount: t.amount,
        isIncome: t.isIncome,
        category: t.category,
        description: t.desc,
        platform: 'sample',
      },
    });
  }

  console.log('✅ 种子数据创建完成');
  console.log('   登录账号: demo@canzhangtong.com / demo123');
}

main().catch(console.error).finally(() => prisma.$disconnect());
