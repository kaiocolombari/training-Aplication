import { API_BASE_URL, ApiError, apiGet, apiPatch, apiPost } from "./api";

export type ExerciseVariationPlan = {
  id: string;
  name: string;
  sets: number;
  reps: string;
  load: number;
  rir: number;
  rest: string;
  note?: string;
};
export type ExercisePlan = {
  id: string;
  name: string;
  muscle: string;
  sets: number;
  reps: string;
  load: number;
  rir: number;
  rest: string;
  note?: string;
  videoUrl?: string | null;
  videoTitle?: string | null;
  images?: Array<{
    id: string;
    title: string;
    description?: string | null;
    url: string;
    order: number;
  }>;
  steps?: string[];
  prescriptionMissingFields?: string[];
  variations?: ExerciseVariationPlan[];
};
export type WorkoutPlan = {
  id: string;
  name: string;
  kind: "strength" | "cardio";
  subtitle: string;
  day: string;
  duration: number;
  focus: string;
  exercises: ExercisePlan[];
};
export type StudentScheduleDay = {
  id: string;
  date: string;
  dayOfWeek: number;
  workouts: WorkoutPlan[];
};
export type StudentEvaluation = {
  id: string;
  alunoId: string;
  numero: number;
  peso?: number | null;
  altura?: number | null;
  percentualGordura?: number | null;
  realizadaEm: string;
  objetivo?: string | null;
  observacoes?: string | null;
};
export type WorkoutExecution = {
  id: string;
  treinoId: string;
  data: string;
  inicio?: string | null;
  fim?: string | null;
  duracaoSegundos?: number | null;
  exercicios: Array<{
    id: string;
    nome: string;
    musculo?: string | null;
    series: Array<{
      numero: number;
      carga: number;
      repeticoes: number;
      concluida: boolean;
    }>;
  }>;
};
export type VolumeCycle = {
  id: string;
  treinoId: string;
  treinoNome: string;
  dataInicio: string;
  referenciaSeries: number;
  encerrado: boolean;
  exercicios: Array<{ exercicio: string; seriesPlanejadas: number }>;
  meses: Array<{
    mesCiclo: number;
    inicio: string;
    fim: string;
    series?: number | null;
    origem: string;
    diferencaReferencia?: number | null;
    variacaoReferenciaPercentual?: number | null;
    observacao?: string | null;
    podeRegistrar: boolean;
  }>;
};
export type StudentNotification = {
  id: string;
  titulo: string;
  mensagem: string;
  tipo: string;
  criadaEm: string;
  lidaEm?: string | null;
};
export type PersonalConversation = {
  alunoId: string | null;
  outroUsuarioId: string;
  outroUsuarioNome: string;
  outroUsuarioTipo: string;
  conversaId?: string | null;
  ultimaMensagem?: string | null;
  ultimaMensagemEm?: string | null;
  naoLidas: number;
};
export type StudentFeedback = {
  id: string;
  alunoId: string;
  alunoNome: string;
  personalId?: string | null;
  personalNome?: string | null;
  categoria: string;
  nota: number;
  comentario: string;
  status: string;
  respostaEquipe?: string | null;
  criadoEm: string;
};
export type AssessmentScheduleItem = {
  id: string;
  alunoId: string;
  origem: string;
  dataDesejada: string;
  dataAgendada?: string | null;
  motivo?: string | null;
  descricaoAgendamento?: string | null;
  status: string;
  urgente: boolean;
  enviadaEm?: string | null;
  criadaEm: string;
  analisadaEm?: string | null;
  analisadaPorNome?: string | null;
};
export type StudentDashboardData = {
  workouts: WorkoutPlan[];
  schedule: StudentScheduleDay[];
  periodization: {
    name: string;
    currentWeek: number;
    totalWeeks: number;
  } | null;
  evaluations: StudentEvaluation[];
  executions: WorkoutExecution[];
  volumeCycles: VolumeCycle[];
  notifications: StudentNotification[];
  personals: PersonalConversation[];
  feedbacks: StudentFeedback[];
  assessmentAgenda: AssessmentScheduleItem[];
  unavailableSections: string[];
};

