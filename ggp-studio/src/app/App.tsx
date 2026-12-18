import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity, Bell,
  CheckCircle2, ChevronDown, ChevronRight, CircleHelp,
  Cloud, Dumbbell, FileChartColumnIncreasing,
  HeartPulse, LayoutDashboard, Library, LockKeyhole, LogOut,
  RefreshCw, Search, Settings2, ShieldCheck, SlidersHorizontal, Sparkles,
  Users, X, Smartphone, PanelsTopLeft,
} from "lucide-react";
import { desktopApi, type AppLogEntry, type ApiResource, type Bootstrap, type LocalOperation, type LocalStatus, type SyncChangePage, type SyncCursor } from "../shared/api/desktopApi";
import { AthleteHistory, PerformanceWorkbench, PeriodizationWorkbench } from "../features/athletes/AdvancedModules";
import { AssessmentSpecialists } from "../features/assessment/AssessmentSpecialists";
import { PeriodizationCreator, Training, WorkoutList } from "../features/training/TrainingStudio";
const AnatomyStudio = lazy(() => import("../features/anatomy/AnatomyStudio"));
import type { Assessment, Exercise, MuscleGroup, Periodization, SessionUser, Student, ViewId, Workout } from "../shared/domain/types";
import { formatDate } from "../shared/utils/formatDate";
import { Intelligence } from "../features/intelligence/Intelligence";
import { LibraryView } from "../features/library/LibraryView";
import { Settings } from "../features/settings/Settings";
import { OutboxPanel } from "../features/sync/OutboxPanel";
import { Avatar } from "../shared/components/Avatar";
import { StudentPreview } from "../features/student-preview/StudentPreview";
const WebConsole = lazy(() => import("../features/web-console/WebConsole"));
const Overview = lazy(() => import("../features/dashboard/Overview").then((module) => ({ default: module.Overview })));
import "./App.css";

const navItems: { id: ViewId; label: string; group: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Visão geral", group: "Workspace", icon: LayoutDashboard },
  { id: "athletes", label: "Atletas", group: "Workspace", icon: Users },
  { id: "student-preview", label: "Visão do aluno", group: "Workspace", icon: Smartphone },
  { id: "training", label: "Training studio", group: "Operação", icon: Dumbbell },
  { id: "assessment", label: "Assessment studio", group: "Operação", icon: HeartPulse },
  { id: "web-console", label: "Gestão completa", group: "Operação", icon: PanelsTopLeft },
  { id: "intelligence", label: "Fitness intelligence", group: "Inteligência", icon: FileChartColumnIncreasing },
  { id: "library", label: "Biblioteca", group: "Inteligência", icon: Library },
  { id: "anatomy", label: "Anatomia 3D", group: "Inteligência", icon: Activity },
];

