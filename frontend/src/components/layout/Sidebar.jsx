import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Upload, FolderOpen, FileText,
  Settings, Scan, Siren
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { getPatients } from '../../services/triageService'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/upload', label: 'New Study', icon: Upload },
  { to: '/studies', label: 'Studies', icon: FolderOpen },
  { to: '/reports', label: 'Reports', icon: FileText },
]

const bottomItems = [
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar() {
  const [criticalCount, setCriticalCount] = useState(0)

  useEffect(() => {
    const fetchCritical = async () => {
      try {
        const patients = await getPatients()
        const critical = patients.filter(p => p.triage_level === 'RED' || p.triage_level === 'ORANGE').length
        setCriticalCount(critical)
      } catch {
        // silently fail — backend may not be running
      }
    }
    fetchCritical()
    const iv = setInterval(fetchCritical, 30000)
    return () => clearInterval(iv)
  }, [])

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-mark">
          <Scan />
        </div>
        <div className="sidebar-logo-text">
          <span className="sidebar-logo-name">ClarityScan</span>
          <span className="sidebar-logo-sub">Radiology AI</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <span className="sidebar-section-label">Workspace</span>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.exact}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <item.icon />
            {item.label}
          </NavLink>
        ))}

        <span className="sidebar-section-label">Emergency</span>
        <NavLink
          to="/triage"
          className={({ isActive }) => `nav-item nav-item-triage ${isActive ? 'active' : ''}`}
          id="sidebar-triage-link"
        >
          <Siren />
          Emergency Triage
          {criticalCount > 0 && (
            <span className="badge badge-critical">{criticalCount}</span>
          )}
        </NavLink>

        <span className="sidebar-section-label">System</span>
        {bottomItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <item.icon />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-status">
          <div className="status-dot" />
          <div className="status-text">VISTA-3D Online</div>
        </div>
      </div>
    </aside>
  )
}
