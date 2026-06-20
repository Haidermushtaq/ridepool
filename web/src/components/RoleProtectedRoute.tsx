import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

const ROLE_HOME: Record<string, string> = {
  passenger: '/rider',
  driver:    '/driver',
  admin:     '/admin',
}

interface Props {
  allowedRoles: string[]
  children: React.ReactNode
}

export default function RoleProtectedRoute({ allowedRoles, children }: Props) {
  const { token, profile, loading } = useAuthStore()

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <style>{`@keyframes rp-spin { to { transform: rotate(360deg); } }`}</style>
        <div style={{
          width: 36, height: 36,
          border: '3px solid rgba(108,99,255,0.2)',
          borderTop: '3px solid #6C63FF',
          borderRadius: '50%',
          animation: 'rp-spin 0.8s linear infinite',
        }} />
      </div>
    )
  }

  if (!token || !profile) {
    return <Navigate to="/auth/login" replace />
  }

  if (!allowedRoles.includes(profile.role)) {
    return <Navigate to={ROLE_HOME[profile.role] ?? '/'} replace />
  }

  return <>{children}</>
}
