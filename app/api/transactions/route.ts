import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = getSession();
  if (!session) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const storeId = searchParams.get('storeId');
  const month = searchParams.get('month'); // YYYY-MM
  if (!storeId) return NextResponse.json({ error: 'storeId 必填' }, { status: 400 });

  const where: any = { storeId };
  if (month) {
    const [y, m] = month.split('-').map(Number);
    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 1);
    where.date = { gte: start, lt: end };
  }

  const transactions = await prisma.transaction.findMany({
    where,
    orderBy: { date: 'asc' },
    take: 5000,
  });
  return NextResponse.json({ transactions });
}
