export default function ConfidenceBar({ confidence, showLabel = true }) {
  const pct = Math.round((confidence || 0) * 100)

  let color = 'var(--green)'
  if (pct < 75) color = 'var(--red)'
  else if (pct < 85) color = 'var(--yellow)'

  return (
    <div className="confidence-bar-wrap">
      {showLabel && (
        <div className="confidence-bar-label">
          <span className="confidence-bar-text">AI Confidence</span>
          <span className="confidence-bar-pct" style={{ color }}>{pct}%</span>
        </div>
      )}
      <div className="confidence-bar-track">
        <div
          className="confidence-bar-fill"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  )
}
