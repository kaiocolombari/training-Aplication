import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity, ArrowRight, ArrowUpRight, Bell, BookOpen, CalendarDays,
  CheckCircle2, ChevronDown, ChevronRight, CircleHelp, Clock3,
  Cloud, CloudOff, Dumbbell, FileChartColumnIncreasing, Filter, Gauge,
  HeartPulse, LayoutDashboard, Library, LockKeyhole, LogOut, MoreHorizontal,
  RefreshCw, Search, Settings2, ShieldCheck, SlidersHorizontal, Sparkles,
  Target, Users, X, Zap,
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import { desktopApi, type ApiResource, type Bootstrap, type LocalOperation, type LocalStatus } from "./api";
import { calculateRosterCoverage } from "./analytics";
import { AthleteHistory, PerformanceWorkbench, PeriodizationWorkbench } from "./AdvancedModules";
const AnatomyStudio = lazy(() => import("./AnatomyStudio"));
import { demoAssessments, demoExercises, demoMuscles, demoStudents, muscleDistribution, performanceSeries } from "./demo";
import type { Assessment, Exercise, MuscleGroup, Periodization, SessionUser, Student, ViewId, Workout } from "./types";
import "./App.css";

const navItems: { id: ViewId; label: string; group: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Visão geral", group: "Workspace", icon: LayoutDashboard },
  { id: "athletes", label: "Atletas", group: "Workspace", icon: Users },
  { id: "training", label: "Training studio", group: "Operação", icon: Dumbbell },
  { id: "assessment", label: "Assessment studio", group: "Operação", icon: HeartPulse },
  { id: "intelligence", label: "Fitness intelligence", group: "Inteligência", icon: FileChartColumnIncreasing },
  { id: "library", label: "Biblioteca", group: "Inteligência", icon: Library },
  { id: "anatomy", label: "Anatomia 3D", group: "Inteligência", icon: Activity },
];

const viewMeta: Record<ViewId, { eyebrow: string; title: string; description: string }> = {
  overview: { eyebrow: "PERFORMANCE WORKSPACE", title: "Visão geral", description: "Uma leitura integrada da operação, do treinamento e da evolução dos atletas." },
  athletes: { eyebrow: "ATHLETE WORKSPACE", title: "Atletas", description: "Contexto individual, histórico e acompanhamento em um só lugar." },
  training: { eyebrow: "TRAINING STUDIO", title: "Planejamento de treinamento", description: "Prescrição, periodização e distribuição de volume com visão de ciclo." },
  assessment: { eyebrow: "ASSESSMENT STUDIO", title: "Avaliações físicas", description: "Registros, comparações e acompanhamento da evolução corporal." },
  intelligence: { eyebrow: "FITNESS INTELLIGENCE", title: "Inteligência de performance", description: "Indicadores observáveis e tendências construídas a partir dos dados do GGP." },
  library: { eyebrow: "EXERCISE KNOWLEDGE", title: "Biblioteca de exercícios", description: "Catálogo técnico, grupos musculares e repertório de movimentos." },
  anatomy: { eyebrow: "ANATOMY WORKSPACE", title: "Anatomia 3D", description: "Explore regiões musculares em um modelo tridimensional executado localmente." },
  settings: { eyebrow: "LOCAL ENVIRONMENT", title: "Configurações", description: "Conexão com a API, armazenamento local e estado do ambiente." },
};

function arrayFrom<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const key of ["items", "data", "resultados", "alunos", "registros"]) {
      if (Array.isArray(record[key])) return record[key] as T[];
    }
  }
  return [];
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

function MetricCard({ label, value, change, caption, icon: Icon, tone = "mint" }: {
  label: string; value: string; change: string; caption: string; icon: typeof Activity; tone?: string;
}) {
  return <article className="metric-card">
    <div className="metric-top"><span>{label}</span><span className={`metric-icon ${tone}`}><Icon size={17} /></span></div>
    <div className="metric-value-row"><strong>{value}</strong><span className="metric-change"><ArrowUpRight size={13} />{change}</span></div>
    <p>{caption}</p>
  </article>;
}

function Avatar({ name, size = "normal" }: { name: string; size?: "normal" | "small" | "large" }) {
  const palette = ["sage", "sand", "blue", "rose"];
  const index = Math.abs(name.split("").reduce((total, char) => total + char.charCodeAt(0), 0)) % palette.length;
  return <span className={`avatar avatar-${size} ${palette[index]}`}>{initials(name)}</span>;
}

