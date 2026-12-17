import { useEffect, useState } from "react";
import { Activity, CheckCircle2, Dumbbell, Gauge, HeartPulse, ShieldCheck, Users } from "lucide-react";
import { calculateRosterCoverage } from "../../shared/analytics/analytics";
import { MetricCard } from "../../shared/components/MetricCard";
import { desktopApi } from "../../shared/api/desktopApi";
import type { Exercise, SessionUser, Student } from "../../shared/domain/types";

type OperationalMetrics = {
  alunosAtivos: number;
  sessoesNosUltimos7Dias: number;
  enviosAguardandoRevisao: number;
  alertasDeDor: number;
  solicitacoesAvaliacaoPendentes: number;
  feedbacksNovos: number;
  tarefasAtrasadas: number;
};

export function Intelligence({ students, exercises, demoMode, session }: { students: Student[]; exercises: Exercise[]; demoMode: boolean; session: SessionUser | null }) {
  const [coverage, setCoverage] = useState(() => calculateRosterCoverage(students));
  const [operational, setOperational] = useState<OperationalMetrics | null>(null);
  useEffect(() => {
    let active = true;
    desktopApi.analyzeRoster(students).then((result) => { if (active) setCoverage(result); })
      .catch(() => { if (active) setCoverage(calculateRosterCoverage(students)); });
    return () => { active = false; };
  }, [students]);
  useEffect(() => {
    if (!session) { setOperational(null); return; }
    let active = true;
    desktopApi.get<OperationalMetrics>("/api/personal/acompanhamento")
      .then((result) => { if (active) setOperational(result.data); })
      .catch(() => { if (active) setOperational(null); });
    return () => { active = false; };
  }, [session?.usuarioId]);
  return <div className="intelligence-grid"><section className="panel intelligence-hero"><div><span className="eyebrow">LOCAL ANALYTICS ENGINE</span><h2>Qualidade dos dados<br /><em>antes da predição.</em></h2><p>{demoMode ? "Dataset demonstrativo. Conecte a API para analisar a base real." : "Indicadores determinísticos calculados localmente sobre os dados disponíveis no cache/API."}</p></div><div className="intelligence-orb"><div><Activity size={42} /><span>GGP</span></div></div></section><div className="metric-grid intelligence-metrics"><MetricCard label="Atletas na base" value={String(coverage.total)} change="LOCAL" caption="Registros acessíveis no cache" icon={Users} /><MetricCard label="Cadastros ativos" value={String(coverage.active)} change="STATUS" caption={`${coverage.pending} cadastro(s) pendente(s)`} icon={CheckCircle2} tone="sand" /><MetricCard label="Cadastro completo" value={`${coverage.completenessPercent}%`} change="COBERTURA" caption={`${coverage.withBoth} de ${coverage.total} perfis com nome e e-mail`} icon={Gauge} tone="blue" /><MetricCard label="Catálogo técnico" value={String(exercises.length)} change="ITENS" caption="Exercícios carregados" icon={Dumbbell} tone="rose" /></div>{operational && <section className="metric-grid intelligence-metrics"><MetricCard label="Sessões · 7 dias" value={String(operational.sessoesNosUltimos7Dias)} change="API" caption={`${operational.alunosAtivos} atletas ativos`} icon={Activity} /><MetricCard label="Revisões pendentes" value={String(operational.enviosAguardandoRevisao)} change="ATENÇÃO" caption="Execuções aguardando análise" icon={CheckCircle2} tone="sand" /><MetricCard label="Alertas de dor" value={String(operational.alertasDeDor)} change="SAÚDE" caption="Relatos recentes na operação" icon={HeartPulse} tone="rose" /><MetricCard label="Pendências" value={String(operational.solicitacoesAvaliacaoPendentes + operational.feedbacksNovos + operational.tarefasAtrasadas)} change="API" caption={`${operational.solicitacoesAvaliacaoPendentes} avaliações · ${operational.feedbacksNovos} feedbacks · ${operational.tarefasAtrasadas} tarefas atrasadas`} icon={Gauge} tone="blue" /></section>}<section className="panel intelligence-chart"><div className="panel-heading"><div><span className="eyebrow">DATA QUALITY</span><h3>Integridade do cadastro básico</h3><p>Presença dos campos nome e e-mail no DTO de alunos.</p></div><span className="read-only-chip">Cálculo local</span></div><div className="coverage-list"><div><span>Nome completo</span><strong>{coverage.withName}/{coverage.total}</strong><i><b style={{ width: `${coverage.total ? coverage.withName / coverage.total * 100 : 0}%` }} /></i></div><div><span>E-mail</span><strong>{coverage.withEmail}/{coverage.total}</strong><i><b style={{ width: `${coverage.total ? coverage.withEmail / coverage.total * 100 : 0}%` }} /></i></div><div><span>Ambos os campos</span><strong>{coverage.withBoth}/{coverage.total}</strong><i><b style={{ width: `${coverage.completenessPercent}%` }} /></i></div></div></section><section className="panel intelligence-note"><div className="quick-icon lime"><ShieldCheck size={18} /></div><div><strong>Sem inferência clínica ou predição ativa.</strong><p>O Studio começa por qualidade e indicadores observáveis. Modelos próprios só serão habilitados depois de validar histórico, completude, consistência e volume dos dados longitudinais.</p></div></section></div>;
}
