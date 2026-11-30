// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
export default function StatCard({ value, label }) {
  return (
    <div className="cf-stat">
      <span className="cf-stat-number">{value}</span>
      <span className="cf-muted">{label}</span>
    </div>
  );
}
