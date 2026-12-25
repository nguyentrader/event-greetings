import { useEffect, useState, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { getCurrentAdmin, type Admin } from '../api/auth'

interface ProtectedRouteProps {
  children: (admin: Admin) => ReactNode
}

export default function ProtectedRoute({
  children,
}: ProtectedRouteProps) {
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [checking, setChecking] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function verifySession() {
      try {
        const currentAdmin = await getCurrentAdmin()

        if (active) {
          setAdmin(currentAdmin)
        }
      } catch {
        if (active) {
          setError('Unable to verify your session. Please refresh the page.')
        }
      } finally {
        if (active) {
          setChecking(false)
        }
      }
    }

    verifySession()

    return () => {
      active = false
    }
  }, [])

  if (checking) {
    return (
      <div className="auth-loading">
        <div className="auth-loading-mark">✦</div>
        <p>Verifying administrator access...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="auth-loading">
        <p>{error}</p>
        <button
          className="primary-button"
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
      </div>
    )
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />
  }

  return <>{children(admin)}</>
}