function App() {
  const [bootstrap, setBootstrap] = useState<Bootstrap | null>(null);
  const [view, setView] = useState<ViewId>("overview");
  const [session, setSession] = useState<SessionUser | null>(null);
  const [apiBaseUrl, setApiBaseUrl] = useState("https://localhost:7285");
  const [students, setStudents] = useState<Student[]>(demoStudents);
  const [exercises, setExercises] = useState<Exercise[]>(demoExercises);
  const [muscles, setMuscles] = useState<MuscleGroup[]>(demoMuscles);
  const [assessments, setAssessments] = useState<Assessment[]>(demoAssessments);
  const [periodizations, setPeriodizations] = useState<Periodization[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(demoStudents[0]);
  const [resourceSource, setResourceSource] = useState<"demo" | "server" | "local-cache">("demo");
  const [localStatus, setLocalStatus] = useState<LocalStatus | null>(null);
  const [localOperations, setLocalOperations] = useState<LocalOperation[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showConnect, setShowConnect] = useState(false);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [apiHealthy, setApiHealthy] = useState(false);

  useEffect(() => {
    let active = true;
    desktopApi.bootstrap().then(async (result) => {
      if (!active) return;
      setBootstrap(result);
      setApiBaseUrl(result.apiBaseUrl);
      const status = await desktopApi.localStatus().catch(() => null);
      if (active && status) setLocalStatus(status);
      const restored = await desktopApi.currentSession().catch(() => desktopApi.cachedSession().catch(() => null));
      if (active && restored) {
        setSession(restored);
        await loadWorkspace(restored);
      }
    }).catch((reason) => {
      if (active) setError(String(reason));
    });
    return () => { active = false; };
  }, []);

  const loadResource = useCallback(async <T,>(path: string): Promise<ApiResource<T> | null> => {
    try {
      return await desktopApi.get<T>(path);
    } catch {
      return desktopApi.cached<T>(path).catch(() => null);
    }
  }, []);

  const loadWorkspace = useCallback(async (user: SessionUser) => {
    setLoading(true);
    setError("");
    const resources = await Promise.all([
      loadResource<Student[]>("/api/aluno"),
      loadResource<Exercise[]>("/api/exercicios/catalogo?limite=100"),
      loadResource<MuscleGroup[]>("/api/grupos-musculares"),
      loadResource<unknown>("/api/relatorios"),
      loadResource<Workout[]>("/api/treinos"),
    ]);
    const valid = resources.filter((resource): resource is ApiResource<unknown> => resource !== null);
    if (valid.length === 0) {
      setApiHealthy(false);
      setError("A API não respondeu e ainda não há dados em cache. O ambiente de apresentação continua disponível.");
    } else {
      setApiHealthy(resources.some((resource) => resource?.source === "server"));
      const studentsData = resources[0]?.data;
      const exercisesData = resources[1]?.data;
      const musclesData = resources[2]?.data;
      const workoutsData = resources[4]?.data;
      if (studentsData) setStudents(arrayFrom<Student>(studentsData));
      if (exercisesData) setExercises(arrayFrom<Exercise>(exercisesData));
      if (musclesData) setMuscles(arrayFrom<MuscleGroup>(musclesData));
      if (workoutsData) setWorkouts(arrayFrom<Workout>(workoutsData));
      setResourceSource(valid.some((resource) => resource.source === "server") ? "server" : "local-cache");
      if (user.tipo === "ADMIN" || user.tipo === "PERSONAL") {
        const report = resources[3]?.data as Record<string, unknown> | null;
        if (report) {
          const reportItems = arrayFrom<Assessment>(report);
          if (reportItems.length) setAssessments(reportItems);
        }
      }
    }
    const status = await desktopApi.localStatus().catch(() => null);
    if (status) setLocalStatus(status);
    const operations = await desktopApi.localOperations().catch(() => []);
    setLocalOperations(operations);
    setLoading(false);
  }, [loadResource]);

  const refreshStudent = useCallback(async (student: Student) => {
    if (!session || student.id.startsWith("demo-")) {
      setAssessments(demoAssessments);
      setPeriodizations([]);
      return;
    }
    const [evaluations, plans] = await Promise.all([
      loadResource<Assessment[]>(`/api/alunos/${student.id}/avaliacoes`),
      loadResource<Periodization[]>(`/api/alunos/${student.id}/periodizacoes`),
    ]);
    if (evaluations) setAssessments(arrayFrom<Record<string, unknown>>(evaluations.data).map((item) => ({
      ...item,
      massa: typeof item.peso === "number" ? item.peso : typeof item.massa === "number" ? item.massa : null,
      criadoEm: typeof item.criadaEm === "string" ? item.criadaEm : typeof item.criadoEm === "string" ? item.criadoEm : undefined,
      dataAvaliacao: typeof item.realizadaEm === "string" ? item.realizadaEm : typeof item.dataAvaliacao === "string" ? item.dataAvaliacao : undefined,
    })) as Assessment[]);
    if (plans) setPeriodizations(arrayFrom<Periodization>(plans.data));
  }, [session, loadResource]);

  const connect = async (event: FormEvent) => {
    event.preventDefault();
    if (!acceptedTerms) {
      setError("É necessário confirmar a leitura e o aceite dos termos vigentes para autenticar.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const url = await desktopApi.setBaseUrl(apiBaseUrl);
      setApiBaseUrl(url);
      const user = await desktopApi.login(email, password);
      if (user.tipo !== "ADMIN" && user.tipo !== "PERSONAL") {
        await desktopApi.logout();
        throw new Error("O GGP Studio é destinado aos perfis profissionais ADMIN e PERSONAL.");
      }
      setSession(user);
      setShowConnect(false);
      setPassword("");
      setNotice(`Conectado como ${user.nome}.`);
      await loadWorkspace(user);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setLoading(false);
    }
  };

  const disconnect = async () => {
    await desktopApi.logout().catch(() => undefined);
    setSession(null);
    setApiHealthy(false);
    setResourceSource("demo");
    setStudents(demoStudents);
    setExercises(demoExercises);
    setMuscles(demoMuscles);
    setAssessments(demoAssessments);
    setPeriodizations([]);
    setWorkouts([]);
    setLocalOperations([]);
    setLocalStatus(null);
    setSelectedStudent(demoStudents[0]);
    setNotice("Sessão encerrada. O Studio voltou ao ambiente de apresentação local.");
    setView("overview");
  };

  const refresh = async () => {
    if (!session) return;
    setRefreshing(true);
    await loadWorkspace(session);
    if (selectedStudent) await refreshStudent(selectedStudent);
    setRefreshing(false);
  };

  const filteredStudents = useMemo(() => students.filter((student) =>
    `${student.nomeCompleto} ${student.email}`.toLowerCase().includes(search.toLowerCase())
  ), [students, search]);

  const page = viewMeta[view];
  const demoMode = resourceSource === "demo";

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand-lockup">
        <div className="brand-mark"><Activity size={21} strokeWidth={2.5} /></div>
        <div><strong>ggp<span>.</span>studio</strong><small>PERFORMANCE SYSTEM</small></div>
      </div>
      <div className="workspace-switch"><div className="workspace-symbol">G</div><div><strong>GGP Performance</strong><small>Workspace privado</small></div><ChevronDown size={14} /></div>
      <nav className="main-nav">
        {["Workspace", "Operação", "Inteligência"].map((group) => <div className="nav-group" key={group}>
          <span className="nav-label">{group}</span>
          {navItems.filter((item) => item.group === group).map(({ id, label, icon: Icon }) =>
            <button key={id} className={`nav-item ${view === id ? "active" : ""}`} onClick={() => setView(id)}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{id === "athletes" && <small>{students.length}</small>}
            </button>
          )}
        </div>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="sync-mini"><span className={`status-dot ${apiHealthy ? "online" : "offline"}`} /><div><strong>{apiHealthy ? "API sincronizada" : demoMode ? "Ambiente local" : "Cache local"}</strong><small>{apiHealthy ? "Conexão estabelecida" : "Dados de apresentação"}</small></div></div>
        <button className={`nav-item ${view === "settings" ? "active" : ""}`} onClick={() => setView("settings")}><Settings2 size={17} /><span>Configurações</span></button>
        <div className="sidebar-user">
          <Avatar name={session?.nome ?? "Equipe GGP"} />
          <div><strong>{session?.nome ?? "GGP Studio"}</strong><small>{session?.tipo ?? "Modo apresentação"}</small></div>
          {session && <button className="icon-button subtle" title="Encerrar sessão" onClick={disconnect}><LogOut size={15} /></button>}
        </div>
      </div>
    </aside>

    <main className="main-panel">
      <header className="topbar">
        <div className="breadcrumb"><span>GGP Studio</span><ChevronRight size={13} /><strong>{page.title}</strong></div>
        <div className="topbar-actions">
          <div className={`connection-pill ${apiHealthy ? "connected" : ""}`}><span className="status-dot" />{apiHealthy ? "Conectado" : "Local"}</div>
          <button className="icon-button" title="Atualizar dados" onClick={refresh} disabled={!session || refreshing}>{refreshing ? <RefreshCw className="spin" size={17} /> : <RefreshCw size={17} />}</button>
          <button className="icon-button notification-button" title="Notificações"><Bell size={17} /><i /></button>
          <div className="topbar-divider" />
          <button className="profile-trigger" onClick={() => setShowConnect(true)}>
            <Avatar name={session?.nome ?? "GGP Studio"} size="small" />
            <span><strong>{session?.nome ?? "Conectar API"}</strong><small>{session?.tipo ?? "Sessão profissional"}</small></span>
            <ChevronDown size={14} />
          </button>
        </div>
      </header>

      <div className="content-scroll">
        <div className="page-heading">
          <div><div className="eyebrow">{page.eyebrow}</div><h1>{page.title}</h1><p>{page.description}</p></div>
          <div className="heading-actions">
            {demoMode && <span className="demo-badge"><Sparkles size={13} /> AMBIENTE DE APRESENTAÇÃO</span>}
            {session ? <button className="button button-secondary" onClick={refresh}><RefreshCw size={15} /> Sincronizar</button> : <button className="button button-primary" onClick={() => setShowConnect(true)}><Cloud size={15} /> Conectar API</button>}
          </div>
        </div>

        {notice && <div className="notice-banner"><CheckCircle2 size={16} />{notice}<button onClick={() => setNotice("")}><X size={14} /></button></div>}
        {error && <div className="error-banner"><CircleHelp size={16} />{error}<button onClick={() => setError("")}><X size={14} /></button></div>}

        {view === "overview" && <Overview students={students} exercises={exercises} onNavigate={setView} onSelect={(student) => { setSelectedStudent(student); setView("athletes"); void refreshStudent(student); }} />}
        {view === "athletes" && <Athletes students={filteredStudents} search={search} setSearch={setSearch} selected={selectedStudent} onSelect={(student) => { setSelectedStudent(student); void refreshStudent(student); }} assessments={assessments} periodizations={periodizations} muscles={muscles} />}
        {view === "training" && <><Training exercises={exercises} muscles={muscles} students={students} selectedStudent={selectedStudent} setSelectedStudent={setSelectedStudent} session={session} onCreated={refresh} /><PeriodizationCreator selectedStudent={selectedStudent} session={session} onCreated={() => { void refresh(); if (selectedStudent) void refreshStudent(selectedStudent); }} /><PeriodizationWorkbench student={selectedStudent} session={session} plans={periodizations} workouts={workouts} muscles={muscles} onRefresh={() => { if (selectedStudent) void refreshStudent(selectedStudent); }} /><PerformanceWorkbench student={selectedStudent} session={session} workouts={workouts} plans={periodizations} /><WorkoutList workouts={workouts} /></>}
        {view === "assessment" && <><Assessment assessments={assessments} selectedStudent={selectedStudent} students={students} session={session} onCreated={() => { if (selectedStudent) void refreshStudent(selectedStudent); void desktopApi.localOperations().then(setLocalOperations); void desktopApi.localStatus().then(setLocalStatus); }} onSelectStudent={(student) => { setSelectedStudent(student); void refreshStudent(student); }} /><AthleteHistory student={selectedStudent} session={session} assessments={assessments} workouts={workouts} /></>}
        {view === "intelligence" && <><Intelligence students={students} exercises={exercises} demoMode={demoMode} /><PerformanceWorkbench student={selectedStudent} session={session} workouts={workouts} plans={periodizations} /></>}
        {view === "library" && <LibraryView exercises={exercises} muscles={muscles} />}
        {view === "anatomy" && <Suspense fallback={<div className="panel empty-state">Carregando motor anatômico 3D local…</div>}><AnatomyStudio muscles={muscles} /></Suspense>}
        {view === "settings" && <><Settings bootstrap={bootstrap} apiBaseUrl={apiBaseUrl} setApiBaseUrl={setApiBaseUrl} session={session} localStatus={localStatus} onConnect={() => setShowConnect(true)} onRefresh={refresh} /><OutboxPanel operations={localOperations} onDiscard={async (id) => { await desktopApi.discardOperation(id); setLocalOperations(await desktopApi.localOperations().catch(() => [])); setLocalStatus(await desktopApi.localStatus().catch(() => null)); }} /></>}
      </div>
      <footer className="statusbar">
        <span><span className={`status-dot ${apiHealthy ? "online" : "offline"}`} />{apiHealthy ? "API online" : "Operação local"}</span>
        <span><LockKeyhole size={12} /> Sessão e dados locais protegidos pelo sistema operacional</span>
        <span>GGP Studio <b>0.1.0</b></span>
      </footer>
    </main>

    {showConnect && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowConnect(false); }}>
      <form className="connect-modal" onSubmit={connect}>
        <div className="modal-heading"><div className="brand-mark"><ShieldCheck size={20} /></div><button type="button" className="icon-button" onClick={() => setShowConnect(false)}><X size={17} /></button></div>
        <div className="eyebrow">CONEXÃO SEGURA</div><h2>Conectar ao GGP</h2><p>Use suas credenciais profissionais. A autenticação é validada pela API existente e os tokens são mantidos no cofre do sistema operacional.</p>
        <label>Endereço da API<input value={apiBaseUrl} onChange={(event) => setApiBaseUrl(event.target.value)} placeholder="https://localhost:7285" /></label>
        <label>E-mail profissional<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@equipe.com.br" required /></label>
        <label>Senha<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Sua senha" required /></label>
        <label className="terms-check"><input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} /><span>Confirmo que li e aceito os termos vigentes do GGP ({bootstrap?.termsVersion ?? "2026-11-28.1"}).</span></label>
        <button className="button button-primary full-width" type="submit" disabled={loading}>{loading ? <><RefreshCw className="spin" size={15} /> Validando...</> : <><LockKeyhole size={15} /> Autenticar com a API</>}</button>
        <div className="modal-footnote"><ShieldCheck size={14} /> O Studio não armazena sua senha.</div>
      </form>
    </div>}
  </div>;
}

function Overview({ students, exercises, onNavigate, onSelect }: {
  students: Student[]; exercises: Exercise[]; onNavigate: (view: ViewId) => void; onSelect: (student: Student) => void;
}) {
  const active = students.filter((student) => (student.statusCadastro ?? "APROVADO") === "APROVADO").length;
  return <div className="dashboard-grid">
    <section className="hero-card">
      <div className="hero-copy"><span className="hero-kicker"><Sparkles size={13} /> INTELLIGENCE, IN MOTION</span><h2>Treinamento com<br /><em>contexto. Evolução com dados.</em></h2><p>Planeje, acompanhe e interprete a jornada de cada atleta em um único ambiente de trabalho.</p><button className="hero-link" onClick={() => onNavigate("athletes")}>Explorar atletas <ArrowRight size={15} /></button></div>
      <div className="hero-visual"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="hero-core"><Activity size={52} strokeWidth={1.15} /></div><span className="orbit-tag tag-a">TRAINING</span><span className="orbit-tag tag-b">DATA</span><span className="orbit-tag tag-c">ASSESSMENT</span></div>
      <div className="hero-index">01 <span>/ 03</span></div>
    </section>
    <div className="metric-grid">
      <MetricCard label="Atletas ativos" value={String(active).padStart(2, "0")} change="+8,4%" caption="Base de acompanhamento" icon={Users} />
      <MetricCard label="Biblioteca técnica" value={String(exercises.length).padStart(2, "0")} change="CATÁLOGO" caption="Exercícios disponíveis" icon={Dumbbell} tone="sand" />
      <MetricCard label="Adesão média" value="—" change="N/D" caption="Aguardando integração das execuções" icon={Target} tone="blue" />
      <MetricCard label="Volume semanal" value="—" change="N/D" caption="Aguardando séries efetivamente realizadas" icon={Gauge} tone="rose" />
    </div>
    <section className="panel performance-panel">
      <div className="panel-heading"><div><span className="eyebrow">PERFORMANCE OVERVIEW</span><h3>Consistência & carga de trabalho</h3><p>Relação entre adesão ao planejamento e volume semanal registrado.</p></div><button className="select-control">Últimas 6 semanas <ChevronDown size={14} /></button></div>
      <div className="chart-legend"><span><i className="legend-dot lime" /> Adesão (%)</span><span><i className="legend-dot sage" /> Volume (séries)</span><small>Dados ilustrativos</small></div>
      <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={performanceSeries} margin={{ top: 12, right: 10, left: -18, bottom: 0 }}><defs><linearGradient id="adherenceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#c7f36b" stopOpacity={0.28} /><stop offset="95%" stopColor="#c7f36b" stopOpacity={0} /></linearGradient><linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#72927d" stopOpacity={0.22} /><stop offset="95%" stopColor="#72927d" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#e9ece5" vertical={false} /><XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fill: "#899087", fontSize: 11 }} dy={9} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#899087", fontSize: 11 }} /><Tooltip contentStyle={{ border: "1px solid #e7eae2", borderRadius: 12, boxShadow: "0 12px 30px #17251b12", fontSize: 12 }} /><Area type="monotone" dataKey="adherence" stroke="#9ac64c" strokeWidth={2.5} fill="url(#adherenceFill)" /><Area type="monotone" dataKey="volume" stroke="#72927d" strokeWidth={2} fill="url(#volumeFill)" /></AreaChart></ResponsiveContainer></div>
    </section>
    <section className="panel distribution-panel">
      <div className="panel-heading"><div><span className="eyebrow">TRAINING BALANCE</span><h3>Distribuição muscular</h3><p>Participação estimada no volume prescrito.</p></div><button className="icon-button"><MoreHorizontal size={18} /></button></div>
      <div className="distribution-content"><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={muscleDistribution} dataKey="value" nameKey="name" innerRadius={58} outerRadius={79} paddingAngle={3} stroke="none">{muscleDistribution.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip formatter={(value) => [`${value}%`, "Participação"]} contentStyle={{ borderRadius: 10, border: "1px solid #e7eae2", fontSize: 12 }} /></PieChart></ResponsiveContainer><div className="donut-center"><strong>100%</strong><small>volume</small></div></div><div className="distribution-legend">{muscleDistribution.slice(0, 5).map((item) => <div key={item.name}><i style={{ background: item.color }} /><span>{item.name}</span><strong>{item.value}%</strong></div>)}</div></div><div className="insight-note"><Zap size={14} /><span>Distribuição ilustrativa. A interpretação depende dos coeficientes e do contexto individual.</span></div>
    </section>
    <section className="panel athletes-panel">
      <div className="panel-heading"><div><span className="eyebrow">ATHLETE WORKSPACE</span><h3>Atletas em acompanhamento</h3></div><button className="text-action" onClick={() => onNavigate("athletes")}>Ver todos <ArrowRight size={14} /></button></div>
      <div className="athlete-list">{students.slice(0, 4).map((student, index) => <button className="athlete-row" key={student.id} onClick={() => onSelect(student)}><Avatar name={student.nomeCompleto} /><span className="athlete-name"><strong>{student.nomeCompleto}</strong><small>{student.email}</small></span><span className={`state-chip ${student.statusCadastro === "PENDENTE" ? "pending" : "active"}`}>{student.statusCadastro === "PENDENTE" ? "Pendente" : "Ativo"}</span><span className="athlete-last">{index === 0 ? "Hoje" : index === 1 ? "Ontem" : "28 nov."}</span><ChevronRight size={15} className="muted-icon" /></button>)}</div>
    </section>
    <section className="quick-actions"><span className="eyebrow">WORKSPACE TOOLS</span><h3>Continue de onde precisa.</h3><div className="quick-grid"><button onClick={() => onNavigate("training")}><div className="quick-icon lime"><Dumbbell size={18} /></div><span><strong>Training studio</strong><small>Prescrições e ciclos</small></span><ArrowUpRight size={15} /></button><button onClick={() => onNavigate("assessment")}><div className="quick-icon peach"><HeartPulse size={18} /></div><span><strong>Assessment studio</strong><small>Medidas e avaliações</small></span><ArrowUpRight size={15} /></button><button onClick={() => onNavigate("intelligence")}><div className="quick-icon blue"><Sparkles size={18} /></div><span><strong>Fitness intelligence</strong><small>Indicadores e tendências</small></span><ArrowUpRight size={15} /></button></div></section>
  </div>;
}

function Athletes({ students, search, setSearch, selected, onSelect, assessments, periodizations, muscles }: {
  students: Student[]; search: string; setSearch: (value: string) => void; selected: Student | null; onSelect: (student: Student) => void; assessments: Assessment[]; periodizations: Periodization[]; muscles: MuscleGroup[];
}) {
  const [tab, setTab] = useState("overview");
  return <div className="athlete-workspace-layout">
    <section className="panel athlete-directory"><div className="directory-head"><div><span className="eyebrow">DIRECTORY</span><h3>Base de atletas <small>{students.length}</small></h3></div><button className="icon-button"><SlidersHorizontal size={16} /></button></div><div className="search-field"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar atleta..." /></div><div className="directory-list">{students.map((student) => <button key={student.id} className={`directory-person ${selected?.id === student.id ? "selected" : ""}`} onClick={() => onSelect(student)}><Avatar name={student.nomeCompleto} /><span><strong>{student.nomeCompleto}</strong><small>{student.email}</small></span><span className={`tiny-status ${student.statusCadastro === "PENDENTE" ? "pending" : ""}`} /></button>)}{students.length === 0 && <div className="empty-state">Nenhum atleta encontrado.</div>}</div><div className="directory-foot"><Users size={14} /> Acesso compartilhado da equipe GGP</div></section>
    {selected ? <section className="athlete-detail"><div className="athlete-profile-card"><div className="profile-cover" /><div className="profile-main"><Avatar name={selected.nomeCompleto} size="large" /><div className="profile-identity"><span className="eyebrow">ATHLETE PROFILE</span><h2>{selected.nomeCompleto}</h2><p>{selected.email} <span>·</span> {selected.telefone ?? "Telefone não informado"}</p></div><span className={`state-chip ${selected.statusCadastro === "PENDENTE" ? "pending" : "active"}`}>{selected.statusCadastro ?? "Ativo"}</span></div><div className="profile-facts"><div><small>Última avaliação</small><strong>{formatDate(assessments[0]?.criadoEm ?? assessments[0]?.dataAvaliacao)}</strong></div><div><small>Periodizações</small><strong>{periodizations.length || "—"}</strong></div><div><small>Grupo muscular</small><strong>{muscles.length || "—"} cadastrados</strong></div><div><small>Cadastro</small><strong>{formatDate(selected.criadoEm)}</strong></div></div></div>
      <div className="tab-bar">{["overview", "training", "assessments", "history"].map((item) => <button key={item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item === "overview" ? "Visão geral" : item === "training" ? "Treinamento" : item === "assessments" ? "Avaliações" : "Histórico"}</button>)}</div>
      {tab === "overview" && <div className="detail-grid"><div className="panel detail-card"><span className="eyebrow">BODY COMPOSITION</span><h3>Dados antropométricos</h3><div className="body-metrics"><div><strong>{selected.massa ? `${selected.massa} kg` : "—"}</strong><small>Massa corporal</small></div><div><strong>{selected.estatura ? `${selected.estatura} m` : "—"}</strong><small>Estatura</small></div><div><strong>{selected.genero ?? "—"}</strong><small>Gênero</small></div></div><p className="muted-copy">Os valores são exibidos conforme os campos retornados pela API.</p></div><div className="panel detail-card"><span className="eyebrow">CURRENT CONTEXT</span><h3>Resumo operacional</h3><div className="context-row"><span>Origem do convite</span><strong>{selected.convidadoPorPersonalNome ?? "Não informado"}</strong></div><div className="context-row"><span>Ficha técnica</span><strong>{selected.possuiFichaTecnica ? "Disponível" : "Não identificada"}</strong></div><div className="context-row"><span>Periodizações carregadas</span><strong>{periodizations.length}</strong></div></div></div>}
      {tab === "training" && <div className="panel detail-card"><span className="eyebrow">TRAINING HISTORY</span><h3>Periodizações vinculadas</h3>{periodizations.length ? periodizations.map((plan) => <div className="context-row" key={plan.id}><span>{plan.nome ?? "Periodização"}</span><strong>{formatDate(plan.dataInicio)}</strong></div>) : <div className="empty-state">Nenhuma periodização retornada para este atleta. {selected.id.startsWith("demo-") ? "A demonstração utiliza dados ilustrativos." : ""}</div>}</div>}
      {tab === "assessments" && <div className="panel detail-card"><span className="eyebrow">ASSESSMENT HISTORY</span><h3>Registros disponíveis</h3>{assessments.length ? assessments.map((item) => <div className="context-row" key={item.id}><span>{item.observacoes ?? "Avaliação física"}</span><strong>{formatDate(item.criadoEm ?? item.dataAvaliacao)}</strong></div>) : <div className="empty-state">Nenhuma avaliação encontrada.</div>}</div>}
      {tab === "history" && <div className="panel detail-card"><span className="eyebrow">AUDIT TRAIL</span><h3>Histórico de alterações</h3><div className="empty-state">A timeline completa é disponibilizada pelos recursos de auditoria da API. A consulta detalhada ainda não foi habilitada nesta versão desktop.</div></div>}
    </section> : <div className="panel empty-state">Selecione um atleta para abrir o Athlete Workspace.</div>}
  </div>;
}

function Training({ exercises, muscles, students, selectedStudent, setSelectedStudent, session, onCreated }: {
  exercises: Exercise[]; muscles: MuscleGroup[]; students: Student[]; selectedStudent: Student | null; setSelectedStudent: (student: Student) => void;
  session: SessionUser | null; onCreated: () => void;
}) {
  const [query, setQuery] = useState("");
  const [selectedMuscle, setSelectedMuscle] = useState("Todos");
  const [sets, setSets] = useState(3);
  const [repetitions, setRepetitions] = useState(10);
  const [restSeconds, setRestSeconds] = useState(90);
  const [selectedExercises, setSelectedExercises] = useState<Exercise[]>([]);
  const [planName, setPlanName] = useState("Novo treino");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const filtered = exercises.filter((exercise) => exercise.nome?.toLowerCase().includes(query.toLowerCase()) && (selectedMuscle === "Todos" || (exercise.grupoMuscular ?? "").toLowerCase().includes(selectedMuscle.toLowerCase())));
  const createWorkout = async () => {
    if (!session || !selectedStudent || selectedStudent.id.startsWith("demo-")) { setSaveMessage("Conecte a API e selecione um atleta real para persistir o treino."); return; }
    if (planName.trim().length < 2) { setSaveMessage("Informe um nome para o treino."); return; }
    const queueDraft = async (state: "pending" | "unknown") => {
      await desktopApi.queueOperation("training", selectedStudent.id, "create-workout-with-exercises", {
        nome: planName.trim(),
        existingWorkoutId: createdWorkoutId,
        exercicios: selectedExercises.map((exercise, index) => ({
          exercicio: exercise.nome,
          exercicioCatalogoId: /^[0-9a-f-]{36}$/i.test(exercise.id) ? exercise.id : null,
          ordem: index, series: sets, repeticoes: repetitions, intervalo: restSeconds,
        })),
      }, state);
      setSaveMessage(state === "pending"
        ? "Rascunho offline salvo localmente. Ele ainda não foi enviado ao servidor."
        : "Resultado da escrita incerto: rascunho protegido na fila. Confira a API antes de tentar novamente para evitar duplicidade.");
      onCreated();
    };
    setSaving(true); setSaveMessage("");
    let createdWorkoutId: string | null = null;
    try {
      if (!navigator.onLine) {
        await queueDraft("pending");
        return;
      }
      const created = await desktopApi.mutate<{ id: string }>("POST", `/api/treinos/${selectedStudent.id}`, { nome: planName.trim() });
      if (!created?.id) throw new Error("A API criou uma resposta sem identificador de treino; confira a lista antes de repetir a operação.");
      createdWorkoutId = created.id;
      for (const [index, exercise] of selectedExercises.entries()) {
        await desktopApi.mutate("POST", `/api/treinos/${created.id}/exercicios`, {
          exercicio: exercise.nome,
          exercicioCatalogoId: /^[0-9a-f-]{36}$/i.test(exercise.id) ? exercise.id : null,
          ordem: index,
          series: sets,
          repeticoes: repetitions,
          intervalo: restSeconds,
        });
      }
      setSaveMessage(`Treino criado na API com ${selectedExercises.length} exercício(s).`);
      setSelectedExercises([]);
      onCreated();
    } catch (reason) {
      const message = String(reason);
      if (message.includes("Falha de rede") || message.includes("API indisponível") || message.includes("demorou para responder")) {
        try { await queueDraft("unknown"); }
        catch (queueError) { setSaveMessage(`${message}. Também não foi possível proteger o rascunho: ${String(queueError)}`); }
      } else setSaveMessage(createdWorkoutId
        ? `O treino ${createdWorkoutId} já foi criado, mas a composição falhou: ${message}. Confira os exercícios do treino antes de repetir.`
        : message);
    }
    finally { setSaving(false); }
  };
  return <div className="studio-layout"><section className="panel studio-main"><div className="studio-toolbar"><div><span className="eyebrow">PROGRAM DESIGN</span><h3>Editor de treinamento</h3></div><span className="read-only-chip">API GGP · Prescrição</span></div><div className="editor-context"><label>Atleta<select value={selectedStudent?.id ?? ""} onChange={(event) => { const found = students.find((student) => student.id === event.target.value); if (found) setSelectedStudent(found); }}>{students.map((student) => <option key={student.id} value={student.id}>{student.nomeCompleto}</option>)}</select></label><div className="cycle-label"><CalendarDays size={15} /><span>Catálogo de exercícios</span><strong>{exercises.length} itens</strong></div></div><label className="editor-field">Nome do novo treino<input value={planName} onChange={(event) => setPlanName(event.target.value)} placeholder="Ex.: Treino A — Superiores" /></label><div className="editor-prescription-fields"><label>Séries<input type="number" min="1" max="100" value={sets} onChange={(event) => setSets(Number(event.target.value))} /></label><label>Repetições<input type="number" min="1" max="1000" value={repetitions} onChange={(event) => setRepetitions(Number(event.target.value))} /></label><label>Descanso (s)<input type="number" min="0" max="3600" value={restSeconds} onChange={(event) => setRestSeconds(Number(event.target.value))} /></label></div><div className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar exercício no catálogo..." /><Filter size={15} /></div><div className="muscle-filter">{["Todos", ...muscles.slice(0, 6).map((muscle) => muscle.nome)].map((name) => <button key={name} className={selectedMuscle === name ? "active" : ""} onClick={() => setSelectedMuscle(name)}>{name}</button>)}</div><div className="exercise-table"><div className="exercise-table-head"><span>EXERCÍCIO</span><span>GRUPO</span><span>SÉRIES</span><span>REPETIÇÕES</span><span>DESCANSO</span></div>{filtered.slice(0, 12).map((exercise, index) => { const selected = selectedExercises.some((item) => item.id === exercise.id); return <button type="button" className={`exercise-table-row selectable ${selected ? "selected" : ""}`} key={exercise.id} onClick={() => setSelectedExercises((current) => selected ? current.filter((item) => item.id !== exercise.id) : [...current, exercise])}><div className="exercise-title"><span className="exercise-number">{String(index + 1).padStart(2, "0")}</span><span><strong>{exercise.nome}</strong><small>{exercise.equipamento ?? "Equipamento não informado"}</small></span></div><span className="table-muted">{exercise.grupoMuscular ?? "—"}</span><strong className="table-value">{sets}</strong><strong className="table-value">{repetitions}</strong><strong className="table-value">{restSeconds}s</strong></button>; })}</div><div className="editor-save-row"><span>{selectedExercises.length} exercício(s) selecionado(s)</span><button className="button button-primary" onClick={createWorkout} disabled={saving || !session || !selectedStudent || selectedStudent.id.startsWith("demo-")}>{saving ? "Salvando..." : "Criar treino e exercícios"}</button></div>{saveMessage && <div className="notice-banner compact">{saveMessage}</div>}<p className="muted-copy">O treino e os exercícios são enviados em chamadas separadas à API. Se uma etapa falhar, confira o treino criado antes de repetir para evitar duplicações.</p></section></div>;
  return <div className="studio-layout"><section className="panel studio-main"><div className="studio-toolbar"><div><span className="eyebrow">PROGRAM DESIGN</span><h3>Editor de treinamento</h3></div><span className="read-only-chip"><LockKeyhole size={12} /> Prévia de catálogo</span></div><div className="editor-context"><label>Atleta<select value={selectedStudent?.id ?? ""} onChange={(event) => { const found = students.find((student) => student.id === event.target.value); if (found) setSelectedStudent(found); }}>{students.map((student) => <option key={student.id} value={student.id}>{student.nomeCompleto}</option>)}</select></label><div className="cycle-label"><CalendarDays size={15} /><span>Ciclo de demonstração</span><strong>Semana 04 / 08</strong></div></div><div className="week-strip">{["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"].map((day, index) => <div key={day} className={index === 0 ? "selected" : ""}><small>{day}</small><strong>{String(1 + index).padStart(2, "0")}</strong><i className={index === 0 || index === 2 || index === 4 ? "has-workout" : ""} /></div>)}</div><div className="exercise-toolbar"><div><h3>Treino A <span>·</span> Membros superiores</h3><p>Estrutura ilustrativa para apresentação do editor.</p></div><span className="exercise-count">{filtered.length} exercícios no catálogo</span></div><div className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar exercício no catálogo..." /><Filter size={15} /></div><div className="muscle-filter">{["Todos", ...muscles.slice(0, 6).map((muscle) => muscle.nome)].map((name) => <button key={name} className={selectedMuscle === name ? "active" : ""} onClick={() => setSelectedMuscle(name)}>{name}</button>)}</div><div className="exercise-table"><div className="exercise-table-head"><span>EXERCÍCIO</span><span>GRUPO</span><span>SÉRIES</span><span>REPETIÇÕES</span><span>DESCANSO</span></div>{filtered.slice(0, 8).map((exercise, index) => <div className="exercise-table-row" key={exercise.id}><div className="exercise-title"><span className="exercise-number">{String(index + 1).padStart(2, "0")}</span><span><strong>{exercise.nome}</strong><small>{exercise.equipamento ?? "Equipamento não informado"}</small></span></div><span className="table-muted">{exercise.grupoMuscular ?? "—"}</span><strong className="table-value">{sets}</strong><strong className="table-value">8–12</strong><strong className="table-value">90s</strong></div>)}{filtered.length === 0 && <div className="empty-state">Nenhum exercício corresponde ao filtro.</div>}</div><div className="editor-foot"><span><ShieldCheck size={14} /> Nenhuma alteração foi enviada ao servidor.</span><button className="button button-secondary" onClick={() => setSets((value) => value === 5 ? 2 : value + 1)}><SlidersHorizontal size={14} /> Simular séries: {sets}</button></div></section><aside className="studio-aside"><div className="panel aside-card"><span className="eyebrow">SESSION SNAPSHOT</span><h3>Resumo do ciclo</h3><div className="snapshot-number"><strong>18</strong><span> séries planejadas</span></div><div className="snapshot-bar"><i style={{ width: "72%" }} /></div><div className="context-row"><span>Frequência semanal</span><strong>4 dias</strong></div><div className="context-row"><span>Grupos trabalhados</span><strong>6</strong></div><div className="context-row"><span>RIR predominante</span><strong>2–3</strong></div></div><div className="panel aside-card"><span className="eyebrow">VOLUME ESTIMADO</span><h3>Distribuição por músculo</h3>{muscles.slice(0, 5).map((muscle, index) => <div className="volume-line" key={muscle.id}><span>{muscle.nome}</span><div><i style={{ width: `${[82, 68, 54, 42, 28][index]}%` }} /></div><strong>{[16, 13, 10, 8, 5][index]}</strong></div>)}<small className="muted-copy">Coeficientes demonstrativos, não equivalem a estímulo fisiológico validado.</small></div></aside></div>;
}

function PeriodizationCreator({ selectedStudent, session, onCreated }: {
  selectedStudent: Student | null; session: SessionUser | null; onCreated: () => void;
}) {
  const [name, setName] = useState("Nova periodização");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const create = async () => {
    if (!session || !selectedStudent || selectedStudent.id.startsWith("demo-")) { setMessage("Conecte a API e selecione um atleta real."); return; }
    setSaving(true); setMessage("");
    try {
      const payload = { nome: name.trim(), dataInicio: `${startDate}T00:00:00.000Z` };
      if (!navigator.onLine) {
        await desktopApi.queueOperation("periodization", selectedStudent.id, "create-periodization", payload, "pending");
        setMessage("Rascunho de periodização salvo localmente; ainda não foi enviado."); onCreated(); return;
      }
      await desktopApi.mutate("POST", `/api/alunos/${selectedStudent.id}/periodizacoes`, payload);
      setMessage("Periodização criada na API."); onCreated();
    } catch (reason) {
      const error = String(reason);
      if (error.includes("Falha de rede") || error.includes("API indisponível") || error.includes("demorou para responder")) {
        try { await desktopApi.queueOperation("periodization", selectedStudent.id, "create-periodization", { nome: name.trim(), dataInicio: `${startDate}T00:00:00.000Z` }, "unknown"); setMessage("Resultado incerto. Rascunho protegido; confira a API antes de repetir."); onCreated(); }
        catch (queueError) { setMessage(`${error}. Não foi possível guardar o rascunho: ${String(queueError)}`); }
      } else setMessage(error);
    }
    finally { setSaving(false); }
  };
  return <section className="panel periodization-create"><div><span className="eyebrow">CYCLE DESIGN</span><h3>Nova periodização</h3><p>Vinculada ao atleta selecionado no Training Studio.</p></div><div><input aria-label="Nome da periodização" value={name} onChange={(event) => setName(event.target.value)} /><input aria-label="Início da periodização" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /><button className="button button-secondary" onClick={create} disabled={saving || !session}>{saving ? "Salvando..." : "Criar ciclo"}</button></div>{message && <div className="notice-banner compact">{message}</div>}</section>;
}

function WorkoutList({ workouts }: { workouts: Workout[] }) {
  return <section className="panel workout-list-panel"><div className="panel-heading"><div><span className="eyebrow">TRAINING LIBRARY</span><h3>Treinos existentes</h3><p>Registros retornados pela API para o escopo autorizado.</p></div><span className="read-only-chip">{workouts.length} itens</span></div><div className="workout-list">{workouts.slice(0, 12).map((workout) => <div key={workout.id}><Dumbbell size={16} /><span><strong>{workout.nome}</strong><small>{workout.alunoId}</small></span><small>{formatDate(workout.criadoEm)}</small></div>)}{workouts.length === 0 && <div className="empty-state">Nenhum treino retornado pela API.</div>}</div></section>;
}

function Assessment({ assessments, selectedStudent, students, session, onCreated, onSelectStudent }: {
  assessments: Assessment[]; selectedStudent: Student | null; students: Student[]; session: SessionUser | null; onCreated: () => void; onSelectStudent: (student: Student) => void;
}) {
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [fat, setFat] = useState("");
  const [objective, setObjective] = useState("");
  const [assessmentMessage, setAssessmentMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const createAssessment = async () => {
    if (!session || !selectedStudent || selectedStudent.id.startsWith("demo-")) { setAssessmentMessage("Conecte a API e selecione um atleta real."); return; }
    if (!weight && !height && !fat && !objective.trim()) { setAssessmentMessage("Preencha ao menos um dado da avaliação."); return; }
    const payload = {
      peso: weight ? Number(weight) : null,
      altura: height ? Number(height) : null,
      percentualGordura: fat ? Number(fat) : null,
      realizadaEm: new Date().toISOString(),
      objetivo: objective.trim() || null,
    };
    setSaving(true); setAssessmentMessage("");
    try {
      if (!navigator.onLine) {
        await desktopApi.queueOperation("assessment", selectedStudent.id, "create-assessment", payload, "pending");
        setAssessmentMessage("Rascunho de avaliação protegido localmente. Ainda não foi enviado ao servidor.");
        onCreated();
        return;
      }
      await desktopApi.mutate("POST", `/api/alunos/${selectedStudent.id}/avaliacoes`, payload);
      setAssessmentMessage("Avaliação registrada na API.");
      setWeight(""); setHeight(""); setFat(""); setObjective("");
      onCreated();
    } catch (reason) {
      const message = String(reason);
      if (message.includes("Falha de rede") || message.includes("API indisponível") || message.includes("demorou para responder")) {
        try {
          await desktopApi.queueOperation("assessment", selectedStudent.id, "create-assessment", payload, "unknown");
          setAssessmentMessage("Resultado da escrita incerto: rascunho protegido. Confira a API antes de reenviar.");
          onCreated();
        } catch (queueError) { setAssessmentMessage(`${message}. Não foi possível guardar o rascunho: ${String(queueError)}`); }
      } else setAssessmentMessage(message);
    }
    finally { setSaving(false); }
  };
  return <div className="assessment-layout"><section className="panel assessment-main"><div className="panel-heading"><div><span className="eyebrow">BODY ASSESSMENT</span><h3>Histórico de avaliações</h3><p>{selectedStudent?.nomeCompleto ?? "Selecione um atleta"}</p></div><select className="select-control" value={selectedStudent?.id ?? ""} onChange={(event) => { const found = students.find((student) => student.id === event.target.value); if (found) onSelectStudent(found); }}>{students.map((student) => <option key={student.id} value={student.id}>{student.nomeCompleto}</option>)}</select></div><div className="assessment-form"><label>Peso (kg)<input type="number" min="0.1" max="500" step="0.1" value={weight} onChange={(event) => setWeight(event.target.value)} /></label><label>Altura (m)<input type="number" min="0.3" max="2.5" step="0.01" value={height} onChange={(event) => setHeight(event.target.value)} /></label><label>Gordura (%)<input type="number" min="0" max="100" step="0.1" value={fat} onChange={(event) => setFat(event.target.value)} /></label><label>Objetivo<input value={objective} onChange={(event) => setObjective(event.target.value)} maxLength={500} /></label><button className="button button-primary" onClick={createAssessment} disabled={saving || !session || !selectedStudent || selectedStudent.id.startsWith("demo-")}>{saving ? "Salvando..." : "Registrar avaliação"}</button></div>{assessmentMessage && <div className="notice-banner compact">{assessmentMessage}</div>}<div className="assessment-summary"><div><span>Registros carregados</span><strong>{assessments.length}</strong></div><div><span>Última atualização</span><strong>{formatDate(assessments[0]?.criadoEm ?? assessments[0]?.dataAvaliacao)}</strong></div><div><span>Atleta</span><strong>{selectedStudent?.nomeCompleto ?? "—"}</strong></div></div><div className="assessment-timeline">{assessments.map((item, index) => <div className="timeline-item" key={item.id}><div className="timeline-marker"><i /></div><div className="timeline-content"><div><strong>{index === 0 ? "Avaliação mais recente" : "Registro anterior"}</strong><small>{formatDate(item.criadoEm ?? item.dataAvaliacao)}</small></div><div className="assessment-values"><div><strong>{item.massa ? `${item.massa} kg` : "—"}</strong><small>Massa corporal</small></div><div><strong>{item.percentualGordura ? `${item.percentualGordura}%` : "—"}</strong><small>Gordura corporal</small></div></div><p>{item.observacoes ?? "Sem observações registradas."}</p></div></div>)}{assessments.length === 0 && <div className="empty-state">Sem avaliações para o contexto atual.</div>}</div></section></div>;
  return <div className="assessment-layout"><section className="panel assessment-main"><div className="panel-heading"><div><span className="eyebrow">BODY ASSESSMENT</span><h3>Histórico de avaliações</h3><p>Comparação longitudinal dos registros do atleta selecionado.</p></div><select className="select-control" value={selectedStudent?.id ?? ""} onChange={(event) => { const found = students.find((student) => student.id === event.target.value); if (found) onSelectStudent(found); }}>{students.map((student) => <option key={student.id} value={student.id}>{student.nomeCompleto}</option>)}</select></div><div className="assessment-summary"><div><span>Registros carregados</span><strong>{assessments.length}</strong></div><div><span>Última atualização</span><strong>{formatDate(assessments[0]?.criadoEm)}</strong></div><div><span>Atleta</span><strong>{selectedStudent?.nomeCompleto ?? "—"}</strong></div></div><div className="assessment-timeline">{assessments.map((item, index) => <div className="timeline-item" key={item.id}><div className="timeline-marker"><i /></div><div className="timeline-content"><div><strong>{index === 0 ? "Avaliação mais recente" : "Registro anterior"}</strong><small>{formatDate(item.criadoEm ?? item.dataAvaliacao)}</small></div><div className="assessment-values"><div><strong>{item.massa ? `${item.massa} kg` : "—"}</strong><small>Massa corporal</small></div><div><strong>{item.percentualGordura ? `${item.percentualGordura}%` : "—"}</strong><small>Gordura corporal</small></div></div><p>{item.observacoes ?? "Sem observações registradas."}</p></div></div>)}{assessments.length === 0 && <div className="empty-state">Sem avaliações para o contexto atual.</div>}</div></section><aside className="assessment-aside"><div className="panel anatomy-card"><span className="eyebrow">ANATOMY VIEW</span><h3>Mapa muscular</h3><div className="anatomy-illustration"><svg viewBox="0 0 220 330" role="img" aria-label="Ilustração esquemática de anatomia muscular"><path d="M92 22 C80 24 77 40 82 53 L73 69 C57 70 47 84 42 105 L25 166 L39 171 L59 122 L62 185 L55 259 L76 259 L91 189 L105 260 L127 260 L119 185 L126 122 L146 171 L160 166 L143 105 C138 84 126 70 111 69 L102 53 C107 40 104 24 92 22Z" fill="#e6e9df" stroke="#aab5a5" strokeWidth="2"/><path d="M78 73 Q94 62 110 73 L105 112 L84 112Z" fill="#c7f36b" opacity=".9"/><path d="M69 82 L49 117 L59 139 L78 110Z M117 82 L137 117 L127 139 L108 110Z" fill="#8eaa96"/><path d="M65 145 L89 145 L86 190 L66 190Z M96 145 L121 145 L120 190 L100 190Z" fill="#d4b887"/><path d="M70 195 L87 195 L81 251 L63 251Z M101 195 L119 195 L126 251 L108 251Z" fill="#b6c6d8"/></svg><div className="anatomy-caption">Vista esquemática · anterior</div></div><div className="muscle-selector">{["Peitoral", "Costas", "Ombros", "Quadríceps", "Posterior"].map((name) => <button key={name} className={name === "Peitoral" ? "selected" : ""}>{name}</button>)}</div><p className="muted-copy">Modelo vetorial de apresentação. A malha anatômica 3D detalhada será integrada em etapa própria.</p></div><div className="panel aside-card"><span className="eyebrow">ASSESSMENT NOTES</span><h3>Qualidade do registro</h3><div className="quality-line"><CheckCircle2 size={15} /><span>Histórico vinculado ao atleta</span></div><div className="quality-line"><Clock3 size={15} /><span>Data e autoria dependem do DTO da API</span></div><div className="quality-line"><ShieldCheck size={15} /><span>Comparações sem inferência clínica</span></div></div></aside></div>;
}

function Intelligence({ students, exercises, demoMode }: { students: Student[]; exercises: Exercise[]; demoMode: boolean }) {
  const [coverage, setCoverage] = useState(() => calculateRosterCoverage(students));
  useEffect(() => {
    let active = true;
    desktopApi.analyzeRoster(students).then((result) => { if (active) setCoverage(result); })
      .catch(() => { if (active) setCoverage(calculateRosterCoverage(students)); });
    return () => { active = false; };
  }, [students]);
  return <div className="intelligence-grid"><section className="panel intelligence-hero"><div><span className="eyebrow">LOCAL ANALYTICS ENGINE</span><h2>Qualidade dos dados<br /><em>antes da predição.</em></h2><p>{demoMode ? "Dataset demonstrativo. Conecte a API para analisar a base real." : "Indicadores determinísticos calculados localmente sobre os dados disponíveis no cache/API."}</p></div><div className="intelligence-orb"><div><Activity size={42} /><span>GGP</span></div></div></section><div className="metric-grid intelligence-metrics"><MetricCard label="Atletas na base" value={String(coverage.total)} change="LOCAL" caption="Registros acessíveis no cache" icon={Users} /><MetricCard label="Cadastros ativos" value={String(coverage.active)} change="STATUS" caption={`${coverage.pending} cadastro(s) pendente(s)`} icon={CheckCircle2} tone="sand" /><MetricCard label="Cadastro completo" value={`${coverage.completenessPercent}%`} change="COBERTURA" caption={`${coverage.withBoth} de ${coverage.total} perfis com nome e e-mail`} icon={Gauge} tone="blue" /><MetricCard label="Catálogo técnico" value={String(exercises.length)} change="ITENS" caption="Exercícios carregados" icon={Dumbbell} tone="rose" /></div><section className="panel intelligence-chart"><div className="panel-heading"><div><span className="eyebrow">DATA QUALITY</span><h3>Integridade do cadastro básico</h3><p>Presença dos campos nome e e-mail no DTO de alunos.</p></div><span className="read-only-chip">Cálculo local</span></div><div className="coverage-list"><div><span>Nome completo</span><strong>{coverage.withName}/{coverage.total}</strong><i><b style={{ width: `${coverage.total ? coverage.withName / coverage.total * 100 : 0}%` }} /></i></div><div><span>E-mail</span><strong>{coverage.withEmail}/{coverage.total}</strong><i><b style={{ width: `${coverage.total ? coverage.withEmail / coverage.total * 100 : 0}%` }} /></i></div><div><span>Ambos os campos</span><strong>{coverage.withBoth}/{coverage.total}</strong><i><b style={{ width: `${coverage.completenessPercent}%` }} /></i></div></div></section><section className="panel intelligence-note"><div className="quick-icon lime"><ShieldCheck size={18} /></div><div><strong>Sem inferência clínica ou predição ativa.</strong><p>O Studio começa por qualidade e indicadores observáveis. Modelos próprios só serão habilitados depois de validar histórico, completude, consistência e volume dos dados longitudinais.</p></div></section></div>;
  return <div className="intelligence-grid"><section className="panel intelligence-hero"><div><span className="eyebrow">LOCAL ANALYTICS ENGINE</span><h2>Qualidade dos dados<br /><em>antes da predição.</em></h2><p>{demoMode ? "Dataset demonstrativo. Conecte a API para analisar a base real." : "Indicadores determinísticos calculados localmente sobre os dados disponíveis no cache/API."}</p></div><div className="intelligence-orb"><div><Activity size={42} /><span>GGP</span></div></div></section><div className="metric-grid intelligence-metrics"><MetricCard label="Atletas na base" value={String(coverage.total)} change="LOCAL" caption="Registros acessíveis no cache" icon={Users} /><MetricCard label="Cadastros ativos" value={String(coverage.active)} change="STATUS" caption={`${coverage.pending} cadastro(s) pendente(s)`} icon={CheckCircle2} tone="sand" /><MetricCard label="Com massa e estatura" value={`${coverage.completenessPercent}%`} change="COBERTURA" caption={`${coverage.withBoth} de ${coverage.total} perfis com ambos os campos`} icon={Gauge} tone="blue" /><MetricCard label="Catálogo técnico" value={String(exercises.length)} change="ITENS" caption="Exercícios carregados" icon={Dumbbell} tone="rose" /></div><section className="panel intelligence-chart"><div className="panel-heading"><div><span className="eyebrow">DATA QUALITY</span><h3>Cobertura antropométrica</h3><p>Presença de campos básicos nos perfis carregados.</p></div><span className="read-only-chip">Cálculo local</span></div><div className="coverage-list"><div><span>Massa corporal</span><strong>{coverage.withMass}/{coverage.total}</strong><i><b style={{ width: `${coverage.total ? coverage.withMass / coverage.total * 100 : 0}%` }} /></i></div><div><span>Estatura</span><strong>{coverage.withHeight}/{coverage.total}</strong><i><b style={{ width: `${coverage.total ? coverage.withHeight / coverage.total * 100 : 0}%` }} /></i></div><div><span>Ambos os campos</span><strong>{coverage.withBoth}/{coverage.total}</strong><i><b style={{ width: `${coverage.completenessPercent}%` }} /></i></div></div></section><section className="panel intelligence-note"><div className="quick-icon lime"><ShieldCheck size={18} /></div><div><strong>Sem inferência clínica ou predição ativa.</strong><p>O Studio começa por qualidade e indicadores observáveis. Modelos próprios só serão habilitados depois de validar histórico, completude, consistência e volume dos dados longitudinais.</p></div></section></div>;
  return <div className="intelligence-grid"><section className="panel intelligence-hero"><div><span className="eyebrow">LOCAL ANALYTICS ENGINE</span><h2>Dados que ganham<br /><em>significado ao longo do tempo.</em></h2><p>O Studio separa medidas observadas, indicadores calculados e hipóteses preditivas. Nesta versão, os gráficos de demonstração não representam dados reais de alunos.</p></div><div className="intelligence-orb"><div><Activity size={42} /><span>GGP</span></div></div></section><div className="metric-grid intelligence-metrics"><MetricCard label="Base disponível" value={String(students.length).padStart(2, "0")} change="LOCAL" caption="Atletas carregados" icon={Users} /><MetricCard label="Exercícios" value={String(exercises.length).padStart(2, "0")} change="CATÁLOGO" caption="Repertório indexado" icon={Dumbbell} tone="sand" /><MetricCard label="Motor analítico" value="READY" change="LOCAL" caption="Cálculos determinísticos" icon={Zap} tone="blue" /><MetricCard label="Modelos ML" value="0" change="PLANEJADO" caption="Sem inferência preditiva ativa" icon={Sparkles} tone="rose" /></div><section className="panel intelligence-chart"><div className="panel-heading"><div><span className="eyebrow">FEATURE PIPELINE</span><h3>Camadas de inteligência</h3><p>Como o dado bruto se transforma em contexto de decisão.</p></div><span className="read-only-chip">Arquitetura local</span></div><div className="pipeline">{[{n:"01",title:"Dados de origem",desc:"Prescrição · Execução · Avaliações",state:"Conectável"},{n:"02",title:"Normalização",desc:"Unidades · Períodos · Integridade",state:"Fundação"},{n:"03",title:"Indicadores",desc:"Adesão · Volume · Progressão",state:"Determinístico"},{n:"04",title:"Modelos próprios",desc:"Séries temporais · Clusterização",state:"Roadmap"}].map((step) => <div className="pipeline-step" key={step.n}><span>{step.n}</span><div><strong>{step.title}</strong><small>{step.desc}</small></div><em>{step.state}</em></div>)}</div></section><section className="panel intelligence-note"><div className="quick-icon lime"><ShieldCheck size={18} /></div><div><strong>Interpretação profissional permanece no centro.</strong><p>Uma correlação ou tendência estatística não constitui diagnóstico, causalidade nem recomendação automática de prescrição.</p></div></section></div>;
}

function LibraryView({ exercises, muscles }: { exercises: Exercise[]; muscles: MuscleGroup[] }) {
  const [query, setQuery] = useState("");
  const filtered = exercises.filter((item) => item.nome?.toLowerCase().includes(query.toLowerCase()) || item.grupoMuscular?.toLowerCase().includes(query.toLowerCase()));
  return <div className="library-layout"><section className="panel library-main"><div className="panel-heading"><div><span className="eyebrow">MOVEMENT DATABASE</span><h3>Catálogo técnico <small>{exercises.length} itens</small></h3><p>Origem: catálogo da API ou conjunto ilustrativo local.</p></div><span className="read-only-chip"><Cloud size={12} /> {exercises === demoExercises ? "DEMO" : "API"}</span></div><div className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Pesquisar exercício ou grupo muscular..." /></div><div className="library-cards">{filtered.map((exercise, index) => <article className="exercise-card" key={exercise.id}><div className={`exercise-art art-${index % 4}`}><Dumbbell size={24} strokeWidth={1.4} /><span>{String(index + 1).padStart(2, "0")}</span></div><div className="exercise-card-copy"><strong>{exercise.nome}</strong><small>{exercise.grupoMuscular ?? "Grupo não informado"}</small><div><span>{exercise.equipamento ?? "Equipamento —"}</span><span>{exercise.nivel ?? "Nível —"}</span></div></div><button className="icon-button"><MoreHorizontal size={16} /></button></article>)}</div>{filtered.length === 0 && <div className="empty-state">Nenhum exercício encontrado.</div>}</section><aside className="panel library-aside"><span className="eyebrow">MUSCLE TAXONOMY</span><h3>Grupos musculares</h3><div className="muscle-cloud">{muscles.map((muscle) => <span key={muscle.id}>{muscle.nome}</span>)}</div><div className="library-callout"><BookOpen size={17} /><div><strong>Metadados e atribuição</strong><p>As fontes, licenças e sinônimos do catálogo devem ser preservados ao importar ou distribuir recursos.</p></div></div></aside></div>;
}

function Settings({ bootstrap, apiBaseUrl, setApiBaseUrl, session, localStatus, onConnect, onRefresh }: {
  bootstrap: Bootstrap | null; apiBaseUrl: string; setApiBaseUrl: (value: string) => void; session: SessionUser | null; localStatus: LocalStatus | null; onConnect: () => void; onRefresh: () => void;
}) {
  return <div className="settings-grid"><section className="panel settings-main"><span className="eyebrow">CONNECTION</span><h3>Integração com o ecossistema GGP</h3><p className="muted-copy">A API ASP.NET Core é a fonte oficial. O Studio mantém cache assigned-cache cifrado e rascunhos locais por conta.</p><label className="settings-label">URL base da API<input value={apiBaseUrl} onChange={(event) => setApiBaseUrl(event.target.value)} /></label><div className="settings-actions"><button className="button button-primary" onClick={onConnect}><Cloud size={15} /> Autenticar</button><button className="button button-secondary" onClick={onRefresh}><RefreshCw size={15} /> Atualizar dados</button></div><div className="settings-divider" /><div className="settings-row"><div><strong>Identidade atual</strong><small>{session?.email ?? "Nenhuma sessão autenticada"}</small></div><span className="state-chip active">{session?.tipo ?? "DEMO"}</span></div><div className="settings-row"><div><strong>Versão dos termos</strong><small>Contrato de autenticação da API</small></div><strong>{bootstrap?.termsVersion ?? "—"}</strong></div></section><section className="panel settings-main"><span className="eyebrow">LOCAL SERVICES</span><h3>Persistência e serviços locais</h3><div className="local-stat"><div className="local-stat-icon"><Library size={17} /></div><div><strong>{localStatus?.cachedResources ?? 0} recursos em cache</strong><small>JSON cifrado · TTL 30 dias · limite 200</small></div></div><div className="local-stat"><div className="local-stat-icon"><RefreshCw size={17} /></div><div><strong>{localStatus?.pendingOperations ?? 0} operações locais</strong><small>Outbox cifrada · até 100 por conta · sem replay automático</small></div></div><div className="local-stat"><div className="local-stat-icon"><Clock3 size={17} /></div><div><strong>{formatDate(localStatus?.lastSyncAt)}</strong><small>Última atualização do cache</small></div></div><div className="database-path"><small>ARQUIVO SQLITE</small><code>{localStatus?.databasePath ?? bootstrap?.databasePath ?? "Inicializando..."}</code></div></section><section className="panel settings-main security-panel"><span className="eyebrow">SECURITY MODEL</span><h3>Controles ativos</h3><div className="quality-line"><CheckCircle2 size={15} /><span>Tokens e chave AES no cofre do Windows</span></div><div className="quality-line"><CheckCircle2 size={15} /><span>Cache e rascunhos cifrados com AES-256-GCM</span></div><div className="quality-line"><CheckCircle2 size={15} /><span>Senha não é persistida</span></div><div className="quality-line"><CheckCircle2 size={15} /><span>API valida permissões e regras oficiais</span></div><div className="quality-line warning"><CloudOff size={15} /><span>Revogação remota não é conhecida enquanto offline</span></div></section></div>;
  return <div className="settings-grid"><section className="panel settings-main"><span className="eyebrow">CONNECTION</span><h3>Integração com o ecossistema GGP</h3><p className="muted-copy">O Studio utiliza a API ASP.NET Core existente como fonte oficial. O banco local guarda apenas cache de leitura e metadados operacionais nesta versão.</p><label className="settings-label">URL base da API<input value={apiBaseUrl} onChange={(event) => setApiBaseUrl(event.target.value)} /></label><div className="settings-actions"><button className="button button-primary" onClick={onConnect}><Cloud size={15} /> Autenticar</button><button className="button button-secondary" onClick={onRefresh}><RefreshCw size={15} /> Atualizar dados</button></div><div className="settings-divider" /><div className="settings-row"><div><strong>Identidade atual</strong><small>{session?.email ?? "Nenhuma sessão autenticada"}</small></div><span className="state-chip active">{session?.tipo ?? "DEMO"}</span></div><div className="settings-row"><div><strong>Versão dos termos</strong><small>Contrato de autenticação da API</small></div><strong>{bootstrap?.termsVersion ?? "—"}</strong></div></section><section className="panel settings-main"><span className="eyebrow">LOCAL SERVICES</span><h3>Persistência e serviços locais</h3><div className="local-stat"><div className="local-stat-icon"><Library size={17} /></div><div><strong>{localStatus?.cachedResources ?? 0} recursos em cache</strong><small>Snapshots JSON da API</small></div></div><div className="local-stat"><div className="local-stat-icon"><RefreshCw size={17} /></div><div><strong>{localStatus?.pendingOperations ?? 0} operações pendentes</strong><small>Outbox preparada; gravação remota offline ainda não habilitada</small></div></div><div className="local-stat"><div className="local-stat-icon"><Clock3 size={17} /></div><div><strong>{formatDate(localStatus?.lastSyncAt)}</strong><small>Última atualização de cache</small></div></div><div className="database-path"><small>ARQUIVO SQLITE</small><code>{localStatus?.databasePath ?? bootstrap?.databasePath ?? "Inicializando..."}</code></div></section><section className="panel settings-main security-panel"><span className="eyebrow">SECURITY MODEL</span><h3>Controles ativos</h3><div className="quality-line"><CheckCircle2 size={15} /><span>Tokens armazenados no cofre nativo do Windows</span></div><div className="quality-line"><CheckCircle2 size={15} /><span>Senha não é persistida pelo aplicativo</span></div><div className="quality-line"><CheckCircle2 size={15} /><span>HTTP permitido apenas em localhost</span></div><div className="quality-line"><CheckCircle2 size={15} /><span>API valida permissões e regras oficiais</span></div><div className="quality-line warning"><CloudOff size={15} /><span>Cache offline não substitui revogação de acesso no servidor</span></div></section></div>;
}

function OutboxPanel({ operations, onDiscard }: { operations: LocalOperation[]; onDiscard: (id: string) => void }) {
  return <section className="panel outbox-panel"><div className="panel-heading"><div><span className="eyebrow">OFFLINE OUTBOX</span><h3>Rascunhos e operações pendentes</h3><p>Operações locais protegidas por conta. Não há reenvio automático nesta versão.</p></div><span className="read-only-chip">{operations.length} itens</span></div>{operations.map((operation) => <div className="outbox-row" key={operation.id}><div><strong>{operation.operation}</strong><small>{operation.aggregateType} · {operation.aggregateId}</small><small>{formatDate(operation.createdAt)}</small></div><span className={`state-chip ${operation.state === "pending" ? "pending" : "active"}`}>{operation.state === "pending" ? "Pendente" : "Resultado incerto"}</span><button className="button button-secondary" onClick={() => onDiscard(operation.id)}>Descartar</button></div>)}{operations.length === 0 && <div className="empty-state">Nenhuma operação local pendente.</div>}</section>;
}

export default App;
