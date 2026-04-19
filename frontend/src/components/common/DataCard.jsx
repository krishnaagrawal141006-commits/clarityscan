export default function DataCard({ accent, icon: Icon, value, label, subtext, subtextColor }) {
  return (
    <div className="stat-card">
      {accent && (
        <div
          className="stat-card-accent"
          style={{ background: accent }}
        />
      )}
      {Icon && (
        <div
          className="stat-card-icon"
          style={{ background: accent ? `${accent}22` : 'var(--bg-elevated)' }}
        >
          <Icon style={{ color: accent || 'var(--text-muted)' }} />
        </div>
      )}
      <div className="stat-card-value">{value ?? '—'}</div>
      <div className="stat-card-label">{label}</div>
      {subtext && (
        <div
          className="stat-card-change"
          style={{ color: subtextColor || 'var(--text-muted)' }}
        >
          {subtext}
        </div>
      )}
    </div>
  )
}
