import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { parseBill } from '@/lib/parser';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const session = getSession();
  if (!session) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const storeId = searchParams.get('storeId');
  if (!storeId) return NextResponse.json({ error: 'storeId 必填' }, { status: 400 });
  const bills = await prisma.bill.findMany({
    where: { storeId },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ bills });
}

export async function POST(req: NextRequest) {
  const session = getSession();
  if (!session) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get('file') as File;
  const storeId = formData.get('storeId') as string;
  if (!file || !storeId) {
    return NextResponse.json({ error: '参数不完整' }, { status: 400 });
  }

  // 验证 store 归属
  const store = await prisma.store.findFirst({
    where: { id: storeId, ownerId: session.userId },
  });
  if (!store) return NextResponse.json({ error: '店铺不存在' }, { status: 404 });

  // 解析文件
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(new Uint8Array(buffer), { type: 'array', cellDates: true });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1, raw: false, dateNF: 'yyyy-mm-dd' });

  const { platform, month, transactions } = parseBill(rows, file.name);
  if (transactions.length === 0) {
    return NextResponse.json({ error: '未识别到有效交易数据,请检查文件格式' }, { status: 400 });
  }

  // 保存 Bill + Transactions
  const totalAmount = transactions.reduce((s, t) => s + (t.isIncome ? t.amount : -t.amount), 0);
  const bill = await prisma.bill.create({
    data: {
      storeId,
      fileName: file.name,
      platform,
      month,
      count: transactions.length,
      totalAmount,
      rawData: JSON.stringify(transactions.slice(0, 50)), // 仅存样本
    },
  });

  for (const t of transactions) {
    await prisma.transaction.create({
      data: {
        storeId,
        date: new Date(t.date),
        amount: t.amount,
        isIncome: t.isIncome,
        category: t.category,
        description: t.description,
        platform: t.platform,
        billId: bill.id,
      },
    });
  }

  return NextResponse.json({ ok: true, bill, parsed: { count: transactions.length, platform, month } });
}

export async function DELETE(req: NextRequest) {
  const session = getSession();
  if (!session) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const billId = searchParams.get('id');
  if (!billId) return NextResponse.json({ error: 'billId 必填' }, { status: 400 });

  const bill = await prisma.bill.findUnique({
    where: { id: billId },
    include: { store: true },
  });
  if (!bill || bill.store.ownerId !== session.userId) {
    return NextResponse.json({ error: '账单不存在' }, { status: 404 });
  }
  await prisma.transaction.deleteMany({ where: { billId } });
  await prisma.bill.delete({ where: { id: billId } });
  return NextResponse.json({ ok: true });
}
