import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { User, Mail, Lock, Phone } from 'lucide-react';
import AuthLayout from '../components/AuthLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

// Defined OUTSIDE the Register component on purpose. Previously this lived
// inside Register, which meant React created a new component identity on
// every keystroke (setForm → re-render → new Field function ref → unmount +
// remount of the input → input lost focus after every character). Hoisting
// it here makes the component identity stable and the inputs keep focus.
function Field({ icon: I, ...props }) {
  return (
    <div className="relative">
      <I size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
      <input {...props} className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-400"/>
    </div>
  );
}

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirm: '' });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (form.password !== form.confirm) { setErr('Passwords do not match.'); return; }
    setLoading(true);
    try {
      await register({ fullName: form.fullName, email: form.email, phone: form.phone, password: form.password });
      nav('/login');
    } catch (ex) {
      setErr(ex?.response?.data?.message || 'Registration failed.');
    } finally { setLoading(false); }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join Morgan Smart Mart and start earning loyalty points today."
      image="https://images.unsplash.com/photo-1506617564039-2f3b650b7010?auto=format&fit=crop&w=1200&q=80"
      footer={<>Already have an account? <Link to="/login" className="text-brand-600 font-semibold hover:underline">Sign in</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        {err && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{err}</div>}
        <Field icon={User} required placeholder="Full name" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })}/>
        <Field icon={Mail} required type="email" placeholder="Email address" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}/>
        <Field icon={Phone} required placeholder="Phone number" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}/>
        <Field icon={Lock} required type="password" placeholder="Password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}/>
        <Field icon={Lock} required type="password" placeholder="Confirm password" value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })}/>
        <label className="flex items-start gap-2 text-sm text-slate-600">
          <input type="checkbox" required className="mt-1 accent-brand-500"/>
          I agree to the <a className="text-brand-600 hover:underline">Terms</a> and <a className="text-brand-600 hover:underline">Privacy Policy</a>.
        </label>
        <button disabled={loading} className="btn-primary w-full justify-center">{loading ? 'Creating…' : 'Create Account'}</button>
      </form>
    </AuthLayout>
  );
}
