import { ArrowUpRight, type LucideIcon } from "lucide-react";

export function MetricCard({ label, value, change, caption, icon: Icon, tone = "mint" }: {
  label: string; value: string; change: string; caption: string; icon: LucideIcon; tone?: string;
}) {
  return <article className="metric-card">
    <div className="metric-top"><span>{label}</span><span className={`metric-icon ${tone}`}><Icon size={17} /></span></div>
    <div className="metric-value-row"><strong>{value}</strong><span className="metric-change"><ArrowUpRight size={13} />{change}</span></div>
    <p>{caption}</p>
  </article>;
}
