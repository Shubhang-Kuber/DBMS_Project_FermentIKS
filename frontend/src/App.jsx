import { Navigate, Outlet, Route, Routes, NavLink, useNavigate } from 'react-router-dom';
import { clearSession, getLab, getToken } from './api/client.js';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Products from './pages/Products.jsx';
import Strains from './pages/Strains.jsx';
import StrainDetail from './pages/StrainDetail.jsx';
import BatchDetail from './pages/BatchDetail.jsx';
import Audits from './pages/Audits.jsx';
import Admin from './pages/Admin.jsx';

function Protected() {
  if (!getToken()) return <Navigate to="/login" replace />;
  return (
    <>
      <NavBar />
      <main className="container"><Outlet /></main>
    </>
  );
}

function NavBar() {
  const lab = getLab();
  const navigate = useNavigate();
  const logout = () => { clearSession(); navigate('/login'); };
  return (
    <nav className="navbar">
      <strong className="brand">FermentIKS</strong>
      <NavLink to="/dashboard">Dashboard</NavLink>
      <NavLink to="/products">Products</NavLink>
      <NavLink to="/strains">Strains</NavLink>
      <NavLink to="/audits">Audits</NavLink>
      {lab?.access_level === 'admin' && <NavLink to="/admin">Admin</NavLink>}
      <span className="spacer" />
      <span>{lab?.lab_name}</span>
      <span className={`badge badge-${lab?.access_level}`}>{lab?.access_level}</span>
      <button onClick={logout}>Logout</button>
    </nav>
  );
}

function AdminOnly({ children }) {
  return getLab()?.access_level === 'admin' ? children : <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/products" element={<Products />} />
        <Route path="/strains" element={<Strains />} />
        <Route path="/strains/:id" element={<StrainDetail />} />
        <Route path="/batches/:id" element={<BatchDetail />} />
        <Route path="/audits" element={<Audits />} />
        <Route path="/admin" element={<AdminOnly><Admin /></AdminOnly>} />
      </Route>
      <Route path="*" element={<Navigate to={getToken() ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}
