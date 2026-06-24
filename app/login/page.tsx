'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('demo@canzhangtong.com');
  const [password, setPassword] = useState('demo123');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(''); setLoading(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name: mode === 'register' ? name : undefined }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || '操作失败'); return; }
      router.push('/dashboard');
      router.refresh();
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="card w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-center mb-2">🍜 餐账通</h1>
        <p className="text-center text-gray-500 text-sm mb-6">餐饮管理 SaaS</p>

        <div className="flex mb-6 border-b">
          <button
            onClick={() => setMode('login')}
            className={`flex-1 pb-2 ${mode === 'login' ? 'border-b-2 border-primary text-primary font-medium' : 'text-gray-500'}`}>
            登录
          </button>
          <button
            onClick={() => setMode('register')}
            className={`flex-1 pb-2 ${mode === 'register' ? 'border-b-2 border-primary text-primary font-medium' : 'text-gray-500'}`}>
            注册
          </button>
        </div>

        <div className="space-y-3">
          {mode === 'register' && (
            <input className="input" placeholder="姓名" value={name} onChange={e => setName(e.target.value)} />
          )}
          <input className="input" type="email" placeholder="邮箱" value={email} onChange={e => setEmail(e.target.value)} />
          <input className="input" type="password" placeholder="密码" value={password} onChange={e => setPassword(e.target.value)} />
          {error && <div className="text-danger text-sm">{error}</div>}
          <button className="btn btn-primary w-full" onClick={submit} disabled={loading}>
            {loading ? '处理中...' : (mode === 'login' ? '登录' : '注册')}
          </button>
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">演示账号已预填,直接点登录即可</p>
      </div>
    </div>
  );
}
