'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

export default function ReportPage() {
  const router = useRouter();
  const [stores, setStores] = useState<any[]>([]);
  const [currentStore, setCurrentStore] = useState<any>(null);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [transactions, setTransactions] = useState<any[]>([]);
  const [stats, setStats] = useState({ income: 0, expense: 0, count: 0 });
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [dailyData, setDailyData] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/stores').then(r => r.json()).then(d => {
      if (d.error) { router.push('/login'); return; }
      setStores(d.stores || []);
      if (d.stores?.[0]) setCurrentStore(d.stores[0]);
    });
  }, [router]);

  useEffect(() => {
    if (!currentStore) return;
    fetch(`/api/transactions?storeId=${currentStore.id}&month=${month}`)
      .then(r => r.json())
      .then(d => {
        const tx = d.transactions || [];
        setTransactions(tx);
        const income = tx.filter(t => t.isIncome).reduce((s, t) => s + t.amount, 0);
        const expense = tx.filter(t => !t.isIncome).reduce((s, t) => s + t.amount, 0);
        setStats({ income, expense, count: tx.length });

        // 分类汇总
        const byCat: Record<string, { count: number; amount: number }> = {};
        tx.filter(t => !t.isIncome).forEach(t => {
          if (!byCat[t.category]) byCat[t.category] = { count: 0, amount: 0 };
          byCat[t.category].count++;
          byCat[t.category].amount += t.amount;
        });
        setCategoryData(Object.entries(byCat).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.amount - a.amount));

        // 每日支出
        const daily: Record<string, number> = {};
        tx.filter(t => !t.isIncome).forEach(t => {
          const d = new Date(t.date).getDate();
          daily[d] = (daily[d] || 0) + t.amount;
        });
        const [y, m] = month.split('-').map(Number);
        const days = new Date(y, m, 0).getDate();
        const arr = [];
        for (let d = 1; d <= days; d++) arr.push({ day: d, amount: daily[d] || 0 });
        setDailyData(arr);
      });
  }, [currentStore, month]);

  const exportExcel = async () => {
    // 简单 CSV 导出
    const header = '日期,分类,描述,金额,收/支\n';
    const rows = transactions.map(t => {
      const d = new Date(t.date).toISOString().slice(0, 10);
      return `${d},${t.category},${t.description},${t.isIncome ? t.amount : -t.amount},${t.isIncome ? '收入' : '支出'}`;
    }).join('\n');
    const csv = '\uFEFF' + header + rows;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${currentStore.name}_${month}_报表.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  if (!currentStore) return <div className="p-8">加载中...</div>;

  const pieOption = {
    tooltip: { trigger: 'item', formatter: '{b}: ¥{c} ({d}%)' },
    legend: { type: 'scroll', orient: 'horizontal', bottom: 0 },
    series: [{
      type: 'pie', radius: ['40%', '70%'],
      data: categoryData.map(c => ({ name: c.name, value: +c.amount.toFixed(2) })),
    }],
  };

  const lineOption = {
    tooltip: { trigger: 'axis' },
    grid: { left: 50, right: 20, top: 20, bottom: 30 },
    xAxis: { type: 'category', data: dailyData.map(d => d.day + '日') },
    yAxis: { type: 'value' },
    series: [{ type: 'line', smooth: true, data: dailyData.map(d => d.amount), areaStyle: { opacity: 0.3 }, itemStyle: { color: '#409eff' } }],
  };

  return (
    <div className="min-h-screen">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-6">
          <a href="/dashboard" className="text-lg font-bold">🍜 餐账通</a>
          <select className="input max-w-xs" value={currentStore.id} onChange={e => setCurrentStore(stores.find(s => s.id === e.target.value))}>
            {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <a href="/billing" className="text-gray-700">账单</a>
          <a href="/billing/report" className="text-primary font-medium">报表</a>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto p-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold">月度报表 - {currentStore.name}</h1>
          <div className="flex items-center gap-3">
            <input type="month" className="input" value={month} onChange={e => setMonth(e.target.value)} />
            <button onClick={exportExcel} className="btn btn-primary">导出 Excel</button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div className="card">
            <div className="text-sm text-gray-500 mb-1">总收入</div>
            <div className="text-2xl font-bold text-success">¥{stats.income.toFixed(2)}</div>
          </div>
          <div className="card">
            <div className="text-sm text-gray-500 mb-1">总支出</div>
            <div className="text-2xl font-bold text-danger">¥{stats.expense.toFixed(2)}</div>
          </div>
          <div className="card">
            <div className="text-sm text-gray-500 mb-1">净利</div>
            <div className="text-2xl font-bold">¥{(stats.income - stats.expense).toFixed(2)}</div>
          </div>
          <div className="card">
            <div className="text-sm text-gray-500 mb-1">交易笔数</div>
            <div className="text-2xl font-bold">{stats.count}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          <div className="card">
            <h3 className="font-medium mb-2">分类支出</h3>
            {categoryData.length > 0 ? <ReactECharts option={pieOption} style={{ height: 300 }} /> : <div className="h-72 flex items-center justify-center text-gray-400">本月无支出</div>}
          </div>
          <div className="card">
            <h3 className="font-medium mb-2">每日支出趋势</h3>
            {dailyData.length > 0 ? <ReactECharts option={lineOption} style={{ height: 300 }} /> : <div className="h-72 flex items-center justify-center text-gray-400">本月无支出</div>}
          </div>
        </div>

        <div className="card">
          <h3 className="font-medium mb-3">分类汇总</h3>
          {categoryData.length === 0 ? <div className="text-center text-gray-400 py-8">本月无支出</div> : (
            <table className="w-full text-sm">
              <thead className="text-left text-gray-500 border-b">
                <tr><th className="py-2">分类</th><th>笔数</th><th>金额</th><th>占比</th><th>分布</th></tr>
              </thead>
              <tbody>
                {categoryData.map(c => {
                  const pct = stats.expense > 0 ? (c.amount / stats.expense * 100) : 0;
                  return (
                    <tr key={c.name} className="border-b">
                      <td className="py-2">{c.name}</td>
                      <td>{c.count}</td>
                      <td>¥{c.amount.toFixed(2)}</td>
                      <td>{pct.toFixed(1)}%</td>
                      <td><div className="bg-gray-100 h-2 rounded"><div className="bg-primary h-2 rounded" style={{ width: `${pct}%` }}></div></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
