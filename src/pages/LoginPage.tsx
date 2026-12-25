import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LockKeyhole, Sparkles, ArrowLeft, Loader2 } from 'lucide-react'
import { login } from '../api/auth'

export default function LoginPage() {
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setError('')
    setLoading(true)

    try {
      await login(username, password)
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to sign in. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <Link to="/" className="login-back">
          <ArrowLeft size={16} />
          Back to website
        </Link>

        <div className="login-brand-mark">
          <Sparkles size={25} />
        </div>

        <div className="login-eyebrow">
          PRIVATE ADMINISTRATION
        </div>

        <h1>Welcome back.</h1>

        <p className="login-description">
          Sign in to manage your Event Greetings platform.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="admin-username">
            Username
          </label>

          <input
            id="admin-username"
            type="text"
            autoComplete="username"
            placeholder="Enter your username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
            disabled={loading}
          />

          <label htmlFor="admin-password">
            Password
          </label>

          <div className="login-password-field">
            <LockKeyhole size={17} />

            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              disabled={loading}
            />
          </div>

          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="primary-button login-submit"
            disabled={loading || !username.trim() || !password}
          >
            {loading ? (
              <>
                <Loader2 size={17} className="login-spinner" />
                Signing in...
              </>
            ) : (
              <>
                Sign in
                <LockKeyhole size={17} />
              </>
            )}
          </button>
        </form>

        <div className="login-security-note">
          <LockKeyhole size={14} />
          Authorized administrator access only.
        </div>
      </div>
    </main>
  )
}
