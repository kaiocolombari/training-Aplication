import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BsActivity,
  BsArrowDownRight,
  BsArrowUpRight,
  BsBell,
  BsCalendar3,
  BsCheck2Circle,
  BsChevronLeft,
  BsChevronRight,
  BsClipboard2Pulse,
  BsGraphUp,
  BsHouseDoor,
  BsInfoCircle,
  BsPersonCircle,
  BsPlayCircle,
  BsShieldCheck,
  BsWhatsapp,
} from "react-icons/bs";
import { useNavigate } from "react-router";
import { useAuth } from "../context/authContext";
import ChatAlunoConversa from "../components/ChatAlunoConversa";
import Anatomia3DViewer from "../components/Anatomia3DViewer";
import FeedbackAlunoPortal from "./FeedbackAlunoPortal";
import {
  portalAlunoService,
  type StudentDashboardData,
} from "../service/portalAlunoService";
import { findMuscleGroup, MUSCLE_GROUPS } from "../service/muscleGroups";
import type { IconType } from "react-icons";

type TabId = "hoje" | "treinos" | "evolucao" | "musculos" | "perfil";
const mobileAppUrl = import.meta.env.VITE_MOBILE_APP_URL?.trim();
const whatsappGroupUrl = import.meta.env.VITE_WHATSAPP_GROUP_URL?.trim();

const tabs: Array<{
  id: TabId;
  label: string;
  icon: IconType;
  description: string;
}> = [
  {
    id: "hoje",
    label: "Hoje",
    icon: BsHouseDoor,
    description: "Resumo e próximos treinos",
  },
  {
    id: "treinos",
    label: "Treinos",
    icon: BsCalendar3,
    description: "Agenda, ficha e histórico",
  },
  {
    id: "evolucao",
    label: "Evolução",
    icon: BsGraphUp,
    description: "Avaliações e indicadores",
  },
  {
    id: "musculos",
    label: "Músculos",
    icon: BsActivity,
    description: "Mapa anatômico e foco",
  },
  {
    id: "perfil",
    label: "Perfil",
    icon: BsPersonCircle,
    description: "Equipe, conta e suporte",
  },
];

const monthNames = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];
const weekDays = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"];

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function dateFromKey(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}
function formatDate(value: string) {
  return dateFromKey(value).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}
