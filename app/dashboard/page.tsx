'use client';
import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [stores, setStores] = useState<any[]>([]);
  const [currentStore, setCurrentStore] = useState<any>(null);
  const [stats, setStats] = useState({ income: 0, expense: 0, count: 0 });
  const [showAddStore, setShowAddStore] = useState(false);
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreAddr, setNewStoreAddr] = useState('');

  useEffect(() => {
    fetch('/api/stores').then(r => r.json()).then(d => {
      if (d.error) { router.push('/login'); return; }
      setStores(d.stores || []);
      if (d.stores?.[0]) setCurrentStore(d.stores[0]);
    });
  }, [router]);

  useEffect(() => {
    if (!currentStore) return;
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    fetch(`/api/transactions?storeId=${currentStore.id}&month=${month}`)
      .then(r => r.json())
      .then(d => {
        const tx = d.transactions || [];
        const income = tx.filter((t: any) => t.isIncome).reduce((s: number, t: any) => s + t.amount, 0);
        const expense = tx.filter((t: any) => !t.isIncome).reduce((s: number, t: any) => s + t.amount, 0);
        setStats({ income, expense, count: tx.length });
      });
  }, [currentStore]);

  const addStore = async () => {
    if (!newStoreName.trim()) return;
    const res = await fetch('/api/stores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newStoreName, address: newStoreAddr }),
    });
    const d = await res.json();
    if (d.store) {
      setStores([...stores, d.store]);
      setCurrentStore(d.store);
      setNewStoreName(''); setNewStoreAddr('');
      setShowAddStore(false);
    }
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  if (!currentStore) {
    return (
      <div className="min-h-screen p-8">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl font-bold mb-6">欢迎使用餐账通</h1>
          <div className="card">
            <h2 className="font-medium mb-4">创建你的第一间店铺</h2>
            <input className="input mb-3" placeholder="店铺名称,如:总店" value={newStoreName} onChange={e => setNewStoreName(e.target.value)} />
            <input className="input mb-3" placeholder="地址(选填)" value={newStoreAddr} onChange={e => setNewStoreAddr(e.target.value)} />
            <button className="btn btn-primary" onClick={addStore}>创建店铺</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* 顶部导航 */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-6">
          <span className="text-lg font-bold">🍜 餐账通</span>
          <select
            className="input max-w-xs"
            value={currentStore.id}
            onChange={e => setCurrentStore(stores.find(s => s.id === e.target.value))}>
            {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <a href="/billing" className="text-gray-700 hover:text-primary">账单</a>
          <a href="/billing/report" className="text-gray-700 hover:text-primary">报表</a>
          <span className="ml-auto text-sm text-gray-500">{user?.name || '老板'}</span>
          <button onClick={logout} className="btn btn-secondary">退出</button>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto p-4">
        <h1 className="text-xl font-bold mb-1">老板驾驶舱</h1>
        <p className="text-sm text-gray-500 mb-6">
          {new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' })} · {currentStore.name}
        </p>

        {/* 核心数据 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="card">
            <div className="text-sm text-gray-500 mb-1">本月收入</div>
            <div className="text-2xl font-bold text-success">¥{stats.income.toFixed(2)}</div>
          </div>
          <div className="card">
            <div className="text-sm text-gray-500 mb-1">本月支出</div>
            <div className="text-2xl font-bold text-danger">¥{stats.expense.toFixed(2)}</div>
          </div>
          <div className="card">
            <div className="text-sm text-gray-500 mb-1">本月净利</div>
            <div className="text-2xl font-bold">¥{(stats.income - stats.expense).toFixed(2)}</div>
          </div>
          <div className="card">
            <div className="text-sm text-gray-500 mb-1">交易笔数</div>
            <div className="text-2xl font-bold">{stats.count}</div>
          </div>
        </div>

        {/* 快捷操作 */}
        <div className="card">
          <h2 className="font-medium mb-3">快捷操作</h2>
          <div className="flex gap-3 flex-wrap">
            <a href="/billing" className="btn btn-primary">📤 上传账单</a>
            <a href="/billing/report" className="btn btn-secondary">📊 查看月报</a>
            <button className="btn btn-secondary" onClick={() => setShowAddStore(true)}>🏪 新增店铺</button>
          </div>
        </div>

        {showAddStore && (
          <div className="card mt-4">
            <h3 className="font-medium mb-3">新增店铺</h3>
            <input className="input mb-3" placeholder="店铺名称" value={newStoreName} onChange={e => setNewStoreName(e.target.value)} />
            <input className="input mb-3" placeholder="地址(选填)" value={newStoreAddr} onChange={e => setNewStoreAddr(e.target.value)} />
            <div className="flex gap-2">
              <button className="btn btn-primary" onClick={addStore}>保存</button>
              <button className="btn btn-secondary" onClick={() => setShowAddStore(false)}>取消</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
