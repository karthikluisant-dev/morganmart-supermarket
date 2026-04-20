import { Link } from 'react-router-dom';

export default function AuthLayout({ title, subtitle, children, image, footer, variant = 'customer' }) {
  const isAdmin = variant === 'admin';
  return (
    <div className="min-h-[calc(100vh-80px)] grid lg:grid-cols-2 bg-slate-50">
      <div className="hidden lg:block relative">
        <img src={image} alt="" className="absolute inset-0 w-full h-full object-cover"/>
        <div className={`absolute inset-0 ${isAdmin ? 'bg-slate-900/70' : 'bg-brand-600/60'}`}/>
        <div className="relative z-10 p-12 text-white h-full flex flex-col justify-end">
          <div className="w-14 h-14 rounded-full bg-white/20 grid place-items-center font-display font-bold text-2xl">M</div>
          <h2 className="mt-5 font-display text-4xl font-bold">Morgan Smart Mart</h2>
          <p className="mt-2 text-white/80 max-w-md">{isAdmin ? 'Secure back‑office portal for managers and administrators.' : 'Fresh groceries, delivered daily across Greece.'}</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <Link to="/" className="text-sm text-slate-500 hover:text-brand-600">← Back to site</Link>
          <h1 className="mt-6 font-display text-3xl font-bold text-slate-900">{title}</h1>
          <p className="mt-2 text-slate-600">{subtitle}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-sm text-slate-600 text-center">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
