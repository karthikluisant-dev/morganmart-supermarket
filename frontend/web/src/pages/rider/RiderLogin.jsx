import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Bike, Mail, Lock } from 'lucide-react';
import AuthLayout from '../../components/AuthLayout.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

// Standalone rider sign-in. Not linked from customer chrome — admins hand
// the URL (/rider/login) to each rider along with their credentials.
export default function RiderLogin() {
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
      if (!roles.includes('Rider')) {
        setErr('This account does not have rider access.');
        return;
      }
      nav('/rider');
    } catch (ex) {
      if (!ex?.response) {
        setErr('Cannot reach the server. Make sure the API is running.');
      } else {
        setErr(ex.response.data?.message || 'Invalid credentials.');
      }
    } finally { setLoading(false); }
  };

  return (
    <AuthLayout
      variant="admin"
      title="Rider Portal"
      subtitle="Sign in to view your deliveries."
      image="https://images.unsplash.com/photo-1526367790999-0150786686a2?auto=format&fit=crop&w=1200&q=80"
      footer={<Link to="/" className="text-slate-500 hover:underline">← Back to store</Link>}
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-2 p-3 rounded-lg bg-brand-600 text-white text-sm">
          <Bike size={16} className="text-amber-300"/> Rider app · make every delivery count.
        </div>
        {err && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{err}</div>}
        <div className="relative">
          <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
          <input required type="email" placeholder="Rider email" value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-500"/>
        </div>
        <div className="relative">
          <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
          <input required type="password" placeholder="Password" value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-500"/>
        </div>
        <button disabled={loading} className="w-full bg-brand-500 hover:bg-brand-600 text-white font-semibold py-3 rounded-full transition">
          {loading ? 'Signing in…' : 'Sign In to Rider App'}
        </button>
      </form>
    </AuthLayout>
  );
}
