import { ChevronRight } from 'lucide-react'
import StatusBadge from '../common/StatusBadge'
import LanguageSwitcher from '../common/LanguageSwitcher'

export default function Topbar({ breadcrumbs = [], meta = [], actions = null, status = null }) {
  return (
    <div className="topbar">
      <div className="topbar-breadcrumb">
        {breadcrumbs.map((crumb, i) => (
          <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {i > 0 && <ChevronRight size={12} className="separator" />}
            <span className={i === breadcrumbs.length - 1 ? 'current' : ''}>{crumb}</span>
          </span>
        ))}
      </div>

      {status && <StatusBadge status={status} />}

      {meta.length > 0 && (
        <div className="topbar-meta">
          {meta.map((m, i) => (
            <div key={i} className="topbar-meta-item">
              <span className="topbar-meta-label">{m.label}</span>
              <span className="topbar-meta-value">{m.value}</span>
            </div>
          ))}
        </div>
      )}

      <div className="topbar-spacer" />

      <div className="topbar-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {actions}
        <LanguageSwitcher />
      </div>
    </div>
  )
}
