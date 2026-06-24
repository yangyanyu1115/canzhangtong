import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getSession();
  if (!session) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const stores = await prisma.store.findMany({
    where: { ownerId: session.userId },
    orderBy: { createdAt: 'asc' },
  });
  return NextResponse.json({ stores });
}

export async function POST(req: NextRequest) {
  const session = getSession();
  if (!session) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const { name, address } = await req.json();
  if (!name) return NextResponse.json({ error: '店铺名必填' }, { status: 400 });
  const store = await prisma.store.create({
    data: { name, address, ownerId: session.userId },
  });
  return NextResponse.json({ store });
}
