import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import GetStarted from './pages/GetStarted'
import AuthPage from './pages/AuthPage'
import RiderView from './pages/RiderView'
import DriverView from './pages/DriverView'
import AdminDashboard from './pages/AdminDashboard'
import AlgorithmVisualizer from './pages/AlgorithmVisualizer'
import RoleProtectedRoute from './components/RoleProtectedRoute'
import { useAuth } from './hooks/useAuth'
import { useAuthStore } from './store/authStore'

const ROLE_HOME: Record<string, string> = {
  passenger: '/rider',
  driver:    '/driver',
  admin:     '/admin',
}

function RootRedirect() {
  const { token, profile, loading } = useAuthStore()

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <style>{`@keyframes rr-spin { to { transform: rotate(360deg); } }`}</style>
        <div style={{
          width: 36, height: 36,
          border: '3px solid rgba(108,99,255,0.2)',
          borderTop: '3px solid #6C63FF',
          borderRadius: '50%',
          animation: 'rr-spin 0.8s linear infinite',
        }} />
      </div>
    )
  }

  if (!token || !profile) return <Navigate to="/auth/login" replace />
  return <Navigate to={ROLE_HOME[profile.role] ?? '/rider'} replace />
}

function AppRoutes() {
  useAuth()
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/auth/login" element={<Home />} />
      <Route path="/get-started" element={<GetStarted />} />
      <Route path="/auth/:role" element={<AuthPage />} />
      <Route path="/rider" element={
        <RoleProtectedRoute allowedRoles={['passenger']}>
          <RiderView />
        </RoleProtectedRoute>
      } />
      <Route path="/driver" element={
        <RoleProtectedRoute allowedRoles={['driver']}>
          <DriverView />
        </RoleProtectedRoute>
      } />
      <Route path="/admin" element={
        <RoleProtectedRoute allowedRoles={['admin']}>
          <AdminDashboard />
        </RoleProtectedRoute>
      } />
      <Route path="/algorithm" element={
        <RoleProtectedRoute allowedRoles={['passenger', 'driver', 'admin']}>
          <AlgorithmVisualizer />
        </RoleProtectedRoute>
      } />
    </Routes>
  )
}

export default function App() {
  return (
    <Router>
      <div style={{ minHeight: '100vh', background: '#0F0F1A', display: 'flex', flexDirection: 'column' }}>
        <Navbar />
        <main style={{ flex: 1 }}>
          <AppRoutes />
        </main>
      </div>
    </Router>
  )
}
