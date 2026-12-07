import './StatCard.css'

export default function StatCard({ label, value, icon, color = '#2563eb' }) {
  return (
    <div className="card stat-card" style={{ borderLeftColor: color }}>
      <div className="stat-info">
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value ?? 0}</p>
      </div>
      {icon && (
        <div className="stat-icon" style={{ background: color + '22', color }}>
          {icon}
        </div>
      )}
    </div>
  )
}
