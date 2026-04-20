import { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  LayoutDashboard, Package, Tag, Award, FolderTree, Boxes, Users,
  Receipt, Calculator, UserCog, BarChart3, LogOut, Menu, X, ExternalLink,
  Truck, Bike
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }
    ]
  },
  {
    label: 'Catalog',
    items: [
      { to: '/admin/products', label: 'Products', icon: Package },
      { to: '/admin/categories', label: 'Categories', icon: Tag },
      { to: '/admin/subcategories', label: 'Subcategories', icon: FolderTree },
      { to: '/admin/brands', label: 'Brands', icon: Award }
    ]
  },
  {
    label: 'Operations',
    items: [
      { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
      { to: '/admin/orders', label: 'Orders', icon: Receipt },
      { to: '/admin/pos', label: 'POS', icon: Calculator },
      { to: '/admin/customers', label: 'Customers', icon: Users }
    ]
  },
  {
    label: 'Delivery',
    items: [
      { to: '/admin/deliveries', label: 'Deliveries', icon: Truck },
      { to: '/admin/riders', label: 'Riders', icon: Bike }
    ]
  },
  {
    label: 'People & Insights',
    items: [
      { to: '/admin/staff', label: 'Staff', icon: UserCog },
      { to: '/admin/reports', label: 'Reports', icon: BarChart3 }
    ]
  }
];

// Build a flat lookup so the topbar title can show the active section name
// without re-walking the nested NAV_SECTIONS tree on every render.
const TITLE_BY_PATH = NAV_SECTIONS
  .flatMap(s => s.items)
  .reduce((acc, i) => { acc[i.to] = i.label; return acc; }, {});

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const signOut = () => {
    logout();
    nav('/admin/login');
  };

  // Title resolution: exact match wins, else the longest prefix match
  // (so /admin/products/123/edit still shows "Products" in the topbar).
  const title =
    TITLE_BY_PATH[location.pathname] ??
    Object.entries(TITLE_BY_PATH)
      .filter(([path]) => location.pathname.startsWith(path) && path !== '/admin')
      .sort((a, b) => b[0].length - a[0].length)[0]?.[1] ??
    'Dashboard';

  const Sidebar = (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col h-full">
      <div className="px-6 py-5 border-b border-slate-800">
        <Link to="/admin" onClick={() => setMobileOpen(false)} className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-brand-500 text-white grid place-items-center font-display font-bold">M</div>
          <div className="leading-tight">
            <div className="font-display font-bold text-white">Morgan Admin</div>
            <div className="text-[10px] uppercase tracking-wider text-amber-400">Staff Portal</div>
          </div>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        {NAV_SECTIONS.map(section => (
          <div key={section.label} className="mb-4">
            <div className="px-6 mb-2 text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
              {section.label}
            </div>
            <ul>
              {section.items.map(({ to, label, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-6 py-2.5 text-sm font-medium transition border-l-2 ${
                        isActive
                          ? 'bg-slate-800 text-white border-brand-500'
                          : 'border-transparent hover:bg-slate-800/60 hover:text-white'
                      }`
                    }
                  >
                    <Icon size={16} />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-800 p-4 space-y-3">
        <div className="text-xs">
          <div className="text-slate-400">Signed in as</div>
          <div className="font-semibold text-white truncate">{user?.email}</div>
          <div className="text-[10px] uppercase tracking-wider text-amber-400 mt-0.5">
            {user?.roles?.join(' · ') || 'Staff'}
          </div>
        </div>
        <Link
          to="/"
          className="flex items-center gap-2 text-xs text-slate-400 hover:text-white"
        >
          <ExternalLink size={12} /> View customer site
        </Link>
        <button
          onClick={signOut}
          className="w-full inline-flex items-center justify-center gap-2 bg-slate-800 hover:bg-red-600 text-white text-sm font-semibold py-2 rounded-full transition"
        >
          <LogOut size={14} /> Sign out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen flex bg-slate-100">
      {/* Desktop sidebar */}
      <div className="hidden lg:block flex-shrink-0">
        {Sidebar}
      </div>

      {/* Mobile sidebar (slide-over) */}
      <div className={`lg:hidden fixed inset-0 z-50 ${mobileOpen ? '' : 'pointer-events-none'}`}>
        <div
          onClick={() => setMobileOpen(false)}
          className={`absolute inset-0 bg-slate-900/60 transition-opacity ${mobileOpen ? 'opacity-100' : 'opacity-0'}`}
        />
        <div className={`absolute top-0 left-0 h-full transform transition-transform duration-300 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          {Sidebar}
        </div>
      </div>

      {/* Right column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 h-16 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden w-9 h-9 grid place-items-center rounded-full hover:bg-slate-100"
            >
              <Menu size={18} />
            </button>
            <h1 className="font-display font-bold text-lg sm:text-xl text-slate-900 truncate">{title}</h1>
          </div>
          <div className="text-xs text-slate-500 hidden sm:block">
            {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile sidebar close button (rendered separately so the slide-over has its own X) */}
      {mobileOpen && (
        <button
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
          className="lg:hidden fixed top-4 right-4 z-[60] w-9 h-9 grid place-items-center rounded-full bg-white shadow"
        >
          <X size={18} />
        </button>
      )}
    </div>
  );
}
