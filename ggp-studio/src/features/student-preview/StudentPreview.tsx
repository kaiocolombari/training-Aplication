import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Activity, ArrowLeft, Bell, CalendarDays, ChevronRight, Dumbbell, Home, UserRound } from "lucide-react";
import type { Assessment, SessionUser, Student } from "../../shared/domain/types";
import { desktopApi } from "../../shared/api/desktopApi";
import { findMuscleGroupContributions, MUSCLE_GROUPS } from "../web-console/service/muscleGroups";

const MuscleViewer3D = lazy(() => import("../anatomy/MuscleViewer3D"));

type PreviewExercise = {
  id: string;
  treinoId: string;
  exercicio: string;
  series?: number | null;
  repeticoes?: number | null;
  carga?: number | null;
  ordem?: number | null;
  intervalo?: number | null;
  rirMax?: number | null;
  observacoes?: string | null;
  variacoes?: Array<{ id: string; exercicio: string }>;
};

type PreviewWorkout = { id: string; alunoId: string; nome: string; criadoEm?: string };
type PreviewDay = { id: string; data: string; diaSemana: number };
type PreviewDayWorkout = { id: string; diaId: string; treinoId: string; ordem: number };
type PreviewExecution = {
  id: string;
  treinoId: string;
  data: string;
  fim?: string | null;
  statusRegistro?: string;
  exercicios: Array<{ nome: string; series: Array<{ carga: number; repeticoes: number; concluida: boolean; usouPrescricao?: boolean; prescricaoConfirmada?: boolean }> }>;
};
type PreviewRecord = {
  treinos?: PreviewWorkout[];
  exerciciosTreino?: PreviewExercise[];
  dias?: PreviewDay[];
  treinosDia?: PreviewDayWorkout[];
  avaliacoes?: Assessment[];
  execucoesTreino?: PreviewExecution[];
  periodizacoes?: Array<{ id: string; nome?: string; dataInicio: string }>;
  aluno?: { nomeCompleto?: string; email?: string; telefone?: string; massa?: number; estatura?: number };
};

