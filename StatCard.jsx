function StatCard({ label, value, hint, icon: Icon, tone = "blue" }) {
  return (
    <div className={`role-stat-card tone-${tone}`}>
      <div className="role-stat-icon">
        <Icon size={22} />
      </div>

      <div className="role-stat-body">
        <p>{label}</p>
        <h2>{value}</h2>
        {hint && <small>{hint}</small>}
      </div>
    </div>
  );
}

export default StatCard;