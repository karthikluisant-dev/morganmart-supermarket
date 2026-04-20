import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Bike, LogOut, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

// Minimal mobile-first shell for the rider app. No sidebar — riders work on
// phones, so we use a compact top bar and let each page own its content.
export default function RiderLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  const signOut = () => {
    logout();
    nav('/rider/login');
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-brand-600 text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/rider" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-white/20 grid place-items-center"><Bike size={18}/></div>
            <div>
              <div className="font-display font-bold leading-tight">Morgan Rider</div>
              <div className="text-[10px] uppercase tracking-wider text-amber-200 leading-tight">{user?.email}</div>
            </div>
          </Link>
          <div className="flex items-center gap-1">
            <Link to="/rider" aria-label="Home" className="w-9 h-9 grid place-items-center rounded-full hover:bg-white/10">
              <Home size={16}/>
            </Link>
            <button onClick={signOut} aria-label="Sign out" className="w-9 h-9 grid place-items-center rounded-full hover:bg-white/10">
              <LogOut size={16}/>
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-xl mx-auto px-4 py-5">
        <Outlet/>
      </main>
    </div>
  );
}
