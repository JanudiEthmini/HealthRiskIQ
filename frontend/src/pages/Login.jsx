import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { getJSON, postJSON } from '../api'

export default function Login({ onLogin }) {

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async event => {

    event.preventDefault()

    setLoading(true)
    setError('')

    try {

      await postJSON('/api/auth/login', {
        username,
        password
      })

      const user = await getJSON('/api/auth/me')

      setPassword('')

      onLogin(user)

    } catch (error) {

      setError(error.message)
      setPassword('')

    } finally {

      setLoading(false)

    }
  }

  return (
    <div className="min-h-screen bg-[#edf2f7]
      flex items-center justify-center p-6">

      <div className="w-full max-w-5xl bg-white
        rounded-2xl shadow-lg overflow-hidden
        grid grid-cols-1 md:grid-cols-2">

        {/* Branding */}

        <div className="bg-[#142a46] text-white
          p-10 flex flex-col justify-center">

          <ShieldCheck
            size={64}
            className="text-[#7DD3C7] mb-8"
          />

          <h1 className="text-4xl font-bold">
            HealthRiskIQ
          </h1>

          <p className="mt-4 text-slate-300">
            Health Insurance Actuarial Analytics
            & Risk Management Platform
          </p>

          <p className="mt-10 text-sm text-slate-400">
            Developed by Janudi Ethmini
          </p>

        </div>

        {/* Login Form */}

        <form
          onSubmit={handleLogin}
          className="p-10 space-y-6"
        >

          <div>

            <h2 className="text-2xl font-bold">
              Sign In
            </h2>

            <p className="text-sm text-slate-500 mt-2">
              Access your analytics dashboard
            </p>

          </div>

          {error && (
            <p
              role="alert"
              className="bg-red-100 text-red-700
                rounded-lg p-3 text-sm"
            >
              {error}
            </p>
          )}

          <label className="block">

            <span className="text-sm font-medium">
              Username
            </span>

            <input
              type="text"
              autoComplete="username"
              value={username}
              onChange={e => setUsername(e.target.value)}
              maxLength={100}
              required
              className="mt-2 w-full border border-slate-300
                rounded-lg p-3"
              placeholder="Enter your username"
            />

          </label>

          <label className="block">

            <span className="text-sm font-medium">
              Password
            </span>

            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              maxLength={128}
              required
              className="mt-2 w-full border border-slate-300
                rounded-lg p-3"
              placeholder="Enter your password"
            />

          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#267C83]
              hover:bg-[#1E656B] rounded-lg p-3
              text-white font-semibold disabled:opacity-60"
          >

            {loading ? 'Signing in...' : 'Sign In'}

          </button>

          <p className="text-xs text-slate-400 text-center">
            Educational platform · Synthetic insurance data
          </p>

        </form>

      </div>

    </div>
  )
}