type PreviewTab = "hoje" | "treinos" | "evolucao" | "anatomia" | "perfil";
const tabs: { id: PreviewTab; label: string; icon: typeof Home }[] = [
  { id: "hoje", label: "Hoje", icon: Home },
  { id: "treinos", label: "Treinos", icon: CalendarDays },
  { id: "evolucao", label: "Evolução", icon: Activity },
  { id: "anatomia", label: "Músculos", icon: Dumbbell },
  { id: "perfil", label: "Perfil", icon: UserRound },
];

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export function StudentPreview({ student, session }: { student: Student | null; session: SessionUser | null }) {
  const [tab, setTab] = useState<PreviewTab>("hoje");
  const [page, setPage] = useState<"tabs" | "workout" | "execution">("tabs");
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(null);
  const [selectedMuscleId, setSelectedMuscleId] = useState<string | null>(null);
  const [record, setRecord] = useState<PreviewRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const studentId = student?.id ?? null;

  useEffect(() => {
    let active = true;
    if (!studentId || studentId.startsWith("demo-") || !session) {
      setRecord(null);
      setError("");
      setLoading(false);
      return;
    }
    setRecord(null);
    setLoading(true);
    setError("");
    desktopApi.get<PreviewRecord>(`/api/cadastros/alunos/${studentId}`)
      .then((resource) => {
        if (active) setRecord(resource.data);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "Não foi possível carregar os dados do aluno.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [studentId, session?.usuarioId]);

  const workouts = useMemo(() => (record?.treinos ?? []).filter((item) => item.alunoId === studentId), [record, studentId]);
  const exercises = useMemo(() => record?.exerciciosTreino ?? [], [record]);
  const selectedWorkout = workouts.find((item) => item.id === selectedWorkoutId) ?? null;
  const selectedExercises = exercises.filter((item) => item.treinoId === selectedWorkoutId).sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
  const actualSets = (record?.execucoesTreino ?? []).filter((execution) => execution.statusRegistro !== "concluida_sem_registro")
    .flatMap((execution) => execution.exercicios)
    .flatMap((exercise) => exercise.series.filter((set) => set.concluida && (!set.usouPrescricao || set.prescricaoConfirmada) && (set.carga > 0 || set.repeticoes > 0)));
  const totalVolume = actualSets.reduce((sum, set) => sum + set.carga * set.repeticoes, 0);
  const today = dateKey(new Date());
  const weekSchedule = useMemo(() => {
    const now = new Date();
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
      const key = dateKey(date);
      const day = (record?.dias ?? []).find((item) => item.data.slice(0, 10) === key);
      const links = (record?.treinosDia ?? []).filter((link) => link.diaId === day?.id).sort((a, b) => a.ordem - b.ordem);
      const dayWorkouts = links.map((link) => workouts.find((workout) => workout.id === link.treinoId)).filter((item): item is PreviewWorkout => Boolean(item));
      return { key, label: date.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""), date: date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), workouts: dayWorkouts };
    });
  }, [record, workouts]);
  const todayWorkouts = weekSchedule.find((day) => day.key === today)?.workouts ?? [];
  const latestAssessment = [...(record?.avaliacoes ?? [])].sort((a, b) => (b.realizadaEm ?? "").localeCompare(a.realizadaEm ?? ""))[0];
  const muscleVolume = useMemo(() => {
    const volume: Record<string, number> = {};
    for (const exercise of exercises) {
      for (const contribution of findMuscleGroupContributions(exercise.exercicio)) {
        volume[contribution.id] = (volume[contribution.id] ?? 0) + Math.max(0, exercise.series ?? 0) * contribution.factor;
      }
    }
    return volume;
  }, [exercises]);
  const coveredMuscleIds = Object.keys(muscleVolume);
  const muscleNames = coveredMuscleIds.map((id) => MUSCLE_GROUPS.find((group) => group.id === id)?.name ?? id);

  useEffect(() => {
    setSelectedWorkoutId(null);
    setSelectedMuscleId(null);
    setPage("tabs");
    setTab("hoje");
  }, [studentId]);

  function openWorkout(id: string) {
    setSelectedWorkoutId(id);
    setPage("workout");
  }

  if (!student) {
    return <section className="panel student-preview-empty"><SmartphoneGlyph /><h3>Selecione um aluno para visualizar o aplicativo</h3><p>A prévia usa a ficha e os registros vinculados ao aluno ativo no GGP Studio.</p></section>;
  }

  return (
    <section className="student-preview-workspace">
      <div className="student-preview-intro">
        <div><span className="eyebrow">MOBILE EXPERIENCE · READ ONLY</span><h2>Visão do aluno</h2><p>Prévia da experiência do aplicativo para <strong>{student.nomeCompleto}</strong>. Navegue pelas telas sem alterar dados ou registrar treinos.</p></div>
        <div className="student-preview-state"><span className="status-dot online" /> Prévia somente leitura</div>
      </div>
      <div className="student-preview-layout">
        <div className="student-phone-wrap">
          <div className="student-phone">
            <div className="student-phone-frame">
              <div className="student-phone-status"><span>9:41</span><span>●●●  ▰</span></div>
              <div className="student-phone-appbar">
                {page !== "tabs" ? <button type="button" onClick={() => setPage("tabs")} aria-label="Voltar"><ArrowLeft size={17} /></button> : <span className="student-phone-brand">GGP <i>TRAINING</i></span>}
                <span className="student-phone-avatar">{initials(student.nomeCompleto)}</span>
              </div>
              {loading ? <div className="student-phone-loading"><span className="spin-dot" /> Carregando dados reais do aluno…</div> : error ? <div className="student-phone-message"><strong>Não foi possível carregar a prévia</strong><p>{error}</p></div> : (
                <div className="student-phone-content">
                  {page === "execution" ? (
                    <div className="student-phone-screen">
                      <span className="student-phone-eyebrow">MODO DE PRÉVIA</span><h2>{selectedWorkout?.nome ?? "Execução do treino"}</h2>
                      <div className="student-preview-readonly-note">A tela de execução é exibida sem gravar séries, cargas ou repetições.</div>
                      {selectedExercises.map((exercise, index) => <div className="student-phone-exercise" key={exercise.id}><span className="student-phone-exercise-number">{String(index + 1).padStart(2, "0")}</span><div><strong>{exercise.exercicio}</strong><small>{exercise.series ?? "—"} séries · {exercise.repeticoes ?? "—"} reps · {exercise.carga ?? "—"} kg</small></div></div>)}
                      <button className="student-phone-primary" type="button" onClick={() => setPage("workout")}>Voltar aos detalhes</button>
                    </div>
                  ) : page === "workout" ? (
                    <div className="student-phone-screen">
                      <span className="student-phone-eyebrow">DETALHES DO TREINO</span><h2>{selectedWorkout?.nome ?? "Treino"}</h2><p className="student-phone-subtitle">{selectedExercises.length} exercícios · {selectedExercises.reduce((sum, item) => sum + (item.series ?? 0), 0)} séries prescritas</p>
                      {selectedExercises.map((exercise, index) => <div className="student-phone-exercise" key={exercise.id}><span className="student-phone-exercise-number">{String(index + 1).padStart(2, "0")}</span><div><strong>{exercise.exercicio}</strong><small>{exercise.series ?? "—"} × {exercise.repeticoes ?? "—"} · {exercise.carga ?? "—"} kg · {exercise.intervalo ?? "—"} s</small>{exercise.observacoes ? <small>{exercise.observacoes}</small> : null}</div></div>)}
                      <button className="student-phone-primary" type="button" onClick={() => setPage("execution")}>Visualizar execução</button>
                    </div>
                  ) : (
                    <div className="student-phone-screen">
                      {tab === "hoje" && <>
                        <span className="student-phone-eyebrow">SEU TREINO, SUA ROTINA</span><h2>Olá, {student.nomeCompleto.split(" ")[0]}.</h2><p className="student-phone-subtitle">{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}</p>
                        <div className="student-phone-hero"><span>SEU PLANEJAMENTO</span><strong>{todayWorkouts.length ? todayWorkouts[0].nome : "Dia de recuperação"}</strong><small>{todayWorkouts.length ? "Treino programado para hoje" : "Nenhum treino vinculado para hoje"}</small></div>
                        <div className="student-phone-section-title">Próximos passos <Bell size={14} /></div>
                        {todayWorkouts.length ? todayWorkouts.map((workout) => <button className="student-phone-workout" type="button" key={workout.id} onClick={() => openWorkout(workout.id)}><span><Dumbbell size={16} /></span><strong>{workout.nome}</strong><ChevronRight size={16} /></button>) : <div className="student-phone-muted-card">Seu personal ainda não vinculou um treino para esta data.</div>}
                        <div className="student-phone-section-title">Seu acompanhamento</div><div className="student-phone-mini-grid"><div><strong>{workouts.length}</strong><small>Treinos</small></div><div><strong>{record?.avaliacoes?.length ?? 0}</strong><small>Avaliações</small></div></div>
                        <div className="student-phone-section-title">Sua semana</div><div className="student-phone-week-grid">{weekSchedule.map((day) => <div key={day.key} className={day.key === today ? "today" : ""}><small>{day.label}</small><strong>{day.date}</strong><span>{day.workouts.length ? day.workouts.map((workout) => workout.nome).join(" · ") : "Descanso"}</span></div>)}</div>
                      </>}
                      {tab === "treinos" && <>
                        <span className="student-phone-eyebrow">SUA FICHA</span><h2>Treinos</h2><p className="student-phone-subtitle">Consulte os exercícios e parâmetros prescritos pelo personal.</p>
                        {workouts.length ? workouts.map((workout) => <button className="student-phone-workout" type="button" key={workout.id} onClick={() => openWorkout(workout.id)}><span><Dumbbell size={16} /></span><strong>{workout.nome}</strong><ChevronRight size={16} /></button>) : <div className="student-phone-muted-card">Nenhum treino foi associado a este aluno.</div>}
                      </>}
                      {tab === "evolucao" && <>
                        <span className="student-phone-eyebrow">DADOS REGISTRADOS</span><h2>Sua evolução</h2><p className="student-phone-subtitle">Somente avaliações e execuções efetivamente registradas.</p>
                        <div className="student-phone-mini-grid"><div><strong>{record?.avaliacoes?.length ?? 0}</strong><small>Avaliações</small></div><div><strong>{actualSets.length}</strong><small>Séries reais</small></div></div>
                        <div className="student-phone-metric"><small>Último peso registrado</small><strong>{latestAssessment?.peso != null ? `${latestAssessment.peso} kg` : "Sem registro"}</strong><small>{formatDate(latestAssessment?.realizadaEm)}</small></div>
                        <div className="student-phone-metric"><small>Volume de carga registrado</small><strong>{totalVolume > 0 ? `${Math.round(totalVolume).toLocaleString("pt-BR")} kg` : "Sem dados"}</strong><small>Somatório de carga × repetições concluídas.</small></div>
                      </>}
                      {tab === "anatomia" && <>
                        <span className="student-phone-eyebrow">MAPA MUSCULAR</span><h2>Foco muscular</h2><p className="student-phone-subtitle">Grupos identificados nas prescrições atuais.</p>
                        <div className="student-phone-anatomy-viewer"><Suspense fallback={<div className="student-phone-anatomy-loading">Carregando modelo 3D…</div>}><MuscleViewer3D selectedMuscleId={selectedMuscleId} onMuscleSelected={setSelectedMuscleId} coveredMuscleIds={coveredMuscleIds} volumeByMuscle={muscleVolume} mode="exercise-volume" /></Suspense></div>
                        <div className="student-phone-muscle-list">{muscleNames.slice(0, 8).map((name) => <span key={name}>{name}</span>)}</div>
                      </>}
                      {tab === "perfil" && <>
                        <span className="student-phone-eyebrow">SUA CONTA</span><h2>Perfil</h2><div className="student-phone-profile"><span>{initials(student.nomeCompleto)}</span><strong>{student.nomeCompleto}</strong><small>{student.email}</small></div>
                        <div className="student-phone-metric"><small>Profissional que acompanha</small><strong>{student.convidadoPorPersonalNome ?? "Equipe GGP"}</strong></div>
                        <div className="student-phone-metric"><small>Status do cadastro</small><strong>{student.statusCadastro ?? "Ativo"}</strong></div>
                      </>}
                    </div>
                  )}
                </div>
              )}
              {page === "tabs" && <nav className="student-phone-tabs">{tabs.map(({ id, label, icon: Icon }) => <button type="button" key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}><Icon size={16} /><small>{label}</small></button>)}</nav>}
              <div className="student-phone-home-indicator" />
            </div>
          </div>
          <div className="student-preview-caption">Visualização simulada em formato de aparelho · ações de treino não são enviadas.</div>
        </div>
        <aside className="student-preview-side">
          <div className="panel student-preview-info"><span className="eyebrow">ALUNO SELECIONADO</span><div className="student-preview-person"><span>{initials(student.nomeCompleto)}</span><div><strong>{student.nomeCompleto}</strong><small>{student.email}</small></div></div><div className="student-preview-data"><div><small>Treinos na ficha</small><strong>{workouts.length}</strong></div><div><small>Avaliações</small><strong>{record?.avaliacoes?.length ?? 0}</strong></div><div><small>Execuções reais</small><strong>{record?.execucoesTreino?.length ?? 0}</strong></div></div></div>
          <div className="panel student-preview-info"><span className="eyebrow">ESTADO DOS DADOS</span><h3>{loading ? "Sincronizando prévia" : error ? "Dados indisponíveis" : record ? "Dados carregados da API" : "Aguardando dados"}</h3><p>{error || (record ? "O conteúdo exibido no aparelho é derivado da ficha, periodização, avaliações e execuções associadas ao aluno selecionado." : "Selecione um aluno real e mantenha uma sessão profissional ativa para carregar o conteúdo.")}</p><button type="button" className="button button-secondary" onClick={() => { setTab("hoje"); setPage("tabs"); }}>Voltar à tela inicial</button></div>
          <div className="student-preview-info student-preview-note"><strong>Importante</strong><p>Esta área é uma prévia de interface para o personal. Ela não autentica como aluno, não simula notificações reais e não cria execuções. Os dados de prescrição são apresentados como planejamento; os indicadores de evolução usam apenas registros existentes.</p></div>
        </aside>
      </div>
    </section>
  );
}

function SmartphoneGlyph() {
  return <div className="student-preview-empty-icon"><UserRound size={25} /></div>;
}

export default StudentPreview;
