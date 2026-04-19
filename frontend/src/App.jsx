import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { LanguageProvider } from './context/LanguageContext'
import Sidebar from './components/layout/Sidebar'
import Dashboard from './pages/Dashboard'
import UploadPage from './pages/UploadPage'
import Workstation from './pages/Workstation'
import Studies from './pages/Studies'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import Triage from './pages/Triage'

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <div className="app-shell">
          <Sidebar />
          <div className="main-content">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/upload" element={<UploadPage />} />
              <Route path="/workstation/:fileId" element={<Workstation />} />
              <Route path="/studies" element={<Studies />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/triage" element={<Triage />} />
            </Routes>
          </div>
        </div>
      </BrowserRouter>
    </LanguageProvider>
  )
}
