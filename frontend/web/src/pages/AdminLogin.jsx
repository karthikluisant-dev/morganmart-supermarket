import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Shield, Mail, Lock } from 'lucide-react';
import AuthLayout from '../components/AuthLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function AdminLogin() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setLoading(true);
    try {
      const u = await login(form.email, form.password);
      const roles = u?.roles || [];
      if (!roles.includes('Admin') && !roles.includes('Manager')) {
        setErr('This account does not have staff access.');
        return;
      }
      nav('/admin');
    } catch (ex) {
      if (!ex?.response) {
        setErr('Cannot reach the server. Make sure the API is running and the dev certificate is trusted.');
      } else {
        setErr(ex.response.data?.message || 'Invalid credentials.');
      }
    } finally { setLoading(false); }
  };

  return (
    <AuthLayout
      variant="admin"
      title="Staff Portal"
      subtitle="Restricted access — authorised personnel only."
      image="https://images.unsplash.com/photo-1556740772-1a741367b93e?auto=format&fit=crop&w=1200&q=80"
      footer={<Link to="/login" className="text-slate-500 hover:underline">← Back to customer login</Link>}
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-2 p-3 rounded-lg bg-slate-900 text-white text-sm">
          <Shield size={16} className="text-amber-400"/> Secure staff area. Activity is monitored.
        </div>
        {err && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{err}</div>}
        <div className="relative">
          <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
          <input required type="email" placeholder="Staff email" value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-slate-700"/>
        </div>
        <div className="relative">
          <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
          <input required type="password" placeholder="Password" value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-slate-700"/>
        </div>
        <button disabled={loading} className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 rounded-full transition">
          {loading ? 'Signing in…' : 'Sign In to Dashboard'}
        </button>
      </form>
    </AuthLayout>
  );
}
