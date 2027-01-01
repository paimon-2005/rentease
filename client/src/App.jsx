import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AdminRoute from './components/AdminRoute.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import { PageLoader } from './components/StateBlocks.jsx';

const Home = lazy(() => import('./pages/Home.jsx'));
const Products = lazy(() => import('./pages/Products.jsx'));
const ProductDetail = lazy(() => import('./pages/ProductDetail.jsx'));
const Cart = lazy(() => import('./pages/Cart.jsx'));
const Checkout = lazy(() => import('./pages/Checkout.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const Rentals = lazy(() => import('./pages/account/Rentals.jsx'));
const OrderDetail = lazy(() => import('./pages/account/OrderDetail.jsx'));
const Maintenance = lazy(() => import('./pages/account/Maintenance.jsx'));
const Support = lazy(() => import('./pages/account/Support.jsx'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));
const AdminProducts = lazy(() => import('./pages/admin/Products.jsx'));
const AdminOrders = lazy(() => import('./pages/admin/Orders.jsx'));
const AdminSchedules = lazy(() => import('./pages/admin/Schedules.jsx'));
const AdminPayments = lazy(() => import('./pages/admin/Payments.jsx'));
const AdminUsers = lazy(() => import('./pages/admin/Users.jsx'));
const AdminMaintenance = lazy(() => import('./pages/admin/Maintenance.jsx'));
const AdminReturns = lazy(() => import('./pages/admin/Returns.jsx'));
const AdminClaims = lazy(() => import('./pages/admin/Claims.jsx'));
const AdminDisputes = lazy(() => import('./pages/admin/Disputes.jsx'));
const AdminCities = lazy(() => import('./pages/admin/Cities.jsx'));

export default function App() {
  return (
    <Suspense fallback={<PageLoader label="Loading RentEase..." />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="products" element={<Products />} />
          <Route path="products/:slug" element={<ProductDetail />} />
          <Route path="cart" element={<Cart />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />

          <Route element={<ProtectedRoute />}>
            <Route path="checkout" element={<Checkout />} />
            <Route path="account">
              <Route index element={<Navigate to="/account/rentals" replace />} />
              <Route path="rentals" element={<Rentals />} />
              <Route path="orders/:id" element={<OrderDetail />} />
              <Route path="maintenance" element={<Maintenance />} />
              <Route path="support" element={<Support />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>

        <Route element={<AdminRoute />}>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="schedules" element={<AdminSchedules />} />
            <Route path="returns" element={<AdminReturns />} />
            <Route path="payments" element={<AdminPayments />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="maintenance" element={<AdminMaintenance />} />
            <Route path="claims" element={<AdminClaims />} />
            <Route path="disputes" element={<AdminDisputes />} />
            <Route path="cities" element={<AdminCities />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
