'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function BillingPage() {
  const router = useRouter();
  const [stores, setStores] = useState<any[]>([]);
  const [currentStore, setCurrentStore] = useState<any>(null);
  const [bills, setBills] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/stores').then(r => r.json()).then(d => {
      if (d.error) { router.push('/login'); return; }
      setStores(d.stores || []);
      if (d.stores?.[0]) setCurrentStore(d.stores[0]);
    });
  }, [router]);

  useEffect(() => {
    if (!currentStore) return;
    loadBills();
  }, [currentStore]);

  const loadBills = async () => {
    const res = await fetch(`/api/billing?storeId=${currentStore.id}`);
    const d = await res.json();
    setBills(d.bills || []);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || !currentStore) return;
    setUploading(true); setMessage('');
    let success = 0, fail = 0;
    for (const file of Array.from(files)) {
      const form = new FormData();
      form.append('file', file);
      form.append('storeId', currentStore.id);
      try {
        const res = await fetch('/api/billing', { method: 'POST', body: form });
        const d = await res.json();
        if (res.ok) success++;
        else { fail++; setMessage(`${file.name}: ${d.error}`); }
      } catch (e: any) { fail++; setMessage(`${file.name}: ${e.message}`); }
    }
    setUploading(false);
    setMessage(`✅ 成功 ${success} 个,失败 ${fail} 个`);
    loadBills();
  };

  const deleteBill = async (id: string) => {
    if (!confirm('确认删除此账单及其所有交易?')) return;
    await fetch(`/api/billing?id=${id}`, { method: 'DELETE' });
    loadBills();
  };

  if (!currentStore) return <div className="p-8">加载中...</div>;

  return (
    <div className="min-h-screen">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-6">
          <a href="/dashboard" className="text-lg font-bold">🍜 餐账通</a>
          <select className="input max-w-xs" value={currentStore.id} onChange={e => setCurrentStore(stores.find(s => s.id === e.target.value))}>
            {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <a href="/billing" className="text-primary font-medium">账单</a>
          <a href="/billing/report" className="text-gray-700">报表</a>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto p-4">
        <h1 className="text-xl font-bold mb-4">账单上传 - {currentStore.name}</h1>

        <div
          className={`card border-2 border-dashed transition-colors cursor-pointer ${dragging ? 'border-primary bg-blue-50' : 'border-gray-300'}`}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files); }}
          onClick={() => document.getElementById('fileInput')?.click()}>
          <div className="text-center py-10">
            <div className="text-5xl mb-3">📁</div>
            <div className="font-medium mb-1">拖拽文件到此处,或点击选择</div>
            <div className="text-sm text-gray-500">支持 .xlsx / .xls / .csv,自动识别微信/支付宝/美团账单</div>
          </div>
          <input id="fileInput" type="file" multiple accept=".xlsx,.xls,.csv" className="hidden"
            onChange={e => handleFiles(e.target.files)} />
        </div>

        {uploading && <div className="card mt-4 text-primary">上传中...</div>}
        {message && <div className="card mt-4">{message}</div>}

        <div className="card mt-6">
          <h2 className="font-medium mb-3">已上传账单 ({bills.length})</h2>
          {bills.length === 0 ? (
            <div className="text-center text-gray-400 py-8">暂无账单</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-gray-500">
                <tr><th className="py-2">文件名</th><th>平台</th><th>月份</th><th>笔数</th><th>金额</th><th>上传时间</th><th></th></tr>
              </thead>
              <tbody>
                {bills.map(b => (
                  <tr key={b.id} className="border-t">
                    <td className="py-2">{b.fileName}</td>
                    <td>{b.platform}</td>
                    <td>{b.month}</td>
                    <td>{b.count}</td>
                    <td className={b.totalAmount >= 0 ? 'text-success' : 'text-danger'}>
                      ¥{b.totalAmount.toFixed(2)}
                    </td>
                    <td className="text-gray-500">{new Date(b.createdAt).toLocaleDateString()}</td>
                    <td><button onClick={() => deleteBill(b.id)} className="text-danger text-xs">删除</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