type ApiWorkout = {
  id: string;
  alunoId: string;
  nome: string;
  criadoEm?: string | null;
};
type ApiExercise = {
  id: string;
  treinoId: string;
  exercicio: string;
  grupoMuscular?: string | null;
  videoUrl?: string | null;
  videoTitulo?: string | null;
  imagens?: Array<{
    id: string;
    titulo: string;
    descricaoEtapa?: string | null;
    url: string;
    ordem: number;
  }>;
  etapas?: string[];
  ordem?: number | null;
  series?: number | null;
  repeticoes?: number | null;
  intervalo?: number | null;
  carga?: number | null;
  rirMax?: number | null;
  observacoes?: string | null;
  variacoes?: Array<{
    id: string;
    exercicio: string;
    series?: number | null;
    repeticoes?: number | null;
    intervalo?: number | null;
    carga?: number | null;
    rirMax?: number | null;
    observacoes?: string | null;
  }>;
};
type ApiPeriodization = {
  id: string;
  nome?: string | null;
  dataInicio: string;
};
type ApiWeek = { id: string; numero: number };
type ApiDay = { id: string; data: string; diaSemana: number };
type ApiDayWorkout = { treinoId: string; ordem: number };

const EMPTY: StudentDashboardData = {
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

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function dateFromKey(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}
function dayLabel(date: string) {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "short" })
    .format(dateFromKey(date))
    .replace(".", "")
    .toUpperCase();
}
function mapVariation(
  item: NonNullable<ApiExercise["variacoes"]>[number],
  base: ApiExercise,
): ExerciseVariationPlan {
  return {
    id: item.id,
    name: item.exercicio,
    sets: Math.max(0, item.series ?? base.series ?? 0),
    reps:
      (item.repeticoes ?? base.repeticoes)
        ? String(item.repeticoes ?? base.repeticoes)
        : "—",
    load: item.carga ?? base.carga ?? 0,
    rir: item.rirMax ?? base.rirMax ?? 0,
    rest:
      item.intervalo == null
        ? base.intervalo == null
          ? "—"
          : `${base.intervalo} s`
        : `${item.intervalo} s`,
    note: item.observacoes ?? base.observacoes ?? undefined,
  };
}
function mapExercise(item: ApiExercise): ExercisePlan {
  const videoUrl = item.videoUrl
    ? item.videoUrl.startsWith("http")
      ? item.videoUrl
      : `${API_BASE_URL}${item.videoUrl.startsWith("/") ? item.videoUrl : `/${item.videoUrl}`}`
    : null;
  return {
    id: item.id,
    name: item.exercicio,
    muscle: item.grupoMuscular?.trim() || "Grupo muscular não informado",
    sets: Math.max(0, item.series ?? 0),
    reps: item.repeticoes ? String(item.repeticoes) : "—",
    load: item.carga ?? 0,
    rir: item.rirMax ?? 0,
    rest: item.intervalo == null ? "—" : `${item.intervalo} s`,
    note: item.observacoes ?? undefined,
    videoUrl,
    videoTitle: item.videoTitulo ?? null,
    images: (item.imagens ?? [])
      .filter((image) => Boolean(image.url))
      .sort((a, b) => a.ordem - b.ordem)
      .map((image) => ({
        id: image.id,
        title: image.titulo,
        description: image.descricaoEtapa,
        url: image.url.startsWith("http")
          ? image.url
          : `${API_BASE_URL}${image.url.startsWith("/") ? image.url : `/${image.url}`}`,
        order: image.ordem,
      })),
    steps: item.etapas ?? [],
    prescriptionMissingFields: [
      ...(item.series == null ? ["series"] : []),
      ...(item.repeticoes == null ? ["reps"] : []),
      ...(item.carga == null ? ["load"] : []),
      ...(item.rirMax == null ? ["rir"] : []),
      ...(item.intervalo == null ? ["rest"] : []),
    ],
    variations: (item.variacoes ?? []).map((variation) =>
      mapVariation(variation, item),
    ),
  };
}
function estimateMinutes(exercises: ExercisePlan[]) {
  if (
    !exercises.length ||
    exercises.some((exercise) =>
      exercise.prescriptionMissingFields?.some(
        (field) => field === "series" || field === "rest",
      ),
    )
  )
    return 0;
  const seconds = exercises.reduce((total, exercise) => {
    const rest = Number.parseInt(exercise.rest, 10) || 0;
    return total + exercise.sets * 45 + Math.max(0, exercise.sets - 1) * rest;
  }, 0);
  return seconds > 0 ? Math.ceil(seconds / 60) : 0;
}
function mapWorkout(
  record: ApiWorkout,
  exercises: ExercisePlan[],
): WorkoutPlan {
  return {
    id: record.id,
    name: record.nome,
    kind: "strength",
    subtitle: "Prescrição do seu personal",
    day: "",
    duration: estimateMinutes(exercises),
    focus:
      exercises
        .slice(0, 3)
        .map((item) => item.name)
        .join(" · ") || "Treino sem exercícios cadastrados",
    exercises,
  };
}
async function mapConcurrency<T, R>(
  items: T[],
  limit: number,
  mapper: (item: T) => Promise<R>,
) {
  const results = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await mapper(items[index]);
      }
    },
  );
  await Promise.all(workers);
  return results;
}
async function sectionGet<T>(
  endpoint: string,
  fallback: T,
  section: string,
  unavailable: Set<string>,
): Promise<T> {
  try {
    return await apiGet<T>(endpoint);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    )
      throw error;
    unavailable.add(section);
    return fallback;
  }
}