function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}
function monthGrid(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const total = Math.ceil((offset + days) / 7) * 7;
  return Array.from(
    { length: total },
    (_, index) =>
      new Date(month.getFullYear(), month.getMonth(), index - offset + 1),
  );
}
function PanelTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#78856e]">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-[-1.1px] text-[#1c2920] sm:text-[36px]">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#778078]">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}
function Metric({
  label,
  value,
  detail,
  icon: Icon,
  tone = "sage",
}: {
  label: string;
  value: string;
  detail: string;
  icon: IconType;
  tone?: "sage" | "dark" | "sand";
}) {
  const toneClass =
    tone === "dark"
      ? "bg-[#1b2920] text-white"
      : tone === "sand"
        ? "bg-[#f1ebe2] text-[#2a302a]"
        : "border border-[#e7e9e1] bg-white text-[#1c2920]";
  return (
    <article
      className={`rounded-[22px] p-5 shadow-[0_8px_28px_rgba(25,37,27,.045)] ${toneClass}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p
          className={`text-[10px] font-bold uppercase tracking-[.12em] ${tone === "dark" ? "text-white/55" : "text-[#858d82]"}`}
        >
          {label}
        </p>
        <span
          className={`grid h-9 w-9 place-items-center rounded-xl ${tone === "dark" ? "bg-white/10 text-[#c8ef73]" : "bg-[#edf1e7] text-[#667a54]"}`}
        >
          <Icon size={17} />
        </span>
      </div>
      <p className="mt-4 text-[29px] font-black tracking-[-1px]">{value}</p>
      <p
        className={`mt-1 text-[10px] ${tone === "dark" ? "text-white/50" : "text-[#8a9087]"}`}
      >
        {detail}
      </p>
    </article>
  );
}

export default function CadastroApp() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [tab, setTab] = useState<TabId>("hoje");
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(
    null,
  );
  const [showInstallNotice, setShowInstallNotice] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [dayNotes, setDayNotes] = useState<Record<string, string>>({});
  const [noteDraft, setNoteDraft] = useState("");
  const [selectedMuscleId, setSelectedMuscleId] = useState("peitoral");
  const [anatomySex, setAnatomySex] = useState<"male" | "female">("male");
  const [muscleMonth, setMuscleMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [assessmentMonth, setAssessmentMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [assessmentDate, setAssessmentDate] = useState(() =>
    dateKey(new Date()),
  );
  const [assessmentReason, setAssessmentReason] = useState("");
  const [assessmentUrgent, setAssessmentUrgent] = useState(false);
  const [assessmentOpen, setAssessmentOpen] = useState(false);
  const [volumeInput, setVolumeInput] = useState("");
  const [volumeNote, setVolumeNote] = useState("");

  const dashboard = useQuery({
    queryKey: ["portal-aluno", user?.alunoId],
    queryFn: () => portalAlunoService.dashboard(user!.alunoId!),
    enabled: Boolean(user?.alunoId && user.statusCadastro === "APROVADO"),
    refetchInterval: 60_000,
    staleTime: 20_000,
  });
  const data: StudentDashboardData = dashboard.data ?? {
    workouts: [],
    schedule: [],
    periodization: null,
    evaluations: [],
    executions: [],
    volumeCycles: [],
    notifications: [],
    personals: [],
    feedbacks: [],
    assessmentAgenda: [],
    unavailableSections: [],
  };
  const markRead = useMutation({
    mutationFn: portalAlunoService.markNotificationRead,
    onSuccess: () =>
      client.invalidateQueries({ queryKey: ["portal-aluno", user?.alunoId] }),
  });
  const registerVolume = useMutation({
    mutationFn: ({
      cycleId,
      month,
      sets,
      note,
    }: {
      cycleId: string;
      month: number;
      sets: number;
      note: string;
    }) => portalAlunoService.registerVolumeMonth(cycleId, month, sets, note),
    onSuccess: async () => {
      setVolumeInput("");
      setVolumeNote("");
      await client.invalidateQueries({
        queryKey: ["portal-aluno", user?.alunoId],
      });
    },
  });
  const requestAssessment = useMutation({
    mutationFn: () =>
      portalAlunoService.requestAssessment(
        assessmentDate,
        assessmentReason,
        assessmentUrgent,
      ),
    onSuccess: async () => {
      setAssessmentOpen(false);
      setAssessmentReason("");
      setAssessmentUrgent(false);
      await client.invalidateQueries({
        queryKey: ["portal-aluno", user?.alunoId],
      });
    },
  });

  useEffect(() => {
    if (!user?.usuarioId) return;
    try {
      const saved = localStorage.getItem(
        `portal-aluno-notas:${user.usuarioId}`,
      );
      if (saved) setDayNotes(JSON.parse(saved) as Record<string, string>);
    } catch {
      setDayNotes({});
    }
  }, [user?.usuarioId]);

  useEffect(
    () => setNoteDraft(dayNotes[selectedDate] ?? ""),
    [dayNotes, selectedDate],
  );

  const today = dateKey(new Date());
  const todaySchedule = data.schedule.find((day) => day.date === today);
  const completedKeys = useMemo(
    () =>
      new Set(
        data.executions
          .filter((item) => item.fim)
          .map((item) => `${item.treinoId}:${item.data.slice(0, 10)}`),
      ),
    [data.executions],
  );
  const completedSessions = data.executions.filter((item) => item.fim);
  const completedToday = Boolean(
    todaySchedule?.workouts.length &&
    todaySchedule.workouts.every((workout) =>
      completedKeys.has(`${workout.id}:${today}`),
    ),
  );
  const nextWorkout =
    todaySchedule?.workouts.find(
      (workout) => !completedKeys.has(`${workout.id}:${today}`),
    ) ?? null;
  const unread = data.notifications.filter((item) => !item.lidaEm).length;
  const latestEvaluation = data.evaluations.at(-1);
  const weightHistory = data.evaluations.filter(
    (item) => typeof item.peso === "number",
  );
  const firstWeight = weightHistory[0];
  const latestWeight = weightHistory.at(-1);
  const weightChange =
    firstWeight && latestWeight && weightHistory.length > 1
      ? latestWeight.peso! - firstWeight.peso!
      : null;
  const activeCycle =
    data.volumeCycles.find((cycle) => !cycle.encerrado) ?? data.volumeCycles[0];
  const nextCycleMonth = activeCycle?.meses.find(
    (month) => month.podeRegistrar,
  );
  const pendingAssessment = data.assessmentAgenda.some(
    (item) => item.status === "PENDENTE",
  );
  const selectedAssessmentEvents = data.assessmentAgenda.filter(
    (item) =>
      (item.dataAgendada ?? item.dataDesejada).slice(0, 10) === assessmentDate,
  );
  const selectedWorkout =
    data.workouts.find((workout) => workout.id === selectedWorkoutId) ?? null;
  const selectedDay = data.schedule.find((day) => day.date === selectedDate);
  const muscleSessions = data.schedule.flatMap((day) =>
    day.workouts
      .filter((workout) => workout.kind === "strength")
      .map((workout) => ({
        date: day.date,
        workout,
        completed: completedKeys.has(`${workout.id}:${day.date}`),
      })),
  );
  const muscleMonthSessions = muscleSessions.filter((item) =>
    item.date.startsWith(dateKey(muscleMonth).slice(0, 7)),
  );
  const muscleFocus = MUSCLE_GROUPS.map((muscle) => {
    let sets = 0;
    let exercises = 0;
    muscleMonthSessions.forEach(({ workout }) =>
      workout.exercises.forEach((exercise) => {
        if (
          findMuscleGroup(exercise.muscle)?.id === muscle.id ||
          findMuscleGroup(exercise.name)?.id === muscle.id
        ) {
          sets += Math.max(0, exercise.sets || 0);
          exercises += 1;
        }
      }),
    );
    return { ...muscle, sets, exercises };
  });
  const totalMuscleSets = muscleFocus.reduce(
    (sum, muscle) => sum + muscle.sets,
    0,
  );
  const selectedMuscle =
    muscleFocus.find((muscle) => muscle.id === selectedMuscleId) ??
    muscleFocus[0];
  const muscleShare =
    totalMuscleSets > 0 ? (selectedMuscle.sets / totalMuscleSets) * 100 : 0;
  const activeMuscles = muscleFocus.filter((muscle) => muscle.sets > 0);
  const averageMuscleSets = activeMuscles.length
    ? activeMuscles.reduce((sum, muscle) => sum + muscle.sets, 0) /
      activeMuscles.length
    : 0;
  const muscleFocusLabel =
    selectedMuscle.sets === 0
      ? "Sem estímulo identificado"
      : selectedMuscle.sets >= averageMuscleSets * 1.25
        ? "Foco elevado"
        : selectedMuscle.sets <= averageMuscleSets * 0.75
          ? "Menor prioridade"
          : "Foco equilibrado";
  const selectedMuscleSessions = muscleMonthSessions.filter(({ workout }) =>
    workout.exercises.some(
      (exercise) =>
        findMuscleGroup(exercise.muscle)?.id === selectedMuscleId ||
        findMuscleGroup(exercise.name)?.id === selectedMuscleId,
    ),
  );
  const unknownMuscleExercises = muscleMonthSessions.reduce(
    (sum, item) =>
      sum +
      item.workout.exercises.filter(
        (exercise) =>
          !findMuscleGroup(exercise.muscle) && !findMuscleGroup(exercise.name),
      ).length,
    0,
  );
  const strengthByExercise = useMemo(() => {
    const values = new Map<
      string,
      { first: number; latest: number; date: string }
    >();
    for (const execution of completedSessions)
      for (const exercise of execution.exercicios) {
        const loads = exercise.series
          .filter((set) => set.concluida && set.carga > 0)
          .map((set) => set.carga);
        if (!loads.length) continue;
        const best = Math.max(...loads);
        const current = values.get(exercise.nome);
        if (!current)
          values.set(exercise.nome, {
            first: best,
            latest: best,
            date: execution.data,
          });
        else {
          current.latest = best;
          current.date = execution.data;
        }
      }
    return [...values.entries()]
      .map(([name, item]) => ({
        name,
        ...item,
        change: item.first
          ? ((item.latest - item.first) / item.first) * 100
          : 0,
      }))
      .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
      .slice(0, 6);
  }, [completedSessions]);

  function saveDayNote() {
    const next = { ...dayNotes, [selectedDate]: noteDraft };
    setDayNotes(next);
    try {
      localStorage.setItem(
        `portal-aluno-notas:${user?.usuarioId}`,
        JSON.stringify(next),
      );
    } catch {
      /* Notes remain in memory for this session. */
    }
  }
  function startWorkout() {
    setShowInstallNotice(true);
  }
  function openWhatsApp() {
    if (whatsappGroupUrl)
      window.open(whatsappGroupUrl, "_blank", "noopener,noreferrer");
  }
  function toggleAssessmentUrgent() {
    if (assessmentUrgent) {
      setAssessmentUrgent(false);
      return;
    }
    if (
      window.confirm(
        "Confirma que esta solicitação é urgente? Ela receberá prioridade maior na análise da equipe.",
      )
    ) {
      setAssessmentUrgent(true);
    }
  }

  const name = user?.nome ?? "Aluno";
  const firstName = name.split(" ")[0];
  const title = tabs.find((item) => item.id === tab)!;

  return (
    <main className="min-h-screen bg-[#f5f6f1] text-[#1c2920]">
      <div className="mx-auto flex min-h-screen max-w-[1680px]">
        <aside className="sticky top-0 hidden h-screen w-[250px] shrink-0 flex-col bg-[#17231b] px-5 py-7 text-white lg:flex">
          <div className="flex items-center gap-3 px-2">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#c8ef73] text-[#17231b]">
              <BsActivity size={20} />
            </span>
            <div>
              <p className="text-[12px] font-black tracking-[1.5px]">
                TREINO SYSTEM
              </p>
              <p className="mt-1 text-[9px] font-semibold uppercase tracking-[1.8px] text-white/40">
                Área do aluno
              </p>
            </div>
          </div>
          <div className="mt-12 px-2">
            <p className="text-[9px] font-bold uppercase tracking-[.2em] text-white/35">
              Seu espaço
            </p>
            <p className="mt-2 text-[18px] font-extrabold">
              Acompanhe sua rotina.
            </p>
          </div>
          <nav className="mt-7 space-y-1" aria-label="Navegação do aluno">
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setTab(item.id);
                    setSelectedWorkoutId(null);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${active ? "bg-[#c8ef73] text-[#17231b] shadow-lg shadow-black/10" : "text-white/65 hover:bg-white/[.06] hover:text-white"}`}
                >
                  <Icon size={17} />
                  <span className="text-[12px] font-bold">{item.label}</span>
                  {item.id === "hoje" && unread > 0 && (
                    <span
                      className={`ml-auto rounded-full px-2 py-0.5 text-[9px] font-black ${active ? "bg-[#17231b] text-[#c8ef73]" : "bg-white/10 text-white"}`}
                    >
                      {unread}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
          <div className="mt-auto space-y-3">
            <div className="rounded-2xl border border-white/10 bg-white/[.04] p-4">
              <p className="text-[9px] font-bold uppercase tracking-[.16em] text-[#c8ef73]">
                Continue no mobile
              </p>
              <p className="mt-2 text-[11px] leading-5 text-white/65">
                A execução dos treinos foi pensada para o aplicativo, com
                cronômetro, séries e salvamento da sessão.
              </p>
              {mobileAppUrl ? (
                <a
                  href={mobileAppUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 flex h-10 items-center justify-center rounded-lg bg-[#c8ef73] text-[10px] font-extrabold text-[#17231b]"
                >
                  Baixar aplicativo ↗
                </a>
              ) : (
                <span className="mt-3 block text-[9px] text-white/35">
                  Link do app ainda não configurado.
                </span>
              )}
              <button
                type="button"
                onClick={openWhatsApp}
                disabled={!whatsappGroupUrl}
                className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-white/10 text-[10px] font-extrabold text-white/80 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <BsWhatsapp size={14} />
                {whatsappGroupUrl
                  ? "Entrar no grupo de WhatsApp"
                  : "WhatsApp · link não configurado"}
              </button>
            </div>
            <button
              onClick={() =>
                void logout()
                  .catch(() => undefined)
                  .then(() => navigate("/register", { replace: true }))
              }
              className="w-full rounded-xl border border-white/10 px-4 py-3 text-left text-[10px] font-bold text-white/50 transition hover:bg-white/5 hover:text-white"
            >
              Sair da conta
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-[#e7e9e1] bg-[#f8f9f5]/95 px-4 py-3 backdrop-blur-xl sm:px-7 lg:px-10">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[9px] font-extrabold uppercase tracking-[.18em] text-[#879080]">
                  Portal do aluno
                </p>
                <p className="mt-1 truncate text-sm font-extrabold text-[#263329]">
                  {title.description}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  onClick={() => setTab("hoje")}
                  className="hidden rounded-full border border-[#e2e6dc] bg-white px-3 py-2 text-[10px] font-bold text-[#596651] sm:block"
                >
                  Visão geral
                </button>
                {mobileAppUrl ? (
                  <a
                    href={mobileAppUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-[#1c2920] px-3 py-2.5 text-[10px] font-extrabold text-white shadow-sm sm:px-4"
                  >
                    Baixar app <span aria-hidden="true">↗</span>
                  </a>
                ) : (
                  <span className="rounded-full bg-[#e9ece4] px-3 py-2 text-[9px] font-bold text-[#778078]">
                    App indisponível
                  </span>
                )}
                <button
                  type="button"
                  onClick={openWhatsApp}
                  disabled={!whatsappGroupUrl}
                  aria-label={
                    whatsappGroupUrl
                      ? "Entrar no grupo de WhatsApp"
                      : "Link do grupo de WhatsApp não configurado"
                  }
                  title={
                    whatsappGroupUrl
                      ? "Entrar no grupo de WhatsApp"
                      : "Link do grupo de WhatsApp não configurado"
                  }
                  className="grid h-10 w-10 place-items-center rounded-full border border-[#e2e6dc] bg-white text-[#64834e] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <BsWhatsapp size={16} />
                </button>
                <button
                  onClick={() => setTab("perfil")}
                  aria-label="Abrir perfil"
                  className="grid h-10 w-10 place-items-center rounded-full border border-[#e2e6dc] bg-white text-[10px] font-black text-[#536447]"
                >
                  {initials(name)}
                </button>
              </div>
            </div>
            <nav
              className="mt-3 flex gap-1 overflow-x-auto pb-1 lg:hidden"
              aria-label="Navegação do aluno"
            >
              {tabs.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setTab(item.id);
                    setSelectedWorkoutId(null);
                  }}
                  className={`shrink-0 rounded-full px-3 py-2 text-[10px] font-bold transition ${tab === item.id ? "bg-[#1c2920] text-white" : "bg-white text-[#7c8578]"}`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </header>

          <div className="mx-auto max-w-[1420px] px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
            {dashboard.isLoading && !dashboard.data ? (
              <div className="grid min-h-[50vh] place-items-center">
                <div className="text-center">
                  <div className="mx-auto h-9 w-9 animate-spin rounded-full border-[3px] border-[#dfe5d7] border-t-[#687f55]" />
                  <p className="mt-4 text-xs font-semibold text-[#7d8678]">
                    Carregando seu acompanhamento…
                  </p>
                </div>
              </div>
            ) : null}
            {dashboard.isError && (
              <div
                role="alert"
                className="mb-6 rounded-2xl border border-[#efd5cc] bg-[#fff4ee] p-4 text-xs text-[#985d49]"
              >
                Não foi possível atualizar todos os dados.{" "}
                {dashboard.error instanceof Error
                  ? dashboard.error.message
                  : "Tente novamente."}{" "}
                <button
                  onClick={() => void dashboard.refetch()}
                  className="ml-2 font-extrabold underline"
                >
                  Tentar novamente
                </button>
              </div>
            )}

            {tab === "hoje" && (
              <>
                <section className="relative overflow-hidden rounded-[30px] bg-[#1b2920] p-6 text-white shadow-[0_18px_45px_rgba(24,39,28,.12)] sm:p-9">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -right-12 -top-20 h-72 w-72 rounded-full border-[42px] border-white/[.035]"
                  />
                  <div className="relative flex flex-wrap items-start justify-between gap-5">
                    <div className="max-w-2xl">
                      <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#c8ef73]">
                        {new Intl.DateTimeFormat("pt-BR", {
                          weekday: "long",
                          day: "2-digit",
                          month: "long",
                        }).format(new Date())}
                      </p>
                      <h1 className="mt-4 text-[32px] font-black leading-[1.08] tracking-[-1.3px] sm:text-[42px]">
                        Vamos evoluir,
                        <br />
                        {firstName}.
                      </h1>
                      <p className="mt-4 max-w-lg text-[13px] leading-6 text-white/60">
                        Seu planejamento, seus resultados e sua equipe reunidos
                        em um só lugar.
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/[.06] p-4">
                      <BsShieldCheck className="text-[#c8ef73]" size={23} />
                      <p className="mt-2 text-[9px] font-bold uppercase tracking-[.12em] text-white/50">
                        Conta protegida
                      </p>
                      <p className="mt-1 text-[11px] font-bold text-white">
                        Acesso do aluno
                      </p>
                    </div>
                  </div>
                  <div className="relative mt-8 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
                    <div className="rounded-2xl border border-white/10 bg-white/[.06] p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-[#c8ef73] px-3 py-1.5 text-[9px] font-black uppercase tracking-wide text-[#17231b]">
                          {completedToday
                            ? "Dia concluído"
                            : nextWorkout
                              ? "Treino de hoje"
                              : "Agenda de hoje"}
                        </span>
                        <span className="text-[10px] font-semibold text-white/45">
                          {todaySchedule ? formatDate(today) : "Sem agenda"}
                        </span>
                      </div>
                      <h2 className="mt-4 text-[22px] font-extrabold">
                        {completedToday
                          ? "Parabéns pelo treino!"
                          : (nextWorkout?.name ?? "Dia de recuperação")}
                      </h2>
                      <p className="mt-1 text-[11px] leading-5 text-white/55">
                        {completedToday
                          ? "Sua sessão foi registrada. Volte amanhã para continuar."
                          : (nextWorkout?.focus ??
                            "Sua equipe ainda não publicou um treino para hoje.")}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-4 text-[10px] font-semibold text-white/65">
                        <span>
                          {nextWorkout
                            ? `${nextWorkout.exercises.length} exercícios`
                            : "Agenda sincronizada"}
                        </span>
                        <span>
                          {nextWorkout?.duration
                            ? `~${nextWorkout.duration} min`
                            : "Duração não estimada"}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={startWorkout}
                      className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#c8ef73] px-6 text-[11px] font-extrabold text-[#17231b] transition hover:bg-[#d8f69c]"
                    >
                      <BsPlayCircle size={16} />{" "}
                      {completedToday
                        ? "Ver no aplicativo"
                        : "Iniciar no aplicativo"}
                    </button>
                  </div>
                </section>

                <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Metric
                    label="Treinos concluídos"
                    value={String(completedSessions.length)}
                    detail="Sessões registradas"
                    icon={BsCheck2Circle}
                  />
                  <Metric
                    label="Peso atual"
                    value={
                      latestWeight?.peso != null
                        ? `${latestWeight.peso.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg`
                        : "—"
                    }
                    detail={
                      latestEvaluation
                        ? `Avaliação ${latestEvaluation.numero}`
                        : "Sem avaliação registrada"
                    }
                    icon={BsActivity}
                    tone="sand"
                  />
                  <Metric
                    label="Notificações"
                    value={String(unread)}
                    detail="Atualizações não lidas"
                    icon={BsBell}
                  />
                  <Metric
                    label="Ciclo atual"
                    value={
                      data.periodization
                        ? `S${data.periodization.currentWeek}`
                        : "—"
                    }
                    detail={
                      data.periodization?.name ?? "Sem periodização ativa"
                    }
                    icon={BsCalendar3}
                    tone="dark"
                  />
                </div>

                <div className="mt-8 grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
                  <section className="rounded-[24px] border border-[#e7e9e1] bg-white p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[9px] font-extrabold uppercase tracking-[.16em] text-[#899184]">
                          Sua programação
                        </p>
                        <h2 className="mt-1 text-lg font-extrabold">
                          Próximos dias
                        </h2>
                      </div>
                      <button
                        onClick={() => setTab("treinos")}
                        className="text-[10px] font-extrabold text-[#657b53]"
                      >
                        Ver agenda →
                      </button>
                    </div>
                    {data.schedule.slice(0, 7).map((day) => (
                      <div
                        key={day.id}
                        className="flex items-center gap-3 border-b border-[#f0f1ed] py-3 last:border-0"
                      >
                        <div
                          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${day.date === today ? "bg-[#1b2920] text-white" : "bg-[#f1f3ec] text-[#526447]"}`}
                        >
                          <span className="text-[8px] font-extrabold">
                            {new Intl.DateTimeFormat("pt-BR", {
                              weekday: "short",
                            })
                              .format(dateFromKey(day.date))
                              .replace(".", "")
                              .toUpperCase()}
                          </span>
                          <span className="text-sm font-black">
                            {dateFromKey(day.date).getDate()}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11px] font-bold">
                            {day.workouts
                              .map((workout) => workout.name)
                              .join(" · ") || "Recuperação"}
                          </p>
                          <p className="mt-1 text-[9px] text-[#8b9288]">
                            {day.date === today
                              ? "Hoje"
                              : day.workouts.length
                                ? "Conforme sua periodização"
                                : "Dia livre"}
                          </p>
                        </div>
                        <span className="text-[9px] font-bold text-[#7c896e]">
                          {day.workouts.length
                            ? `${day.workouts.length} treino(s)`
                            : "—"}
                        </span>
                      </div>
                    ))}
                  </section>
                  <section className="rounded-[24px] border border-[#e7e9e1] bg-white p-5 sm:p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[9px] font-extrabold uppercase tracking-[.16em] text-[#899184]">
                          Central de avisos
                        </p>
                        <h2 className="mt-1 text-lg font-extrabold">
                          Notificações
                        </h2>
                      </div>
                      <span className="rounded-full bg-[#edf2e5] px-2.5 py-1 text-[9px] font-extrabold text-[#647b4d]">
                        {unread} novas
                      </span>
                    </div>
                    {data.notifications.slice(0, 5).map((item) => (
                      <button
                        key={item.id}
                        onClick={() => !item.lidaEm && markRead.mutate(item.id)}
                        className={`block w-full border-b border-[#f0f1ed] py-3 text-left last:border-0 ${item.lidaEm ? "opacity-60" : ""}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-bold">{item.titulo}</p>
                          {!item.lidaEm && (
                            <span className="h-2 w-2 rounded-full bg-[#89a766]" />
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-[#7e877c]">
                          {item.mensagem}
                        </p>
                        <p className="mt-1 text-[8px] text-[#a0a69d]">
                          {new Date(item.criadaEm).toLocaleString("pt-BR")}
                        </p>
                      </button>
                    ))}
                    {data.notifications.length === 0 && (
                      <p className="py-8 text-center text-xs text-[#90978e]">
                        Você está em dia com os avisos.
                      </p>
                    )}
                  </section>
                </div>
              </>
            )}

            {tab === "treinos" && (
              <>
                <PanelTitle
                  eyebrow="Planejamento"
                  title={
                    selectedWorkout ? selectedWorkout.name : "Seus treinos"
                  }
                  description={
                    selectedWorkout
                      ? "Consulte a prescrição completa. Para executar e registrar as séries, use o aplicativo mobile."
                      : "Calendário de periodização, fichas publicadas e histórico das sessões concluídas."
                  }
                  action={
                    selectedWorkout ? (
                      <button
                        onClick={() => setSelectedWorkoutId(null)}
                        className="rounded-full border border-[#dfe4d8] bg-white px-4 py-2 text-[10px] font-bold"
                      >
                        ← Voltar à agenda
                      </button>
                    ) : null
                  }
                />
                {selectedWorkout ? (
                  <section className="rounded-[24px] border border-[#e7e9e1] bg-white p-5 sm:p-7">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="rounded-full bg-[#edf2e5] px-3 py-1 text-[9px] font-extrabold uppercase text-[#667c51]">
                          Ficha de consulta
                        </span>
                        <h2 className="mt-3 text-2xl font-black">
                          {selectedWorkout.name}
                        </h2>
                        <p className="mt-1 text-xs text-[#7f887d]">
                          {selectedWorkout.focus}
                        </p>
                      </div>
                      <button
                        onClick={startWorkout}
                        className="rounded-xl bg-[#1b2920] px-4 py-3 text-[10px] font-extrabold text-white"
                      >
                        Executar no mobile ↗
                      </button>
                    </div>
                    <div className="mt-5 grid gap-3 sm:grid-cols-3">
                      <Metric
                        label="Exercícios"
                        value={String(selectedWorkout.exercises.length)}
                        detail="Nesta ficha"
                        icon={BsActivity}
                      />
                      <Metric
                        label="Duração estimada"
                        value={
                          selectedWorkout.duration
                            ? `${selectedWorkout.duration} min`
                            : "—"
                        }
                        detail="Estimativa da prescrição"
                        icon={BsActivity}
                      />
                      <Metric
                        label="Séries prescritas"
                        value={String(
                          selectedWorkout.exercises.reduce(
                            (sum, exercise) => sum + exercise.sets,
                            0,
                          ),
                        )}
                        detail="Somatório da ficha"
                        icon={BsGraphUp}
                      />
                    </div>
                    <div className="mt-6 space-y-3">
                      {selectedWorkout.exercises.map((exercise, index) => (
                        <article
                          key={exercise.id}
                          className="rounded-2xl border border-[#e9ebe5] p-4"
                        >
                          <div className="flex items-start gap-3">
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#f0f2eb] text-[11px] font-black text-[#61764d]">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <div className="min-w-0 flex-1">
                              <h3 className="text-sm font-extrabold">
                                {exercise.name}
                              </h3>
                              <p className="mt-1 text-[10px] text-[#7e887b]">
                                {exercise.muscle}
                              </p>
                              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {[
                                  ["Séries", String(exercise.sets)],
                                  ["Repetições", exercise.reps],
                                  [
                                    "Carga",
                                    exercise.load
                                      ? `${exercise.load} kg`
                                      : "Livre",
                                  ],
                                  ["Descanso", exercise.rest],
                                ].map(([label, value]) => (
                                  <div
                                    key={label}
                                    className="rounded-lg bg-[#f6f7f3] px-3 py-2"
                                  >
                                    <p className="text-[8px] font-bold uppercase text-[#92998f]">
                                      {label}
                                    </p>
                                    <p className="mt-1 text-[11px] font-extrabold">
                                      {value}
                                    </p>
                                  </div>
                                ))}
                              </div>
                              {exercise.note && (
                                <p className="mt-3 text-[10px] leading-5 text-[#697468]">
                                  {exercise.note}
                                </p>
                              )}
                              {exercise.steps && exercise.steps.length > 0 && (
                                <ol className="mt-3 list-decimal space-y-1 pl-4 text-[10px] leading-5 text-[#697468]">
                                  {exercise.steps.map((step, stepIndex) => (
                                    <li
                                      key={`${exercise.id}-step-${stepIndex}`}
                                    >
                                      {step}
                                    </li>
                                  ))}
                                </ol>
                              )}
                              {exercise.images &&
                                exercise.images.length > 0 && (
                                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                                    {exercise.images.map((image) => (
                                      <figure
                                        key={image.id}
                                        className="overflow-hidden rounded-xl bg-[#f5f6f1]"
                                      >
                                        <img
                                          src={image.url}
                                          alt={image.title || exercise.name}
                                          crossOrigin="use-credentials"
                                          loading="lazy"
                                          className="aspect-video w-full object-cover"
                                        />
                                        <figcaption className="px-2 py-1.5 text-[8px] leading-4 text-[#788274]">
                                          {image.description || image.title}
                                        </figcaption>
                                      </figure>
                                    ))}
                                  </div>
                                )}
                              {exercise.variations?.length ? (
                                <p className="mt-2 text-[9px] text-[#77836e]">
                                  Variações:{" "}
                                  {exercise.variations
                                    .map((item) => item.name)
                                    .join(" · ")}
                                </p>
                              ) : null}
                              {exercise.videoUrl ? (
                                <div className="mt-4 overflow-hidden rounded-xl bg-[#17211b]">
                                  <video
                                    src={exercise.videoUrl}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    crossOrigin="use-credentials"
                                    className="aspect-video w-full"
                                    aria-label={
                                      exercise.videoTitle ||
                                      `Demonstração de ${exercise.name}`
                                    }
                                  />
                                  <p className="px-3 py-2 text-[9px] font-semibold text-white/70">
                                    {exercise.videoTitle ||
                                      `Demonstração · ${exercise.name}`}
                                  </p>
                                </div>
                              ) : null}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                    <div className="mt-6 rounded-xl bg-[#f4f6ef] p-4 text-[10px] leading-5 text-[#687463]">
                      Esta tela é destinada à consulta da prescrição. A execução
                      com cronômetro, marcação de séries, descanso e
                      sincronização está disponível no aplicativo mobile.
                    </div>
                  </section>
                ) : (
                  <>
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7e9e1] bg-white p-4">
                      <div>
                        <p className="text-[9px] font-extrabold uppercase tracking-[.14em] text-[#899184]">
                          Periodização atual
                        </p>
                        <p className="mt-1 text-sm font-extrabold">
                          {data.periodization?.name ??
                            "Nenhuma periodização publicada"}
                        </p>
                      </div>
                      {data.periodization && (
                        <span className="rounded-full bg-[#edf2e5] px-3 py-2 text-[9px] font-extrabold text-[#647b4d]">
                          SEMANA {data.periodization.currentWeek} /{" "}
                          {data.periodization.totalWeeks || "—"}
                        </span>
                      )}
                    </div>
                    <section className="rounded-[24px] border border-[#e7e9e1] bg-white p-5 sm:p-6">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[9px] font-extrabold uppercase tracking-[.14em] text-[#899184]">
                            Agenda
                          </p>
                          <h2 className="mt-1 text-lg font-extrabold">
                            Calendário de treinos
                          </h2>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              setVisibleMonth(
                                new Date(
                                  visibleMonth.getFullYear(),
                                  visibleMonth.getMonth() - 1,
                                  1,
                                ),
                              )
                            }
                            aria-label="Mês anterior"
                            className="grid h-9 w-9 place-items-center rounded-full bg-[#f3f4ef]"
                          >
                            <BsChevronLeft />
                          </button>
                          <span className="min-w-[130px] text-center text-[11px] font-extrabold capitalize">
                            {monthNames[visibleMonth.getMonth()]}{" "}
                            {visibleMonth.getFullYear()}
                          </span>
                          <button
                            onClick={() =>
                              setVisibleMonth(
                                new Date(
                                  visibleMonth.getFullYear(),
                                  visibleMonth.getMonth() + 1,
                                  1,
                                ),
                              )
                            }
                            aria-label="Próximo mês"
                            className="grid h-9 w-9 place-items-center rounded-full bg-[#f3f4ef]"
                          >
                            <BsChevronRight />
                          </button>
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-7 gap-1">
                        {weekDays.map((day) => (
                          <span
                            key={day}
                            className="py-2 text-center text-[8px] font-extrabold text-[#9aa095]"
                          >
                            {day}
                          </span>
                        ))}
                        {monthGrid(visibleMonth).map((date) => {
                          const key = dateKey(date);
                          const day = data.schedule.find(
                            (item) => item.date === key,
                          );
                          const done = Boolean(
                            day?.workouts.length &&
                            day.workouts.every((workout) =>
                              completedKeys.has(`${workout.id}:${key}`),
                            ),
                          );
                          const selected = key === selectedDate;
                          const inMonth =
                            date.getMonth() === visibleMonth.getMonth();
                          return (
                            <button
                              key={key}
                              onClick={() => setSelectedDate(key)}
                              className={`relative grid aspect-square place-items-center rounded-xl text-[11px] font-bold transition ${selected ? "bg-[#1b2920] text-white" : key === today ? "border border-[#91a87a] bg-[#edf2e5] text-[#536a43]" : "text-[#4b574a] hover:bg-[#f3f5ef]"} ${!inMonth ? "opacity-25" : ""}`}
                            >
                              {date.getDate()}
                              {day?.workouts.length ? (
                                <span
                                  className={`absolute bottom-1.5 h-1 w-1 rounded-full ${selected ? "bg-[#c8ef73]" : done ? "bg-[#7b9b5d]" : "bg-[#b2bf9d]"}`}
                                />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-4 rounded-2xl bg-[#f5f6f1] p-4">
                        <p className="text-[9px] font-extrabold uppercase tracking-[.12em] text-[#889182]">
                          Dia selecionado
                        </p>
                        <h3 className="mt-1 text-sm font-extrabold">
                          {formatDate(selectedDate)}
                        </h3>
                        {selectedDay?.workouts.length ? (
                          selectedDay.workouts.map((workout) => (
                            <button
                              key={workout.id}
                              onClick={() => setSelectedWorkoutId(workout.id)}
                              className="mt-3 flex w-full items-center gap-3 rounded-xl border border-[#e7e9e1] bg-white p-3 text-left"
                            >
                              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#edf2e5] text-[#637a4e]">
                                <BsActivity />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-[11px] font-extrabold">
                                  {workout.name}
                                </span>
                                <span className="mt-1 block text-[9px] text-[#8a9287]">
                                  {completedKeys.has(
                                    `${workout.id}:${selectedDate}`,
                                  )
                                    ? "Concluído"
                                    : "Prescrito"}{" "}
                                  · {workout.exercises.length} exercícios
                                </span>
                              </span>
                              <BsChevronRight className="text-[#929b8d]" />
                            </button>
                          ))
                        ) : (
                          <p className="mt-3 text-[10px] text-[#879084]">
                            Nenhum treino programado para este dia.
                          </p>
                        )}
                        <div className="mt-4 border-t border-[#e3e7dc] pt-3">
                          <label className="block text-[10px] font-bold">
                            Nota pessoal do dia{" "}
                            <span className="font-normal text-[#8c9587]">
                              · somente neste navegador
                            </span>
                            <textarea
                              value={noteDraft}
                              onChange={(event) =>
                                setNoteDraft(event.target.value)
                              }
                              maxLength={500}
                              rows={2}
                              placeholder="Ex.: observar desconforto, ajustar horário..."
                              className="mt-2 w-full resize-y rounded-xl border border-[#e4e8df] bg-white p-3 text-[11px] outline-none focus:border-[#9aae85]"
                            />
                          </label>
                          <button
                            onClick={saveDayNote}
                            className="mt-2 rounded-lg bg-[#1b2920] px-4 py-2 text-[9px] font-extrabold text-white"
                          >
                            Salvar nota
                          </button>
                        </div>
                      </div>
                    </section>
                    <section className="mt-6">
                      <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-lg font-extrabold">
                          Fichas publicadas
                        </h2>
                        <span className="text-[10px] text-[#879084]">
                          {data.workouts.length} sessões
                        </span>
                      </div>
                      <div className="grid gap-3 md:grid-cols-2">
                        {data.workouts.map((workout) => (
                          <button
                            key={workout.id}
                            onClick={() => setSelectedWorkoutId(workout.id)}
                            className="rounded-[22px] border border-[#e7e9e1] bg-white p-5 text-left shadow-[0_8px_28px_rgba(25,37,27,.035)] transition hover:-translate-y-0.5 hover:shadow-lg"
                          >
                            <div className="flex items-center justify-between">
                              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#edf2e5] text-[#61764d]">
                                <BsActivity />
                              </span>
                              <BsChevronRight className="text-[#9ba397]" />
                            </div>
                            <h3 className="mt-4 text-sm font-extrabold">
                              {workout.name}
                            </h3>
                            <p className="mt-1 text-[10px] text-[#858e82]">
                              {workout.focus}
                            </p>
                            <div className="mt-4 flex gap-4 text-[9px] font-semibold text-[#727d70]">
                              <span>{workout.exercises.length} exercícios</span>
                              <span>
                                {workout.duration
                                  ? `~${workout.duration} min`
                                  : "Duração não estimada"}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </section>
                  </>
                )}
                <section className="mt-7">
                  <h2 className="mb-3 text-lg font-extrabold">
                    Histórico recente
                  </h2>
                  {completedSessions
                    .slice(-8)
                    .reverse()
                    .map((item) => (
                      <div
                        key={item.id}
                        className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-[#e7e9e1] bg-white p-4"
                      >
                        <div>
                          <p className="text-[11px] font-extrabold">
                            {data.workouts.find(
                              (workout) => workout.id === item.treinoId,
                            )?.name ?? "Treino concluído"}
                          </p>
                          <p className="mt-1 text-[9px] text-[#879084]">
                            {new Date(item.data).toLocaleDateString("pt-BR")} ·{" "}
                            {item.duracaoSegundos
                              ? `${Math.round(item.duracaoSegundos / 60)} min`
                              : "Duração não registrada"}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#edf2e5] px-3 py-1.5 text-[9px] font-extrabold text-[#63794e]">
                          Concluído
                        </span>
                      </div>
                    ))}
                  {completedSessions.length === 0 && (
                    <p className="rounded-xl border border-dashed border-[#dfe4d8] p-5 text-center text-xs text-[#8c9589]">
                      Seu histórico aparecerá aqui depois da primeira sessão
                      sincronizada.
                    </p>
                  )}
                </section>
              </>
            )}

            {tab === "evolucao" && (
              <>
                <PanelTitle
                  eyebrow="Acompanhamento"
                  title="Sua evolução"
                  description="Acompanhe avaliações físicas, histórico de força, volume e consistência com base nos registros reais da sua conta."
                />
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Metric
                    label="Peso atual"
                    value={
                      latestWeight?.peso != null
                        ? `${latestWeight.peso.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg`
                        : "—"
                    }
                    detail={
                      latestWeight
                        ? formatDate(latestWeight.realizadaEm)
                        : "Sem avaliação"
                    }
                    icon={BsActivity}
                  />
                  <Metric
                    label="Variação no período"
                    value={
                      weightChange !== null
                        ? `${weightChange > 0 ? "+" : ""}${weightChange.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg`
                        : "—"
                    }
                    detail="Primeira x última avaliação"
                    icon={
                      weightChange !== null && weightChange > 0
                        ? BsArrowUpRight
                        : BsArrowDownRight
                    }
                    tone="sand"
                  />
                  <Metric
                    label="Treinos concluídos"
                    value={String(completedSessions.length)}
                    detail="Sessões registradas"
                    icon={BsCheck2Circle}
                  />
                  <Metric
                    label="Avaliações"
                    value={String(data.evaluations.length)}
                    detail="Histórico disponível"
                    icon={BsClipboard2Pulse}
                    tone="dark"
                  />
                </div>
                <div className="mt-6 grid gap-5 xl:grid-cols-[1.3fr_.7fr]">
                  <section className="rounded-[24px] border border-[#e7e9e1] bg-white p-5 sm:p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[9px] font-extrabold uppercase tracking-[.14em] text-[#879083]">
                          Composição corporal
                        </p>
                        <h2 className="mt-1 text-lg font-extrabold">
                          Histórico de peso
                        </h2>
                      </div>
                      <span className="rounded-full bg-[#edf2e5] px-3 py-1.5 text-[9px] font-extrabold text-[#657c50]">
                        {weightHistory.length} registros
                      </span>
                    </div>
                    {weightHistory.length > 1 ? (
                      <div className="mt-5 h-[270px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={weightHistory.map((item) => ({
                              date: new Date(
                                item.realizadaEm,
                              ).toLocaleDateString("pt-BR", {
                                month: "short",
                                year: "2-digit",
                              }),
                              peso: item.peso,
                            }))}
                          >
                            <defs>
                              <linearGradient
                                id="weightFill"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                              >
                                <stop
                                  offset="0%"
                                  stopColor="#9bb77b"
                                  stopOpacity={0.3}
                                />
                                <stop
                                  offset="100%"
                                  stopColor="#9bb77b"
                                  stopOpacity={0}
                                />
                              </linearGradient>
                            </defs>
                            <CartesianGrid stroke="#edf0e9" vertical={false} />
                            <XAxis
                              dataKey="date"
                              tick={{ fontSize: 10, fill: "#899184" }}
                              axisLine={false}
                              tickLine={false}
                            />
                            <YAxis
                              domain={["dataMin - 2", "dataMax + 2"]}
                              tick={{ fontSize: 10, fill: "#899184" }}
                              axisLine={false}
                              tickLine={false}
                            />
                            <Tooltip />
                            <Area
                              type="monotone"
                              dataKey="peso"
                              name="Peso (kg)"
                              stroke="#718b5c"
                              strokeWidth={3}
                              fill="url(#weightFill)"
                              connectNulls
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <div className="grid h-[230px] place-items-center text-center">
                        <div>
                          <BsGraphUp className="mx-auto text-2xl text-[#aab49f]" />
                          <p className="mt-3 text-xs font-bold">
                            Ainda não há dados suficientes
                          </p>
                          <p className="mt-1 text-[10px] text-[#8a9287]">
                            Com duas ou mais avaliações, a tendência aparecerá
                            aqui.
                          </p>
                        </div>
                      </div>
                    )}
                  </section>
                  <section className="rounded-[24px] border border-[#e7e9e1] bg-white p-5 sm:p-6">
                    <p className="text-[9px] font-extrabold uppercase tracking-[.14em] text-[#879083]">
                      Avaliações
                    </p>
                    <h2 className="mt-1 text-lg font-extrabold">
                      Últimos registros
                    </h2>
                    <div className="mt-4 space-y-3">
                      {[...data.evaluations]
                        .reverse()
                        .slice(0, 6)
                        .map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 border-b border-[#f0f1ed] pb-3 last:border-0"
                          >
                            <div>
                              <p className="text-[11px] font-extrabold">
                                Avaliação #{item.numero}
                              </p>
                              <p className="mt-1 text-[9px] text-[#879084]">
                                {formatDate(item.realizadaEm)}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-[12px] font-black">
                                {item.peso != null
                                  ? `${item.peso.toLocaleString("pt-BR")} kg`
                                  : "—"}
                              </p>
                              <p className="mt-1 text-[9px] text-[#879084]">
                                {item.percentualGordura != null
                                  ? `${item.percentualGordura}% gordura`
                                  : "Sem percentual"}
                              </p>
                            </div>
                          </div>
                        ))}
                      {data.evaluations.length === 0 && (
                        <p className="py-8 text-center text-[10px] text-[#879084]">
                          Nenhuma avaliação registrada ainda.
                        </p>
                      )}
                    </div>
                  </section>
                </div>
                <section className="mt-6 rounded-[24px] border border-[#e7e9e1] bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[9px] font-extrabold uppercase tracking-[.14em] text-[#879083]">
                        Agenda de avaliações
                      </p>
                      <h2 className="mt-1 text-lg font-extrabold">
                        Histórico e próximas atualizações
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setAssessmentMonth(
                            (current) =>
                              new Date(
                                current.getFullYear(),
                                current.getMonth() - 1,
                                1,
                              ),
                          )
                        }
                        aria-label="Mês anterior"
                        className="grid h-9 w-9 place-items-center rounded-full bg-[#f3f4ef]"
                      >
                        <BsChevronLeft />
                      </button>
                      <span className="min-w-[125px] text-center text-[10px] font-extrabold capitalize">
                        {monthNames[assessmentMonth.getMonth()]}{" "}
                        {assessmentMonth.getFullYear()}
                      </span>
                      <button
                        onClick={() =>
                          setAssessmentMonth(
                            (current) =>
                              new Date(
                                current.getFullYear(),
                                current.getMonth() + 1,
                                1,
                              ),
                          )
                        }
                        aria-label="Próximo mês"
                        className="grid h-9 w-9 place-items-center rounded-full bg-[#f3f4ef]"
                      >
                        <BsChevronRight />
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-7 gap-1">
                    {weekDays.map((day) => (
                      <span
                        key={day}
                        className="py-2 text-center text-[8px] font-extrabold text-[#9aa095]"
                      >
                        {day}
                      </span>
                    ))}
                    {monthGrid(assessmentMonth).map((day) => {
                      const key = dateKey(day);
                      const events = data.assessmentAgenda.filter(
                        (item) =>
                          (item.dataAgendada ?? item.dataDesejada).slice(
                            0,
                            10,
                          ) === key,
                      );
                      const selected = assessmentDate === key;
                      const inMonth =
                        day.getMonth() === assessmentMonth.getMonth();
                      return (
                        <button
                          key={key}
                          onClick={() => setAssessmentDate(key)}
                          className={`relative grid aspect-square place-items-center rounded-xl text-[10px] font-bold ${selected ? "bg-[#1b2920] text-white" : key === today ? "border border-[#91a87a] bg-[#edf2e5] text-[#536a43]" : "text-[#4b574a] hover:bg-[#f3f5ef]"} ${!inMonth ? "opacity-25" : ""}`}
                        >
                          {day.getDate()}
                          {events.length > 0 && (
                            <span
                              className={`absolute bottom-1.5 h-1 w-1 rounded-full ${selected ? "bg-[#c8ef73]" : events.some((item) => item.status === "AGENDADA") ? "bg-[#7b9b5d]" : "bg-[#d39a45]"}`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-4 rounded-2xl bg-[#f5f6f1] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px] font-extrabold">
                        {formatDate(assessmentDate)}
                      </p>
                      <span className="text-[9px] text-[#879084]">
                        {selectedAssessmentEvents.length} registro(s)
                      </span>
                    </div>
                    {selectedAssessmentEvents.map((item) => (
                      <div
                        key={item.id}
                        className="mt-3 border-t border-[#e4e8df] pt-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[10px] font-extrabold">
                            {item.status === "AGENDADA"
                              ? "Avaliação agendada"
                              : item.status === "RECUSADA"
                                ? "Solicitação recusada"
                                : item.status === "CANCELADA"
                                  ? "Solicitação cancelada"
                                  : "Solicitação em análise"}
                          </p>
                          <div className="flex items-center gap-2">
                            {item.urgente && (
                              <span className="rounded-full bg-[#f9e9e3] px-2 py-1 text-[8px] font-extrabold text-[#a65b45]">
                                URGENTE
                              </span>
                            )}
                            <span className="rounded-full bg-white px-2 py-1 text-[8px] font-bold text-[#687564]">
                              {item.status}
                            </span>
                          </div>
                        </div>
                        {item.motivo && (
                          <p className="mt-1 text-[9px] leading-4 text-[#7b8578]">
                            {item.motivo}
                          </p>
                        )}
                        <p className="mt-1 text-[8px] text-[#92998f]">
                          Solicitada em{" "}
                          {new Date(item.criadaEm).toLocaleDateString("pt-BR")}
                          {item.analisadaPorNome
                            ? ` · Analisada por ${item.analisadaPorNome}`
                            : ""}
                        </p>
                      </div>
                    ))}
                    {selectedAssessmentEvents.length === 0 && (
                      <p className="py-3 text-[9px] text-[#879084]">
                        Nenhuma avaliação ou solicitação nesta data.
                      </p>
                    )}
                  </div>
                  {pendingAssessment ? (
                    <div className="mt-4 rounded-xl border border-[#ebd9b8] bg-[#fbf5e9] p-3 text-[9px] leading-4 text-[#8d7651]">
                      Você já tem uma solicitação em análise. Aguarde o retorno
                      da equipe antes de enviar outra.
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setAssessmentDate(
                          assessmentDate < today ? today : assessmentDate,
                        );
                        setAssessmentOpen(true);
                      }}
                      disabled={assessmentDate < today}
                      className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-[#1b2920] text-[10px] font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Solicitar nova avaliação
                    </button>
                  )}
                  {requestAssessment.isError && (
                    <p role="alert" className="mt-3 text-[10px] text-[#a45f4d]">
                      {requestAssessment.error.message}
                    </p>
                  )}
                </section>
                <section className="mt-6 rounded-[24px] border border-[#e7e9e1] bg-white p-5 sm:p-6">
                  <p className="text-[9px] font-extrabold uppercase tracking-[.14em] text-[#879083]">
                    Desempenho
                  </p>
                  <h2 className="mt-1 text-lg font-extrabold">
                    Evolução de força
                  </h2>
                  {strengthByExercise.length ? (
                    <div className="mt-4 space-y-3">
                      {strengthByExercise.map((item) => (
                        <div
                          key={item.name}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f6f7f3] p-3"
                        >
                          <div>
                            <p className="text-[11px] font-bold">{item.name}</p>
                            <p className="mt-1 text-[9px] text-[#879084]">
                              Último registro · {formatDate(item.date)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-[12px] font-extrabold">
                              {item.latest.toLocaleString("pt-BR")} kg
                            </p>
                            <p
                              className={`mt-1 text-[9px] font-bold ${item.change >= 0 ? "text-[#66804f]" : "text-[#a76552]"}`}
                            >
                              {item.change > 0 ? "+" : ""}
                              {item.change.toFixed(0)}% desde o primeiro
                              registro
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 rounded-xl border border-dashed border-[#dfe4d8] p-5 text-center text-[10px] text-[#879084]">
                      A evolução de força será exibida quando houver séries
                      concluídas com carga registrada.
                    </p>
                  )}
                </section>
                {activeCycle && nextCycleMonth && (
                  <section className="mt-6 rounded-[24px] border border-[#e7e9e1] bg-white p-5 sm:p-6">
                    <p className="text-[9px] font-extrabold uppercase tracking-[.14em] text-[#879083]">
                      Volume de treino
                    </p>
                    <h2 className="mt-1 text-lg font-extrabold">
                      {activeCycle.treinoNome}
                    </h2>
                    <p className="mt-1 text-[10px] text-[#879084]">
                      Referência: {activeCycle.referenciaSeries} séries · Início{" "}
                      {formatDate(activeCycle.dataInicio)}
                    </p>
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        const value = Number(volumeInput);
                        if (
                          Number.isInteger(value) &&
                          value >= 0 &&
                          value <= 1000
                        )
                          registerVolume.mutate({
                            cycleId: activeCycle.id,
                            month: nextCycleMonth.mesCiclo,
                            sets: value,
                            note: volumeNote,
                          });
                      }}
                      className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
                    >
                      <label className="text-[9px] font-bold text-[#697466]">
                        Séries no mês {nextCycleMonth.mesCiclo}
                        <input
                          required
                          type="number"
                          min={0}
                          max={1000}
                          value={volumeInput}
                          onChange={(event) =>
                            setVolumeInput(event.target.value)
                          }
                          placeholder={`Referência ${activeCycle.referenciaSeries}`}
                          className="mt-1 h-11 w-full rounded-lg border border-[#e2e7dc] bg-[#f8f9f5] px-3 text-xs outline-none focus:border-[#8da477]"
                        />
                      </label>
                      <label className="text-[9px] font-bold text-[#697466]">
                        Observação (opcional)
                        <input
                          value={volumeNote}
                          onChange={(event) =>
                            setVolumeNote(event.target.value)
                          }
                          maxLength={500}
                          className="mt-1 h-11 w-full rounded-lg border border-[#e2e7dc] bg-[#f8f9f5] px-3 text-xs outline-none focus:border-[#8da477]"
                        />
                      </label>
                      <button
                        disabled={registerVolume.isPending || !volumeInput}
                        className="self-end rounded-lg bg-[#1b2920] px-5 py-3 text-[10px] font-extrabold text-white disabled:opacity-40"
                      >
                        {registerVolume.isPending
                          ? "Salvando…"
                          : "Registrar mês"}
                      </button>
                    </form>
                    {registerVolume.isError && (
                      <p
                        role="alert"
                        className="mt-3 text-[10px] text-[#a45f4d]"
                      >
                        {registerVolume.error.message}
                      </p>
                    )}
                  </section>
                )}
                <section className="mt-6 overflow-hidden rounded-[24px] bg-[#1b2920] p-6 text-white">
                  <span className="rounded-full bg-[#c8ef73] px-3 py-1 text-[9px] font-black text-[#17231b]">
                    EM BREVE · ML
                  </span>
                  <h2 className="mt-4 text-xl font-black">
                    Projeção inteligente
                  </h2>
                  <p className="mt-2 max-w-2xl text-[11px] leading-5 text-white/60">
                    Estamos preparando modelos de Machine Learning para estimar
                    tendências com base no histórico de avaliações, cargas,
                    repetições, volume e consistência. Nenhuma previsão é
                    exibida antes de o modelo ser implementado e validado.
                  </p>
                </section>
              </>
            )}

            {tab === "musculos" && (
              <>
                <PanelTitle
                  eyebrow="Análise corporal"
                  title="Mapa muscular"
                  description="Explore o modelo anatômico 3D e veja como a prescrição distribui as séries por grupo muscular ao longo do mês."
                />
                <section className="rounded-[26px] border border-[#e7e9e1] bg-white p-5 shadow-[0_8px_28px_rgba(25,37,27,.04)] sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[9px] font-extrabold uppercase tracking-[.15em] text-[#899184]">
                        Modelo anatômico
                      </p>
                      <h2 className="mt-1 text-lg font-extrabold">
                        Selecione uma região
                      </h2>
                    </div>
                    <div className="flex rounded-full bg-[#f1f3ed] p-1">
                      {(["male", "female"] as const).map((sex) => (
                        <button
                          key={sex}
                          onClick={() => setAnatomySex(sex)}
                          className={`rounded-full px-4 py-2 text-[9px] font-extrabold ${anatomySex === sex ? "bg-[#1b2920] text-white" : "text-[#7e887b]"}`}
                        >
                          {sex === "male" ? "Masculino" : "Feminino"}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4">
                    <Anatomia3DViewer
                      sex={anatomySex}
                      selectedMuscleId={selectedMuscleId}
                      onMuscleSelected={setSelectedMuscleId}
                    />
                  </div>
                  <div className="mt-5 grid gap-5 lg:grid-cols-[220px_1fr]">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
                      {MUSCLE_GROUPS.map((muscle) => (
                        <button
                          key={muscle.id}
                          onClick={() => setSelectedMuscleId(muscle.id)}
                          className={`rounded-xl border px-3 py-3 text-left transition ${selectedMuscleId === muscle.id ? "border-[#477bc8] bg-[#eaf2ff] text-[#2866b5]" : "border-[#e7e9e1] bg-[#fafbf8] text-[#344034] hover:border-[#cbd5c3]"}`}
                        >
                          <span className="block text-[10px] font-extrabold">
                            {muscle.name}
                          </span>
                          <span className="mt-1 block text-[8px] opacity-60">
                            {muscle.region}
                          </span>
                        </button>
                      ))}
                    </div>
                    <div>
                      <div className="rounded-2xl bg-[#1b2920] p-5 text-white">
                        <div className="flex items-center justify-between gap-3">
                          <span className="rounded-full bg-[#c8ef73] px-3 py-1 text-[9px] font-black text-[#17231b]">
                            {selectedMuscle.name}
                          </span>
                          <BsActivity className="text-[#c8ef73]" size={20} />
                        </div>
                        <div className="mt-4 flex items-end justify-between">
                          <div>
                            <p className="text-4xl font-black">
                              {selectedMuscle.sets}
                            </p>
                            <p className="mt-1 text-[10px] text-white/55">
                              séries prescritas no mês
                            </p>
                          </div>
                          <p className="text-xl font-black text-[#c8ef73]">
                            {muscleShare.toFixed(0)}%
                          </p>
                        </div>
                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
                          <div
                            className="h-full rounded-full bg-[#8fb65c]"
                            style={{ width: `${Math.min(100, muscleShare)}%` }}
                          />
                        </div>
                        <p className="mt-3 text-xs font-bold">
                          {muscleFocusLabel}
                        </p>
                        <p className="mt-1 text-[9px] leading-4 text-white/45">
                          Comparação relativa entre grupos identificados na
                          prescrição. Não mede crescimento muscular nem
                          substitui avaliação física.
                        </p>
                      </div>
                      <div className="mt-3 rounded-2xl border border-[#e7e9e1] p-4">
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <h3 className="text-xs font-extrabold">
                            Distribuição da prescrição
                          </h3>
                          <span className="text-[9px] text-[#899184]">
                            {totalMuscleSets} séries
                          </span>
                        </div>
                        {muscleFocus.map((muscle) => (
                          <button
                            key={muscle.id}
                            onClick={() => setSelectedMuscleId(muscle.id)}
                            className="mb-3 block w-full text-left last:mb-0"
                          >
                            <span className="mb-1 flex justify-between gap-2 text-[9px]">
                              <span
                                className={`font-bold ${muscle.id === selectedMuscleId ? "text-[#2866b5]" : "text-[#455144]"}`}
                              >
                                {muscle.name}
                              </span>
                              <span className="text-[#879084]">
                                {muscle.sets} séries · {muscle.exercises}{" "}
                                exercícios
                              </span>
                            </span>
                            <span className="block h-1.5 overflow-hidden rounded-full bg-[#edf0e8]">
                              <span
                                className="block h-full rounded-full bg-[#91aa78]"
                                style={{
                                  width: `${totalMuscleSets ? (muscle.sets / totalMuscleSets) * 100 : 0}%`,
                                }}
                              />
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
                <section className="mt-6">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-extrabold">
                      Treinos do músculo
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setMuscleMonth(
                            (current) =>
                              new Date(
                                current.getFullYear(),
                                current.getMonth() - 1,
                                1,
                              ),
                          )
                        }
                        className="grid h-8 w-8 place-items-center rounded-full bg-white"
                      >
                        <BsChevronLeft />
                      </button>
                      <span className="min-w-[125px] text-center text-[10px] font-extrabold capitalize">
                        {monthNames[muscleMonth.getMonth()]}{" "}
                        {muscleMonth.getFullYear()}
                      </span>
                      <button
                        onClick={() =>
                          setMuscleMonth(
                            (current) =>
                              new Date(
                                current.getFullYear(),
                                current.getMonth() + 1,
                                1,
                              ),
                          )
                        }
                        className="grid h-8 w-8 place-items-center rounded-full bg-white"
                      >
                        <BsChevronRight />
                      </button>
                    </div>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {selectedMuscleSessions.map(
                      ({ date, workout, completed }) => {
                        const exercises = workout.exercises.filter(
                          (exercise) =>
                            findMuscleGroup(exercise.muscle)?.id ===
                              selectedMuscleId ||
                            findMuscleGroup(exercise.name)?.id ===
                              selectedMuscleId,
                        );
                        return (
                          <article
                            key={`${date}-${workout.id}`}
                            className="rounded-2xl border border-[#e7e9e1] bg-white p-4"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] font-bold text-[#899184]">
                                {formatDate(date)}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-1 text-[8px] font-extrabold ${completed ? "bg-[#edf2e5] text-[#647b4d]" : "bg-[#f5efe4] text-[#987746]"}`}
                              >
                                {completed ? "Concluído" : "Prescrito"}
                              </span>
                            </div>
                            <h3 className="mt-3 text-sm font-extrabold">
                              {workout.name}
                            </h3>
                            <p className="mt-1 text-[9px] text-[#879084]">
                              {exercises.length} exercícios ·{" "}
                              {exercises.reduce(
                                (sum, item) => sum + item.sets,
                                0,
                              )}{" "}
                              séries destinadas
                            </p>
                            <p className="mt-3 text-[10px] leading-5 text-[#667163]">
                              {exercises.map((item) => item.name).join(" · ")}
                            </p>
                          </article>
                        );
                      },
                    )}
                    {selectedMuscleSessions.length === 0 && (
                      <p className="rounded-2xl border border-dashed border-[#dfe4d8] p-7 text-center text-xs text-[#879084]">
                        Nenhum treino deste grupo muscular na agenda disponível
                        para este mês.
                      </p>
                    )}
                  </div>
                </section>
                {unknownMuscleExercises > 0 && (
                  <p className="mt-4 rounded-xl bg-[#fff7e9] p-3 text-[10px] leading-5 text-[#8b652f]">
                    <BsInfoCircle className="mr-2 inline" />{" "}
                    {unknownMuscleExercises} exercício(s) não puderam ser
                    associados a um grupo muscular; o resultado pode ficar
                    incompleto até o catálogo ser atualizado.
                  </p>
                )}
                <section className="mt-6 rounded-[22px] border border-dashed border-[#cbd6c1] bg-[#f8faf5] p-5">
                  <span className="rounded-full bg-[#e9f0df] px-3 py-1 text-[9px] font-black text-[#657d4e]">
                    PREPARAÇÃO PARA ML
                  </span>
                  <h2 className="mt-3 text-base font-extrabold">
                    Evolução muscular futura
                  </h2>
                  <p className="mt-2 text-[10px] leading-5 text-[#7c8677]">
                    Esta área ficará reservada para modelos de Machine Learning.
                    A estimativa individual só será exibida depois que a rede
                    neural for treinada e validada com histórico suficiente.
                  </p>
                </section>
              </>
            )}

            {tab === "perfil" && (
              <>
                <PanelTitle
                  eyebrow="Sua conta"
                  title="Perfil e equipe"
                  description="Seus dados, os profissionais que acompanham você e os canais de comunicação."
                />
                <section className="flex flex-wrap items-center gap-4 rounded-[24px] border border-[#e7e9e1] bg-white p-5 sm:p-7">
                  <span className="grid h-16 w-16 place-items-center rounded-[20px] bg-[#1b2920] text-lg font-black text-[#c8ef73]">
                    {initials(name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-extrabold">{name}</h2>
                    <p className="mt-1 text-xs text-[#7d877a]">{user?.email}</p>
                    <span className="mt-2 inline-flex rounded-full bg-[#edf2e5] px-3 py-1 text-[8px] font-extrabold text-[#63794e]">
                      CADASTRO APROVADO
                    </span>
                  </div>
                  <span className="rounded-xl bg-[#f3f5ef] p-3 text-[#667b54]">
                    <BsShieldCheck size={22} />
                  </span>
                </section>
                <section className="mt-6 grid gap-5 xl:grid-cols-2">
                  <div className="rounded-[24px] border border-[#e7e9e1] bg-white p-5">
                    <p className="text-[9px] font-extrabold uppercase tracking-[.15em] text-[#879084]">
                      Equipe de acompanhamento
                    </p>
                    <h2 className="mt-1 text-base font-extrabold">
                      Profissionais disponíveis
                    </h2>
                    <div className="mt-4 space-y-2">
                      {data.personals.map((personal) => (
                        <div
                          key={personal.outroUsuarioId}
                          className="flex items-center gap-3 rounded-xl bg-[#f5f6f1] p-3"
                        >
                          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#1b2920] text-[9px] font-black text-[#c8ef73]">
                            {initials(personal.outroUsuarioNome)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11px] font-extrabold">
                              {personal.outroUsuarioNome}
                            </p>
                            <p className="mt-1 text-[9px] text-[#879084]">
                              Profissional da equipe
                            </p>
                          </div>
                          {personal.naoLidas > 0 && (
                            <span className="rounded-full bg-[#e7efdb] px-2 py-1 text-[8px] font-black text-[#657c50]">
                              {personal.naoLidas} novas
                            </span>
                          )}
                        </div>
                      ))}
                      {data.personals.length === 0 && (
                        <p className="py-6 text-center text-[10px] text-[#879084]">
                          Os profissionais ativos da equipe aparecerão aqui.
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="rounded-[24px] border border-[#e7e9e1] bg-white p-5">
                    <p className="text-[9px] font-extrabold uppercase tracking-[.15em] text-[#879084]">
                      Origem do convite
                    </p>
                    <h2 className="mt-1 text-base font-extrabold">
                      Quem convidou você
                    </h2>
                    <div className="mt-4 rounded-xl bg-[#f5f6f1] p-4">
                      <p className="text-[8px] font-extrabold uppercase text-[#8a9386]">
                        Profissional de origem
                      </p>
                      <p className="mt-1 text-sm font-extrabold">
                        {user?.convidadoPorPersonalNome ?? "Não informado"}
                      </p>
                      <p className="mt-3 text-[9px] font-bold text-[#899184]">
                        Telefone de contato
                      </p>
                      <p className="mt-1 text-xs font-semibold">
                        {user?.convidadoPorPersonalTelefone ?? "Não informado"}
                      </p>
                    </div>
                    <p className="mt-3 text-[9px] leading-5 text-[#879084]">
                      A origem do convite é informativa. Toda a equipe ativa
                      pode acompanhar você.
                    </p>
                  </div>
                </section>
                <section className="mt-6 grid gap-3 sm:grid-cols-2">
                  <button
                    onClick={openWhatsApp}
                    disabled={!whatsappGroupUrl}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#1b2920] px-5 py-4 text-[10px] font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <BsWhatsapp size={16} />{" "}
                    {whatsappGroupUrl
                      ? "Entrar no grupo de WhatsApp"
                      : "WhatsApp · link não configurado"}
                  </button>
                  {mobileAppUrl ? (
                    <a
                      href={mobileAppUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center gap-2 rounded-xl bg-[#c8ef73] px-5 py-4 text-[10px] font-extrabold text-[#17231b]"
                    >
                      Baixar aplicativo mobile ↗
                    </a>
                  ) : (
                    <span className="rounded-xl bg-[#e9ece4] px-5 py-4 text-center text-[10px] font-bold text-[#879084]">
                      Link do app não configurado
                    </span>
                  )}
                </section>
                <section className="mt-6 overflow-hidden rounded-[24px] bg-[#1b2920] p-5 text-white">
                  <p className="text-[9px] font-extrabold uppercase tracking-[.15em] text-[#c8ef73]">
                    Comunicação direta
                  </p>
                  <h2 className="mt-1 text-lg font-extrabold">
                    Converse com a equipe
                  </h2>
                  <p className="mt-1 text-[10px] leading-5 text-white/55">
                    Mensagens privadas e acompanhamento em um único lugar.
                  </p>
                  <div className="mt-4 [--surface:#171c19] [--surface-secondary:#121714] [--surface-tertiary:#252d28] [--input-bg:#121714] [--text-primary:#f5f7f5] [--text-secondary:#c1c9c2] [--text-muted:#7f8a81] [--border:rgba(255,255,255,.1)] [--accent:#6ee7a8] [--accent-soft:rgba(110,231,168,.12)] [--accent-text:#9af0c0] [--on-accent:#102019] [--accent-hover:#8af0b8] [--success:#6ee7a8] [--success-soft:rgba(110,231,168,.12)] [--danger:#fda4af] [--danger-soft:rgba(244,63,94,.12)]">
                    <ChatAlunoConversa modo="aluno" />
                  </div>
                </section>
                <section className="mt-6 rounded-[24px] bg-[#1b2920] p-5 text-white">
                  <FeedbackAlunoPortal />
                </section>
                <button
                  onClick={() =>
                    void logout()
                      .catch(() => undefined)
                      .then(() => navigate("/register", { replace: true }))
                  }
                  className="mt-6 rounded-xl border border-[#e1d6cf] bg-white px-5 py-3 text-[10px] font-extrabold text-[#98604e]"
                >
                  Sair da conta
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {showInstallNotice && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#101711]/65 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget)
              setShowInstallNotice(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-title"
            className="w-full max-w-md rounded-[26px] bg-white p-6 shadow-2xl"
          >
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#edf2e5] text-[#61764d]">
              <BsActivity size={22} />
            </div>
            <h2 id="install-title" className="mt-4 text-xl font-black">
              Para iniciar, use o aplicativo mobile
            </h2>
            <p className="mt-2 text-xs leading-6 text-[#778176]">
              O portal web permite consultar sua ficha, agenda e resultados.
              Para executar o treino com marcação de séries, descanso,
              cronômetro e salvamento da sessão, recomendamos instalar o
              aplicativo.
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              {mobileAppUrl ? (
                <a
                  href={mobileAppUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-1 items-center justify-center rounded-xl bg-[#1b2920] px-4 py-3 text-[10px] font-extrabold text-white"
                >
                  Baixar aplicativo ↗
                </a>
              ) : (
                <span className="flex-1 rounded-xl bg-[#eef0ea] px-4 py-3 text-center text-[9px] font-bold text-[#879084]">
                  Link de instalação não configurado
                </span>
              )}
              <button
                onClick={() => setShowInstallNotice(false)}
                className="rounded-xl border border-[#e5e8e0] px-4 py-3 text-[10px] font-bold text-[#657062]"
              >
                Continuar consultando
              </button>
            </div>
          </section>
        </div>
      )}
      {assessmentOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#101711]/65 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="assessment-request-title"
            className="w-full max-w-lg rounded-[26px] bg-white p-6 shadow-2xl"
          >
            <p className="text-[9px] font-extrabold uppercase tracking-[.16em] text-[#7b8e67]">
              Nova solicitação
            </p>
            <h2
              id="assessment-request-title"
              className="mt-2 text-xl font-black"
            >
              Solicitar avaliação física
            </h2>
            <p className="mt-2 text-[10px] leading-5 text-[#7d877a]">
              A equipe será notificada e poderá confirmar ou sugerir outra data.
            </p>
            <div className="mt-4 rounded-xl bg-[#f3f5ef] p-3 text-[10px] font-bold">
              Data desejada: {formatDate(assessmentDate)}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                requestAssessment.mutate();
              }}
              className="mt-4 space-y-4"
            >
              <label className="block text-[10px] font-bold">
                Motivo (opcional)
                <textarea
                  value={assessmentReason}
                  onChange={(event) => setAssessmentReason(event.target.value)}
                  maxLength={1000}
                  rows={4}
                  placeholder="Conte por que gostaria de realizar uma nova avaliação…"
                  className="mt-2 w-full rounded-xl border border-[#e3e7de] bg-[#f8f9f5] p-3 text-xs outline-none focus:border-[#91a87a]"
                />
              </label>
              <button
                type="button"
                onClick={toggleAssessmentUrgent}
                className={`flex w-full items-center justify-between rounded-xl border p-3 text-left ${assessmentUrgent ? "border-[#e7c6b9] bg-[#fbf0eb]" : "border-[#e7e9e1] bg-white"}`}
              >
                <span>
                  <span className="block text-[10px] font-extrabold">
                    Marcar como urgente
                  </span>
                  <span className="mt-1 block text-[9px] text-[#879084]">
                    Use apenas quando precisar de prioridade na análise.
                  </span>
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-[8px] font-extrabold ${assessmentUrgent ? "bg-[#a65b45] text-white" : "bg-[#edf0e8] text-[#75806f]"}`}
                >
                  {assessmentUrgent ? "URGENTE" : "NORMAL"}
                </span>
              </button>
              {requestAssessment.isError && (
                <p role="alert" className="text-[10px] text-[#a45f4d]">
                  {requestAssessment.error.message}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAssessmentOpen(false)}
                  disabled={requestAssessment.isPending}
                  className="h-11 flex-1 rounded-xl border border-[#e3e7de] text-[10px] font-bold text-[#687465]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={requestAssessment.isPending}
                  className="h-11 flex-1 rounded-xl bg-[#1b2920] text-[10px] font-extrabold text-white disabled:opacity-50"
                >
                  {requestAssessment.isPending
                    ? "Enviando…"
                    : "Enviar solicitação"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
