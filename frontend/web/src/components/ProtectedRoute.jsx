import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Customer-side route guard. Redirects unauthenticated visitors to /login,
 * preserving the intended destination so the login page can bounce them back
 * after a successful sign-in.
 *
 * Optional `roles` prop accepts an array of role names — if provided, the
 * user must have at least one of them. Useful for /admin/* if you ever want
 * to use this same wrapper there instead of the dedicated RequireStaff guard
 * already in App.jsx.
 *
 * Usage:
 *   <Route element={<ProtectedRoute />}>
 *     <Route path="/checkout" element={<Checkout />} />
 *     <Route path="/account" element={<Account />} />
 *   </Route>
 *
 * Or wrapping a single element:
 *   <Route path="/checkout" element={
 *     <ProtectedRoute><Checkout /></ProtectedRoute>
 *   } />
 */
export default function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    // Pass the attempted path so /login can redirect back after auth.
    const redirect = location.pathname + location.search;
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirect)}`} state={{ from: location }} replace />;
  }

  if (roles && roles.length > 0) {
    const userRoles = user.roles || [];
    const hasRole = roles.some(r => userRoles.includes(r));
    if (!hasRole) {
      return <Navigate to="/" replace />;
    }
  }

  // Support both wrapping styles transparently:
  //   - element prop pattern:  <ProtectedRoute><Page/></ProtectedRoute>
  //   - layout pattern:         <Route element={<ProtectedRoute/>}><Route .../></Route>
  // When no children are passed we render <Outlet/> so the parent-route pattern
  // works without callers needing to import Outlet themselves.
  return children ?? <Outlet />;
}
