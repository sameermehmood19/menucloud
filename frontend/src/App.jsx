import { Navigate, Route, Routes } from 'react-router-dom';
import AdminLayout from './components/AdminLayout';
import { ToastProvider } from './components/Toast';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import RestaurantDetail from './pages/RestaurantDetail';
import Display from './pages/Display';
import Restaurants from './pages/Restaurants';
import Menus from './pages/Menus';
import Displays from './pages/Displays';
import Activity from './pages/Activity';
import Settings from './pages/Settings';

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<Login />} />
        {/* Public full-screen display: no login, no admin UI */}
        <Route path="/display/:code" element={<Display />} />
        {/* Admin pages (need a JWT) */}
        <Route element={<AdminLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/restaurants" element={<Restaurants />} />
          <Route path="/restaurants/:id" element={<RestaurantDetail />} />
          <Route path="/menus" element={<Menus />} />
          <Route path="/displays" element={<Displays />} />
          <Route path="/activity" element={<Activity />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </ToastProvider>
  );
}
