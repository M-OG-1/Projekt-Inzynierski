import AdminDashboard from './dashboard/AdminDashboard.jsx'
import AuthPage from './auth/AuthPage.jsx'
import Dashboard from './dashboard/Dashboard.jsx'

export default function App() {
  const path = window.location.pathname

  if (path === '/admin' || path === '/moderator-panel') {
    return <AdminDashboard />
  }

  if (path === '/home' || path === '/dashboard') {
    return <Dashboard />
  }

  return <AuthPage />
}