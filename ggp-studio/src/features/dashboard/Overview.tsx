import { Activity, ArrowRight, ArrowUpRight, ChevronDown, ChevronRight, Dumbbell, Gauge, HeartPulse, MoreHorizontal, Sparkles, Target, Users, Zap } from "lucide-react";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Avatar } from "../../shared/components/Avatar";
import { MetricCard } from "../../shared/components/MetricCard";
import { muscleDistribution, performanceSeries } from "../../shared/demo/fixtures";
import type { Exercise, Student, ViewId } from "../../shared/domain/types";

export function Overview({ students, exercises, onNavigate, onSelect, demoMode }: {
  students: Student[]; exercises: Exercise[]; onNavigate: (view: ViewId) => void; onSelect: (student: Student) => void; demoMode: boolean;
}) {
  const active = students.filter((student) => (student.statusCadastro ?? "APROVADO") === "APROVADO").length;
  return <div className="dashboard-grid">
    <section className="hero-card">
      <div className="hero-copy"><span className="hero-kicker"><Sparkles size={13} /> INTELLIGENCE, IN MOTION</span><h2>Treinamento com<br /><em>contexto. Evolução com dados.</em></h2><p>Planeje, acompanhe e interprete a jornada de cada atleta em um único ambiente de trabalho.</p><button className="hero-link" onClick={() => onNavigate("athletes")}>Explorar atletas <ArrowRight size={15} /></button></div>
      <div className="hero-visual"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="hero-core"><Activity size={52} strokeWidth={1.15} /></div><span className="orbit-tag tag-a">TRAINING</span><span className="orbit-tag tag-b">DATA</span><span className="orbit-tag tag-c">ASSESSMENT</span></div>
      <div className="hero-index">01 <span>/ 03</span></div>
    </section>
    <div className="metric-grid">
      <MetricCard label="Atletas ativos" value={String(active).padStart(2, "0")} change="BASE" caption="Alunos acessíveis no workspace" icon={Users} />
      <MetricCard label="Biblioteca técnica" value={String(exercises.length).padStart(2, "0")} change="CATÁLOGO" caption="Exercícios disponíveis" icon={Dumbbell} tone="sand" />
      <MetricCard label="Adesão média" value="—" change="N/D" caption="Aguardando integração das execuções" icon={Target} tone="blue" />
      <MetricCard label="Volume semanal" value="—" change="N/D" caption="Aguardando séries efetivamente realizadas" icon={Gauge} tone="rose" />
    </div>
    {demoMode && <>
    <section className="panel performance-panel">
      <div className="panel-heading"><div><span className="eyebrow">PERFORMANCE OVERVIEW</span><h3>Consistência & carga de trabalho</h3><p>Relação entre adesão ao planejamento e volume semanal registrado.</p></div><button className="select-control">Últimas 6 semanas <ChevronDown size={14} /></button></div>
      <div className="chart-legend"><span><i className="legend-dot lime" /> Adesão (%)</span><span><i className="legend-dot sage" /> Volume (séries)</span><small>Dados ilustrativos</small></div>
      <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={performanceSeries} margin={{ top: 12, right: 10, left: -18, bottom: 0 }}><defs><linearGradient id="adherenceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#c7f36b" stopOpacity={0.28} /><stop offset="95%" stopColor="#c7f36b" stopOpacity={0} /></linearGradient><linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#72927d" stopOpacity={0.22} /><stop offset="95%" stopColor="#72927d" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#e9ece5" vertical={false} /><XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fill: "#899087", fontSize: 11 }} dy={9} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#899087", fontSize: 11 }} /><Tooltip contentStyle={{ border: "1px solid #e7eae2", borderRadius: 12, boxShadow: "0 12px 30px #17251b12", fontSize: 12 }} /><Area type="monotone" dataKey="adherence" stroke="#9ac64c" strokeWidth={2.5} fill="url(#adherenceFill)" /><Area type="monotone" dataKey="volume" stroke="#72927d" strokeWidth={2} fill="url(#volumeFill)" /></AreaChart></ResponsiveContainer></div>
    </section>
    <section className="panel distribution-panel">
      <div className="panel-heading"><div><span className="eyebrow">TRAINING BALANCE</span><h3>Distribuição muscular</h3><p>Participação estimada no volume prescrito.</p></div><button className="icon-button"><MoreHorizontal size={18} /></button></div>
      <div className="distribution-content"><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={muscleDistribution} dataKey="value" nameKey="name" innerRadius={58} outerRadius={79} paddingAngle={3} stroke="none">{muscleDistribution.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip formatter={(value) => [`${value}%`, "Participação"]} contentStyle={{ borderRadius: 10, border: "1px solid #e7eae2", fontSize: 12 }} /></PieChart></ResponsiveContainer><div className="donut-center"><strong>100%</strong><small>volume</small></div></div><div className="distribution-legend">{muscleDistribution.slice(0, 5).map((item) => <div key={item.name}><i style={{ background: item.color }} /><span>{item.name}</span><strong>{item.value}%</strong></div>)}</div></div><div className="insight-note"><Zap size={14} /><span>Distribuição ilustrativa. A interpretação depende dos coeficientes e do contexto individual.</span></div>
    </section>
    </>}
    <section className="panel athletes-panel">
      <div className="panel-heading"><div><span className="eyebrow">ATHLETE WORKSPACE</span><h3>Atletas em acompanhamento</h3></div><button className="text-action" onClick={() => onNavigate("athletes")}>Ver todos <ArrowRight size={14} /></button></div>
      <div className="athlete-list">{students.slice(0, 4).map((student, index) => <button className="athlete-row" key={student.id} onClick={() => onSelect(student)}><Avatar name={student.nomeCompleto} /><span className="athlete-name"><strong>{student.nomeCompleto}</strong><small>{student.email}</small></span><span className={`state-chip ${student.statusCadastro === "PENDENTE" ? "pending" : "active"}`}>{student.statusCadastro === "PENDENTE" ? "Pendente" : "Ativo"}</span><span className="athlete-last">{index === 0 ? "Hoje" : index === 1 ? "Ontem" : "28 nov."}</span><ChevronRight size={15} className="muted-icon" /></button>)}</div>
    </section>
    <section className="quick-actions"><span className="eyebrow">WORKSPACE TOOLS</span><h3>Continue de onde precisa.</h3><div className="quick-grid"><button onClick={() => onNavigate("training")}><div className="quick-icon lime"><Dumbbell size={18} /></div><span><strong>Training studio</strong><small>Prescrições e ciclos</small></span><ArrowUpRight size={15} /></button><button onClick={() => onNavigate("assessment")}><div className="quick-icon peach"><HeartPulse size={18} /></div><span><strong>Assessment studio</strong><small>Medidas e avaliações</small></span><ArrowUpRight size={15} /></button><button onClick={() => onNavigate("intelligence")}><div className="quick-icon blue"><Sparkles size={18} /></div><span><strong>Fitness intelligence</strong><small>Indicadores e tendências</small></span><ArrowUpRight size={15} /></button></div></section>
  </div>;
}
