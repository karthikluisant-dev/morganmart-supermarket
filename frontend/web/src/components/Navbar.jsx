import { NavLink, Link } from 'react-router-dom';
import { Search, ShoppingCart, User, Menu, X, LogOut } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const links = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/services', label: 'Services' },
  { to: '/contact', label: 'Contact' }
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { count, open: openCart } = useCart();
  const { user, logout } = useAuth();
  const [menu, setMenu] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-100">
      <div className="container-x flex items-center justify-between h-20">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-brand-500 text-white grid place-items-center font-display font-bold">M</div>
          <div className="leading-tight">
            <div className="font-display font-bold text-xl">Morgan Smart Mart</div>
            <div className="text-xs text-slate-500">Fresh · Daily · Delivered</div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-8">
          {links.map(l => (
            <NavLink key={l.to} to={l.to} end={l.to === '/'} className={({ isActive }) =>
              `font-semibold hover:text-brand-600 transition ${isActive ? 'text-brand-600' : 'text-slate-700'}`}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button className="w-10 h-10 grid place-items-center rounded-full hover:bg-slate-100"><Search size={18}/></button>
          <div className="relative">
            <button onClick={() => setMenu(!menu)} className="w-10 h-10 grid place-items-center rounded-full hover:bg-slate-100"><User size={18}/></button>
            {menu && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-100 py-2 text-sm z-50">
                {user ? (
                  <>
                    <div className="px-4 py-2 border-b border-slate-100">
                      <div className="font-semibold text-slate-900 truncate">{user.email}</div>
                      <div className="text-xs text-slate-500">{user.roles?.join(', ') || 'Customer'}</div>
                    </div>
                    <Link to="/account" onClick={() => setMenu(false)} className="block px-4 py-2 hover:bg-slate-50">My Account</Link>
                    <Link to="/account/orders" onClick={() => setMenu(false)} className="block px-4 py-2 hover:bg-slate-50">Orders</Link>
                    <button onClick={() => { logout(); setMenu(false); }} className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-center gap-2 text-red-600"><LogOut size={14}/> Sign out</button>
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMenu(false)} className="block px-4 py-2 hover:bg-slate-50">Sign In</Link>
                    <Link to="/register" onClick={() => setMenu(false)} className="block px-4 py-2 hover:bg-slate-50">Create Account</Link>
                  </>
                )}
              </div>
            )}
          </div>
          <button onClick={openCart} aria-label="Open cart" className="relative w-10 h-10 grid place-items-center rounded-full hover:bg-slate-100">
            <ShoppingCart size={18}/>
            {count > 0 && <span className="absolute -top-1 -right-1 bg-accent text-white text-[10px] font-bold w-5 h-5 rounded-full grid place-items-center">{count}</span>}
          </button>
          <button onClick={() => setOpen(!open)} className="lg:hidden w-10 h-10 grid place-items-center rounded-full hover:bg-slate-100">
            {open ? <X size={20}/> : <Menu size={20}/>}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-slate-100 bg-white">
          <div className="container-x py-4 flex flex-col gap-3">
            {links.map(l => (
              <NavLink key={l.to} to={l.to} end={l.to === '/'} onClick={() => setOpen(false)}
                className={({ isActive }) => `font-semibold py-2 ${isActive ? 'text-brand-600' : 'text-slate-700'}`}>
                {l.label}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
