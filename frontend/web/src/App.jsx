import { Routes, Route, Navigate } from 'react-router-dom';
import CustomerLayout from './components/CustomerLayout.jsx';
import AdminLayout from './components/AdminLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Services from './pages/Services.jsx';
import Contact from './pages/Contact.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Checkout from './pages/Checkout.jsx';
import OrderSuccess from './pages/OrderSuccess.jsx';
import TrackOrder from './pages/TrackOrder.jsx';
import Account from './pages/Account.jsx';
import NotFound from './pages/NotFound.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import RiderLogin from './pages/rider/RiderLogin.jsx';
import RiderLayout from './components/RiderLayout.jsx';
import RiderHome from './pages/rider/RiderHome.jsx';
import RiderDeliveryDetail from './pages/rider/RiderDeliveryDetail.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import Products from './pages/admin/Products.jsx';
import Categories from './pages/admin/Categories.jsx';
import Subcategories from './pages/admin/Subcategories.jsx';
import Brands from './pages/admin/Brands.jsx';
import Customers from './pages/admin/Customers.jsx';
import CustomerDetail from './pages/admin/CustomerDetail.jsx';
import Orders from './pages/admin/Orders.jsx';
import OrderDetail from './pages/admin/OrderDetail.jsx';
import Inventory from './pages/admin/Inventory.jsx';
import Staff from './pages/admin/Staff.jsx';
import POS from './pages/admin/POS.jsx';
import Reports from './pages/admin/Reports.jsx';
import Riders from './pages/admin/Riders.jsx';
import Deliveries from './pages/admin/Deliveries.jsx';
import DeliveryDetail from './pages/admin/DeliveryDetail.jsx';
import ComingSoon from './pages/admin/ComingSoon.jsx';
import { useAuth } from './context/AuthContext.jsx';

function RequireStaff({ children }) {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <Navigate to="/admin/login" replace />;
}

function RequireRider({ children }) {
  const { isRider } = useAuth();
  return isRider ? children : <Navigate to="/rider/login" replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Customer site (TopBar + Navbar + Footer + cart drawer) */}
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/shop/:id" element={<ProductDetail />} />
        <Route path="/services" element={<Services />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Authenticated customer routes — wrapped in ProtectedRoute so an
            anonymous visitor gets bounced to /login?redirect=… */}
        <Route element={<ProtectedRoute />}>
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-success/:orderNumber" element={<OrderSuccess />} />
          <Route path="/track-order/:orderId" element={<TrackOrder />} />
          <Route path="/account/*" element={<Account />} />
        </Route>

        {/* 404 catch-all — renders inside the customer chrome so users still
            have the navbar to find their way back. Must be the last child of
            the customer layout group. */}
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Standalone — staff sign-in shouldn't render the customer chrome */}
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Rider portal — mobile-first, hand the URL out manually */}
      <Route path="/rider/login" element={<RiderLogin />} />
      <Route
        element={
          <RequireRider>
            <RiderLayout />
          </RequireRider>
        }
      >
        <Route path="/rider" element={<RiderHome />} />
        <Route path="/rider/deliveries/:id" element={<RiderDeliveryDetail />} />
      </Route>

      {/* Staff portal (sidebar shell, no customer chrome). Single guard at the
          parent route protects every nested admin page. */}
      <Route
        element={
          <RequireStaff>
            <AdminLayout />
          </RequireStaff>
        }
      >
        <Route path="/admin" element={<Dashboard />} />
        <Route path="/admin/products" element={<Products />} />
        <Route path="/admin/categories" element={<Categories />} />
        <Route path="/admin/subcategories" element={<Subcategories />} />
        <Route path="/admin/brands" element={<Brands />} />
        <Route path="/admin/inventory" element={<Inventory />} />
        <Route path="/admin/orders" element={<Orders />} />
        <Route path="/admin/orders/:id" element={<OrderDetail />} />
        <Route path="/admin/pos" element={<POS />} />
        <Route path="/admin/customers" element={<Customers />} />
        <Route path="/admin/customers/:id" element={<CustomerDetail />} />
        <Route path="/admin/staff" element={<Staff />} />
        <Route path="/admin/reports" element={<Reports />} />
        <Route path="/admin/riders" element={<Riders />} />
        <Route path="/admin/deliveries" element={<Deliveries />} />
        <Route path="/admin/deliveries/:id" element={<DeliveryDetail />} />
      </Route>
    </Routes>
  );
}
