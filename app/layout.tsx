import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '餐账通 - 餐饮管理 SaaS',
  description: '账单 + 采购 + 排班一体化',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
