import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import AppRoutes from './routes/AppRoutes'

function App() {
  const location = useLocation()

  useEffect(() => {
    if (localStorage.getItem('theme') === 'dark') {
      document.body.classList.add('dark')
    }
  }, [])

  const hideLayout = ['/login', '/register'].includes(location.pathname)

  return (
    <div className="app-layout">
      {!hideLayout && <Navbar />}
      <main className="app-main">
        <AppRoutes />
      </main>
      {!hideLayout && <Footer />}
    </div>
  )
}

export default App