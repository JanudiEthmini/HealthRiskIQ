import { useEffect, useState } from 'react'
import { LogOut, UserCircle } from 'lucide-react'

import Sidebar from './components/Sidebar'
import Overview from './pages/Overview'
import Claims from './pages/Claims'
import Pricing from './pages/Pricing'
import Risk from './pages/Risk'
import Validation from './pages/Validation'
import Sensitivity from './pages/Sensitivity'
import Login from './pages/Login'

import { getJSON, postJSON } from './api'

const pages = {
  'Executive Overview': Overview,
  'Claims Analytics': Claims,
  'Premium Pricing': Pricing,
  'Predictive Risk': Risk,
  'Model Validation': Validation,
  'Sensitivity Analysis': Sensitivity
}

function App() {

  const [activePage, setActivePage] = useState(
    'Executive Overview'
  )

  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {

    const controller = new AbortController()

    setChecking(true)
    setError('')

    getJSON('/api/auth/me', controller.signal)

      .then(currentUser => {
        setUser(currentUser)
      })

      .catch(error => {

        if (error.name === 'AbortError') return

        if (error.status === 401) {
          setUser(null)
        } else {
          setError(
            'Backend connection failed. Check your API server.'
          )
        }
      })

      .finally(() => {

        if (!controller.signal.aborted) {
          setChecking(false)
        }

      })

    return () => controller.abort()

  }, [retry])

  useEffect(() => {

    const sessionExpired = () => {

      setUser(null)
      setActivePage('Executive Overview')

    }

    window.addEventListener(
      'healthriskiq:unauthorized',
      sessionExpired
    )

    return () => {

      window.removeEventListener(
        'healthriskiq:unauthorized',
        sessionExpired
      )
    }

  }, [])

  const handleLogout = async () => {

    setLoggingOut(true)
    setError('')

    try {

      await postJSON('/api/auth/logout', {})

      setUser(null)
      setActivePage('Executive Overview')

    } catch (error) {

      setError(error.message)

    } finally {

      setLoggingOut(false)

    }
  }

  if (checking) {

    return (
      <div className="min-h-screen flex items-center
        justify-center">

        <p className="text-slate-600">
          Checking your session...
        </p>

      </div>
    )
  }

  if (!user && error) {

    return (
      <div className="min-h-screen flex flex-col
        items-center justify-center gap-4 p-6">

        <p className="text-red-600">{error}</p>

        <button
          onClick={() => setRetry(previous => previous + 1)}
          className="bg-[#267C83] text-white
            rounded-lg px-6 py-3"
        >
          Retry Connection
        </button>

      </div>
    )
  }

  if (!user) {

    return (
      <Login onLogin={currentUser => {

        setError('')
        setUser(currentUser)

      }} />
    )
  }

  const Page = pages[activePage]

  return (
    <div className="min-h-screen md:flex bg-[#edf2f7]">

      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
      />

      <main className="flex-1 min-w-0 p-6">

        {/* User account bar */}

        <div className="flex justify-end items-center
          gap-4 bg-white rounded-xl border
          border-slate-200 p-3 mb-6">

          <div className="flex items-center gap-2">

            <UserCircle size={22} />

            <span className="text-sm font-medium">
              {user.username}
            </span>

          </div>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex items-center gap-2
              text-sm bg-[#142a46] text-white
              rounded-lg px-4 py-2 disabled:opacity-60"
          >

            <LogOut size={16} />

            {loggingOut ? 'Signing out...' : 'Logout'}

          </button>

        </div>

        {error && (
          <p className="bg-red-100 text-red-700
            rounded-lg p-4 mb-4">
            {error}
          </p>
        )}

        {Page && <Page />}

      </main>

    </div>
  )
}

export default App