import { useEffect } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { auth } from '../api';
import Sidebar from './Sidebar';

// Wraps every admin page: needs a token, shows the sidebar, logs out when the API says 401.
export default function AdminLayout() {
  const navigate = useNavigate();

  useEffect(() => {
    const onLogout = () => navigate('/login', { replace: true });
    window.addEventListener('menucloud:logout', onLogout);
    return () => window.removeEventListener('menucloud:logout', onLogout);
  }, [navigate]);

  if (!auth.token) return <Navigate to="/login" replace />;

  return (
    <div className="flex h-screen bg-ivory">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <Outlet />
      </div>
    </div>
  );
}
