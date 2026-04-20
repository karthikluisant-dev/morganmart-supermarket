import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import AuthLayout from '../components/AuthLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setLoading(true);
    try {
      await login(form.email, form.password);
      nav('/');
    } catch (ex) {
      if (!ex?.response) {
        setErr('Cannot reach the server. Make sure the API is running and the dev certificate is trusted.');
      } else {
        setErr(ex.response.data?.message || 'Invalid email or password.');
      }
    } finally { setLoading(false); }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your Morgan Smart Mart account."
      image="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80"
      footer={<>Don't have an account? <Link to="/register" className="text-brand-600 font-semibold hover:underline">Create one</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        {err && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{err}</div>}
        <div className="relative">
          <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
          <input required type="email" placeholder="Email address" value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-400"/>
        </div>
        <div className="relative">
          <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
          <input required type={show ? 'text' : 'password'} placeholder="Password" value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
            className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-400"/>
          <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            {show ? <EyeOff size={16}/> : <Eye size={16}/>}
          </button>
        </div>
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-slate-600"><input type="checkbox" className="accent-brand-500"/> Remember me</label>
          <a href="#" className="text-brand-600 hover:underline">Forgot password?</a>
        </div>
        <button disabled={loading} className="btn-primary w-full justify-center">{loading ? 'Signing in…' : 'Sign In'}</button>
      </form>
    </AuthLayout>
  );
}