export const portalAlunoService = {
  async dashboard(alunoId: string): Promise<StudentDashboardData> {
    const unavailable = new Set<string>();
    const records = await apiGet<ApiWorkout[]>("/api/treinos");
    const details = await mapConcurrency(records, 4, async (record) => {
      const [exerciseRecords, executions] = await Promise.all([
        apiGet<ApiExercise[]>(`/api/treinos/${record.id}/exercicios`),
        sectionGet<WorkoutExecution[]>(
          `/api/treinos/${record.id}/execucoes`,
          [],
          "execucoes",
          unavailable,
        ),
      ]);
      const exercises = [...exerciseRecords]
        .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
        .map(mapExercise);
      return { record, workout: mapWorkout(record, exercises), executions };
    });
    const [
      periodizations,
      evaluations,
      volumeCycles,
      notifications,
      personals,
      feedbacks,
      assessmentAgenda,
    ] = await Promise.all([
      sectionGet<ApiPeriodization[]>(
        `/api/alunos/${alunoId}/periodizacoes`,
        [],
        "periodizacao",
        unavailable,
      ),
      sectionGet<StudentEvaluation[]>(
        `/api/alunos/${alunoId}/avaliacoes`,
        [],
        "avaliacoes",
        unavailable,
      ),
      sectionGet<VolumeCycle[]>(
        `/api/alunos/${alunoId}/volume-ciclos`,
        [],
        "volume",
        unavailable,
      ),
      sectionGet<StudentNotification[]>(
        "/api/comunicacao/notificacoes",
        [],
        "notificacoes",
        unavailable,
      ),
      sectionGet<PersonalConversation[]>(
        "/api/comunicacao/conversas/personais",
        [],
        "personais",
        unavailable,
      ),
      sectionGet<StudentFeedback[]>(
        "/api/feedback/meus",
        [],
        "feedbacks",
        unavailable,
      ),
      sectionGet<AssessmentScheduleItem[]>(
        "/api/avaliacoes/agenda",
        [],
        "agenda-avaliacoes",
        unavailable,
      ),
    ]);
    const selected = [...periodizations].sort(
      (a, b) =>
        dateFromKey(b.dataInicio).getTime() -
        dateFromKey(a.dataInicio).getTime(),
    )[0];
    let periodization: StudentDashboardData["periodization"] = null;
    let schedule: StudentScheduleDay[] = [];
    if (selected) {
      const weeks = await sectionGet<ApiWeek[]>(
        `/api/periodizacoes/${selected.id}/semanas`,
        [],
        "periodizacao",
        unavailable,
      );
      const currentWeek = Math.max(
        1,
        Math.floor(
          (dateFromKey(dateKey(new Date())).getTime() -
            dateFromKey(selected.dataInicio).getTime()) /
            (7 * 86400000),
        ) + 1,
      );
      const selectedWeek =
        weeks.find((week) => week.numero === currentWeek) ??
        [...weeks].sort(
          (a, b) =>
            Math.abs(a.numero - currentWeek) - Math.abs(b.numero - currentWeek),
        )[0];
      periodization = {
        name: selected.nome?.trim() || "Periodização atual",
        currentWeek: selectedWeek?.numero ?? currentWeek,
        totalWeeks: weeks.length,
      };
      const workoutById = new Map(
        details.map((item) => [item.record.id, item.workout]),
      );
      const weekDays = await mapConcurrency(weeks, 2, async (week) => {
        const days = await sectionGet<ApiDay[]>(
          `/api/periodizacao-semanas/${week.id}/dias`,
          [],
          "periodizacao",
          unavailable,
        );
        return mapConcurrency(days, 4, async (day) => {
          const links = await sectionGet<ApiDayWorkout[]>(
            `/api/periodizacao-dias/${day.id}/treinos`,
            [],
            "periodizacao",
            unavailable,
          );
          return {
            id: day.id,
            date: day.data.slice(0, 10),
            dayOfWeek: day.diaSemana,
            workouts: [...links]
              .sort((a, b) => a.ordem - b.ordem)
              .map((link) => workoutById.get(link.treinoId))
              .filter((item): item is WorkoutPlan => Boolean(item)),
          };
        });
      });
      schedule = weekDays.flat().sort((a, b) => a.date.localeCompare(b.date));
    }
    const workouts = details.map((item) => {
      const scheduled = schedule.find((day) =>
        day.workouts.some((workout) => workout.id === item.record.id),
      );
      return {
        ...item.workout,
        day: scheduled ? dayLabel(scheduled.date) : "",
      };
    });
    return {
      workouts,
      schedule: schedule.map((day) => ({
        ...day,
        workouts: day.workouts.map(
          (workout) =>
            workouts.find((item) => item.id === workout.id) ?? workout,
        ),
      })),
      periodization,
      evaluations: [...evaluations].sort((a, b) =>
        a.realizadaEm.localeCompare(b.realizadaEm),
      ),
      executions: details
        .flatMap((item) => item.executions)
        .sort((a, b) => a.data.localeCompare(b.data)),
      volumeCycles,
      notifications: [...notifications].sort((a, b) =>
        b.criadaEm.localeCompare(a.criadaEm),
      ),
      personals,
      feedbacks: [...feedbacks].sort((a, b) =>
        b.criadoEm.localeCompare(a.criadoEm),
      ),
      assessmentAgenda: [...assessmentAgenda].sort((a, b) =>
        a.dataDesejada.localeCompare(b.dataDesejada),
      ),
      unavailableSections: [...unavailable],
    };
  },
  markNotificationRead: (id: string) =>
    apiPatch<void>(`/api/comunicacao/notificacoes/${id}/lida`),
  requestAssessment: (dataDesejada: string, motivo: string, urgente: boolean) =>
    apiPost<AssessmentScheduleItem>("/api/avaliacoes/solicitacoes", {
      dataDesejada,
      motivo: motivo.trim() || null,
      urgente,
    }),
  registerVolumeMonth: (
    cycleId: string,
    mesCiclo: number,
    seriesInformadas: number,
    observacao: string,
  ) =>
    apiPost<VolumeCycle>(`/api/volume-ciclos/${cycleId}/registros`, {
      mesCiclo,
      seriesInformadas,
      observacao: observacao.trim() || null,
    }),
};
