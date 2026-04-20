import { Outlet } from 'react-router-dom';
import TopBar from './TopBar.jsx';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import CartDrawer from './CartDrawer.jsx';

/**
 * Wraps every customer-facing route. Renders the green TopBar, the main
 * Navbar (with cart icon and user menu), the Footer, and keeps the slide-over
 * CartDrawer mounted so it can open from anywhere on the customer side.
 *
 * Admin routes use AdminLayout instead — we deliberately keep the cart icon
 * and "Free delivery across Athens" strip out of the staff experience.
 */
export default function CustomerLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <TopBar />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
}