const viewMeta: Record<ViewId, { eyebrow: string; title: string; description: string }> = {
  overview: { eyebrow: "PERFORMANCE WORKSPACE", title: "Visão geral", description: "Uma leitura integrada da operação, do treinamento e da evolução dos atletas." },
  athletes: { eyebrow: "ATHLETE WORKSPACE", title: "Atletas", description: "Contexto individual, histórico e acompanhamento em um só lugar." },
  "student-preview": { eyebrow: "MOBILE EXPERIENCE", title: "Visão do aluno", description: "Visualize a experiência do aplicativo usando a ficha e os dados do aluno selecionado." },
  "web-console": { eyebrow: "COMPLETE MANAGEMENT", title: "Gestão completa", description: "Todas as áreas do sistema web integradas ao ambiente desktop." },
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


function App() {
  const [bootstrap, setBootstrap] = useState<Bootstrap | null>(null);
  const [view, setView] = useState<ViewId>("overview");
  const [session, setSession] = useState<SessionUser | null>(null);
  const [apiBaseUrl, setApiBaseUrl] = useState("https://localhost:7285");
  const [students, setStudents] = useState<Student[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [muscles, setMuscles] = useState<MuscleGroup[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [periodizations, setPeriodizations] = useState<Periodization[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [resourceSource, setResourceSource] = useState<"demo" | "server" | "local-cache" | "empty">("empty");
  const [localStatus, setLocalStatus] = useState<LocalStatus | null>(null);
  const [localOperations, setLocalOperations] = useState<LocalOperation[]>([]);
  const [appLogs, setAppLogs] = useState<AppLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showConnect, setShowConnect] = useState(true);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [apiHealthy, setApiHealthy] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    const saved = localStorage.getItem("ggp-studio-theme");
    return saved === "dark" || saved === "system" ? saved : "light";
  });

  useEffect(() => {
    const applyTheme = () => {
      const resolved = theme === "system"
        ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
        : theme;
      document.documentElement.dataset.theme = resolved;
      localStorage.setItem("ggp-studio-theme", theme);
    };
    applyTheme();
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    desktopApi.bootstrap().then(async (result) => {
      if (!active) return;
      setBootstrap(result);
      setApiBaseUrl(result.apiBaseUrl);
      const status = await desktopApi.localStatus().catch(() => null);
      if (active && status) setLocalStatus(status);
      const logs = await desktopApi.appLogs(80).catch(() => []);
      if (active) setAppLogs(logs);
      const restored = await desktopApi.currentSession().catch(() => desktopApi.cachedSession().catch(() => null));
      if (active && restored) {
        setSession(restored);
        setShowConnect(false);
        await loadWorkspace(restored);
      }
    }).catch((reason) => {
      if (active) setError(String(reason));
    });
    return () => { active = false; };
  }, []);

  const loadResource = useCallback(async <T,>(path: string, cacheFirst = false): Promise<ApiResource<T> | null> => {
    if (cacheFirst) {
      const cached = await desktopApi.cached<T>(path).catch(() => null);
      if (cached) return cached;
    }
    try {
      return await desktopApi.get<T>(path);
    } catch {
      return desktopApi.cached<T>(path).catch(() => null);
    }
  }, []);

  const loadWorkspace = useCallback(async (user: SessionUser) => {
    setLoading(true);
    setError("");
    const initialCursor = new Date().toISOString();
    let cacheFirst = false;
    let cursor: SyncCursor | null = null;
    let feedAvailable = false;
    let hasChanges = false;
    try {
      const saved = await desktopApi.getSyncCursor();
      if (saved) cursor = JSON.parse(saved) as SyncCursor;
      let activeCursor = cursor;
      if (activeCursor?.since && activeCursor.afterId) {
        feedAvailable = true;
        for (let pageIndex = 0; pageIndex < 10; pageIndex += 1) {
          const currentCursor = activeCursor;
          const searchParams: URLSearchParams = new URLSearchParams({ since: currentCursor.since, afterId: currentCursor.afterId, limit: "500" });
          const page: ApiResource<SyncChangePage> = await desktopApi.get<SyncChangePage>(`/api/sync/changes?${searchParams.toString()}`);
          if (page.source !== "server") { feedAvailable = false; break; }
          hasChanges ||= page.data.items.length > 0;
          if (page.data.nextCursor) activeCursor = page.data.nextCursor;
          if (!page.data.hasMore) {
            if (activeCursor) await desktopApi.setSyncCursor(activeCursor);
            break;
          }
          if (pageIndex === 9) feedAvailable = false;
        }
        cursor = activeCursor;
        cacheFirst = feedAvailable && !hasChanges;
      }
    } catch {
      feedAvailable = false;
      cacheFirst = false;
      cursor = null;
    }
    const resources = await Promise.all([
      loadResource<Student[]>("/api/aluno", cacheFirst),
      loadResource<Exercise[]>("/api/exercicios/catalogo?limite=100", cacheFirst),
      loadResource<MuscleGroup[]>("/api/grupos-musculares", cacheFirst),
      loadResource<unknown>("/api/relatorios", cacheFirst),
      loadResource<Workout[]>("/api/treinos", cacheFirst),
    ]);
    // Only establish the first delta cursor after every required workspace
    // resource has a server snapshot; partial responses must not skip changes.
    const receivedServerSnapshot = resources.every((resource) => resource?.source === "server");
    if (!cursor && !feedAvailable && receivedServerSnapshot) {
      await desktopApi.setSyncCursor({ since: initialCursor, afterId: "00000000-0000-0000-0000-000000000000" }).catch(() => undefined);
    }
    const valid = resources.filter((resource): resource is ApiResource<unknown> => resource !== null);
    if (valid.length === 0) {
      setApiHealthy(false);
      setResourceSource("empty");
      setStudents([]);
      setExercises([]);
      setMuscles([]);
      setAssessments([]);
      setWorkouts([]);
      setSelectedStudent(null);
      setError("A API não respondeu e não há dados em cache. Desconecte a conta para abrir o ambiente de apresentação.");
    } else {
      setApiHealthy(resources.some((resource) => resource?.source === "server"));
      const studentsData = resources[0]?.data;
      const exercisesData = resources[1]?.data;
      const musclesData = resources[2]?.data;
      const workoutsData = resources[4]?.data;
      const nextStudents = studentsData ? arrayFrom<Student>(studentsData) : [];
      setStudents(nextStudents);
      setSelectedStudent((current) => nextStudents.find((student) => student.id === current?.id) ?? nextStudents[0] ?? null);
      setExercises(exercisesData ? arrayFrom<Exercise>(exercisesData) : []);
      setMuscles(musclesData ? arrayFrom<MuscleGroup>(musclesData) : []);
      setWorkouts(workoutsData ? arrayFrom<Workout>(workoutsData) : []);
      setResourceSource(valid.some((resource) => resource.source === "server") ? "server" : "local-cache");
      if (user.tipo === "ADMIN" || user.tipo === "PERSONAL") {
        const report = resources[3]?.data as Record<string, unknown> | null;
        setAssessments(report ? arrayFrom<Assessment>(report) : []);
      }
    }
    const status = await desktopApi.localStatus().catch(() => null);
    if (status) setLocalStatus(status);
    const operations = await desktopApi.localOperations().catch(() => []);
    setLocalOperations(operations);
    const logs = await desktopApi.appLogs(80).catch(() => []);
    setAppLogs(logs);
    setLoading(false);
  }, [loadResource]);

  const refreshStudent = useCallback(async (student: Student) => {
    if (!session || student.id.startsWith("demo-")) {
      setAssessments([]);
      setPeriodizations([]);
      return;
    }
    setAssessments([]);
    setPeriodizations([]);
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

  useEffect(() => {
    if (session && selectedStudent) void refreshStudent(selectedStudent);
    else { setAssessments([]); setPeriodizations([]); }
  }, [session?.usuarioId, selectedStudent?.id, refreshStudent]);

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
      setResourceSource("empty");
      setStudents([]);
      setExercises([]);
      setMuscles([]);
      setAssessments([]);
    setPeriodizations([]);
    setWorkouts([]);
    setLocalOperations([]);
    setLocalStatus(null);
      setSelectedStudent(null);
      setShowConnect(true);
      setNotice("Sessão encerrada. Entre novamente com uma conta ADMIN ou PERSONAL.");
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

  const handleConsoleStudentSelected = useCallback((studentId: string) => {
    const student = students.find((item) => item.id === studentId);
    if (student) setSelectedStudent(student);
  }, [students]);

  useEffect(() => {
    const handleDesktopLogout = () => {
      setSession(null);
      setApiHealthy(false);
      setResourceSource("empty");
      setStudents([]);
      setExercises([]);
      setMuscles([]);
      setAssessments([]);
      setPeriodizations([]);
      setWorkouts([]);
      setSelectedStudent(null);
      setLocalOperations([]);
      setLocalStatus(null);
      setShowConnect(true);
      setView("overview");
    };
    window.addEventListener("ggp:desktop-logout", handleDesktopLogout);
    return () => window.removeEventListener("ggp:desktop-logout", handleDesktopLogout);
  }, []);

  const page = viewMeta[view];
  const demoMode = false;

  if (view === "web-console" && session) {
    return <Suspense fallback={<div className="app-shell"><main className="content-scroll"><div className="panel empty-state">Carregando o sistema web completo…</div></main></div>}>
      <WebConsole
        apiBaseUrl={apiBaseUrl}
        selectedStudentId={selectedStudent?.id ?? null}
        onStudentSelected={handleConsoleStudentSelected}
        onExit={() => setView("overview")}
      />
    </Suspense>;
  }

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
        <div className="sync-mini"><span className={`status-dot ${apiHealthy ? "online" : "offline"}`} /><div><strong>{apiHealthy ? "API sincronizada" : demoMode ? "Ambiente local" : resourceSource === "empty" ? "Sem dados" : "Cache local"}</strong><small>{apiHealthy ? "Conexão estabelecida" : demoMode ? "Dados de apresentação" : resourceSource === "empty" ? "Conecte para carregar dados" : "Dados armazenados localmente"}</small></div></div>
        <button className={`nav-item ${view === "settings" ? "active" : ""}`} onClick={() => setView("settings")}><Settings2 size={17} /><span>Configurações</span></button>
        <div className="sidebar-user">
          <Avatar name={session?.nome ?? "Equipe GGP"} />
          <div><strong>{session?.nome ?? "Acesso não iniciado"}</strong><small>{session?.tipo ?? "Conta profissional"}</small></div>
          {session && <button className="icon-button subtle" title="Encerrar sessão" onClick={disconnect}><LogOut size={15} /></button>}
        </div>
      </div>
    </aside>

    <main className="main-panel">
      <header className="topbar">
        <div className="breadcrumb"><span>GGP Studio</span><ChevronRight size={13} /><strong>{page.title}</strong></div>
        <div className="topbar-actions">
          <div className={`connection-pill ${apiHealthy ? "connected" : ""}`}><span className="status-dot" />{apiHealthy ? "API conectada" : "API offline"}</div>
          <label className="global-student-picker"><Users size={14} /><select aria-label="Aluno em contexto" value={selectedStudent?.id ?? ""} onChange={(event) => { const student = students.find((item) => item.id === event.target.value); if (student) setSelectedStudent(student); }}><option value="">Selecionar aluno</option>{students.map((student) => <option key={student.id} value={student.id}>{student.nomeCompleto}</option>)}</select></label>
          <select className="theme-picker" aria-label="Tema do aplicativo" value={theme} onChange={(event) => setTheme(event.target.value as "light" | "dark" | "system")}><option value="light">Tema claro</option><option value="dark">Tema escuro</option><option value="system">Tema do sistema</option></select>
          <button className="icon-button" title="Atualizar dados" onClick={refresh} disabled={!session || refreshing}>{refreshing ? <RefreshCw className="spin" size={17} /> : <RefreshCw size={17} />}</button>
          <button className="icon-button notification-button" title="Notificações"><Bell size={17} /><i /></button>
          <div className="topbar-divider" />
          <button className="profile-trigger" onClick={() => setShowConnect(true)}>
            <Avatar name={session?.nome ?? "GGP Studio"} size="small" />
            <span><strong>{session?.nome ?? "Entrar"}</strong><small>{session?.tipo ?? "Conta profissional"}</small></span>
            <ChevronDown size={14} />
          </button>
        </div>
      </header>

      <div className="content-scroll">
        <div className="page-heading">
          <div><div className="eyebrow">{page.eyebrow}</div><h1>{page.title}</h1><p>{page.description}</p></div>
          <div className="heading-actions">
            {demoMode && <span className="demo-badge"><Sparkles size={13} /> AMBIENTE DE APRESENTAÇÃO</span>}
            {session ? <button className="button button-secondary" onClick={refresh}><RefreshCw size={15} /> Sincronizar</button> : <button className="button button-primary" onClick={() => setShowConnect(true)}><Cloud size={15} /> Entrar no GGP</button>}
          </div>
        </div>

        {notice && <div className="notice-banner"><CheckCircle2 size={16} />{notice}<button onClick={() => setNotice("")}><X size={14} /></button></div>}
        {error && <div className="error-banner"><CircleHelp size={16} />{error}<button onClick={() => setError("")}><X size={14} /></button></div>}

        {view === "overview" && <Suspense fallback={<div className="panel empty-state">Carregando dashboard...</div>}><Overview students={students} exercises={exercises} onNavigate={setView} onSelect={(student) => { setSelectedStudent(student); setView("athletes"); }} demoMode={demoMode} /></Suspense>}
        {view === "athletes" && <><Athletes students={filteredStudents} search={search} setSearch={setSearch} selected={selectedStudent} onSelect={setSelectedStudent} assessments={assessments} periodizations={periodizations} muscles={muscles} /><AthleteHistory student={selectedStudent} session={session} assessments={assessments} workouts={workouts} /></>}
        {view === "student-preview" && <StudentPreview student={selectedStudent} session={session} />}
        {view === "web-console" && <div className="panel empty-state"><h3>Entre para abrir a gestão completa</h3><p>O console web integrado usa a mesma sessão profissional protegida do GGP Studio.</p><button className="button button-primary" onClick={() => setShowConnect(true)}>Conectar à API</button></div>}
        {view === "training" && <><Training exercises={exercises} muscles={muscles} students={students} selectedStudent={selectedStudent} setSelectedStudent={setSelectedStudent} session={session} onCreated={refresh} /><PeriodizationCreator selectedStudent={selectedStudent} session={session} onCreated={() => { void refresh(); if (selectedStudent) void refreshStudent(selectedStudent); }} /><PeriodizationWorkbench student={selectedStudent} session={session} plans={periodizations} workouts={workouts} muscles={muscles} onRefresh={() => { if (selectedStudent) void refreshStudent(selectedStudent); }} /><PerformanceWorkbench student={selectedStudent} session={session} workouts={workouts} plans={periodizations} /><WorkoutList workouts={workouts} /></>}
        {view === "assessment" && <><Assessment assessments={assessments} selectedStudent={selectedStudent} students={students} session={session} onCreated={() => { if (selectedStudent) void refreshStudent(selectedStudent); void desktopApi.localOperations().then(setLocalOperations); void desktopApi.localStatus().then(setLocalStatus); }} onSelectStudent={setSelectedStudent} /><AssessmentSpecialists student={selectedStudent} session={session} assessments={assessments} /><AthleteHistory student={selectedStudent} session={session} assessments={assessments} workouts={workouts} /></>}
        {view === "intelligence" && <><Intelligence students={students} exercises={exercises} demoMode={demoMode} session={session} /><PerformanceWorkbench student={selectedStudent} session={session} workouts={workouts} plans={periodizations} /></>}
        {view === "library" && <LibraryView exercises={exercises} muscles={muscles} />}
        {view === "anatomy" && <Suspense fallback={<div className="panel empty-state">Carregando motor anatômico 3D local…</div>}><AnatomyStudio students={students} selectedStudent={selectedStudent} onSelectStudent={setSelectedStudent} workouts={workouts} /></Suspense>}
        {view === "settings" && <><Settings bootstrap={bootstrap} apiBaseUrl={apiBaseUrl} setApiBaseUrl={setApiBaseUrl} session={session} localStatus={localStatus} logs={appLogs} onConnect={() => setShowConnect(true)} onRefresh={refresh} /><OutboxPanel operations={localOperations} onDiscard={async (id) => { await desktopApi.discardOperation(id); setLocalOperations(await desktopApi.localOperations().catch(() => [])); setLocalStatus(await desktopApi.localStatus().catch(() => null)); }} /></>}
      </div>
      <footer className="statusbar">
        <span><span className={`status-dot ${apiHealthy ? "online" : "offline"}`} />{apiHealthy ? "API online" : "Operação local"}</span>
        <span><LockKeyhole size={12} /> Sessão e dados locais protegidos pelo sistema operacional</span>
        <span>GGP Studio <b>0.1.0</b></span>
      </footer>
    </main>

    {showConnect && <div className="modal-backdrop login-backdrop" onMouseDown={(event) => { if (session && event.target === event.currentTarget) setShowConnect(false); }}>
      <form className="connect-modal" onSubmit={connect}>
        <div className="modal-heading"><div className="brand-mark"><ShieldCheck size={20} /></div>{session && <button type="button" className="icon-button" onClick={() => setShowConnect(false)}><X size={17} /></button>}</div>
        <div className="eyebrow">ACESSO PROFISSIONAL</div><h2>Entrar no GGP Studio</h2><p>Entre com o e-mail e a senha da sua conta de personal ou administrador. A API GGP valida sua conta e suas permissões; o Studio não cria uma autenticação paralela.</p>
        <label>Endereço da API<input value={apiBaseUrl} onChange={(event) => setApiBaseUrl(event.target.value)} placeholder="https://localhost:7285" /></label>
        <label>E-mail profissional<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@equipe.com.br" required /></label>
        <label>Senha<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Sua senha" required /></label>
        <label className="terms-check"><input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} /><span>Confirmo que li e aceito os termos vigentes do GGP ({bootstrap?.termsVersion ?? "2026-11-28.1"}).</span></label>
        <button className="button button-primary full-width" type="submit" disabled={loading}>{loading ? <><RefreshCw className="spin" size={15} /> Entrando...</> : <><LockKeyhole size={15} /> Entrar com login e senha</>}</button>
        <div className="modal-footnote"><ShieldCheck size={14} /> A senha não é armazenada. A sessão fica protegida pelo cofre do Windows.</div>
      </form>
    </div>}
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
}

export default App;
