import { apiPut } from "./api";
import type { WorkoutSubmissionPayload } from "@/context/WorkoutContext";

type SaveExecutionPayload = {
  sessionId: string;
  data: string;
  inicio: string;
  fim: string;
  duracaoSegundos: number;
  duracaoEsperadaMinutos: number;
  tipoTreino: "strength" | "cardio";
  duracaoPlanejadaCardioSegundos: number | null;
  duracaoRealCardioSegundos: number | null;
  statusRegistro: "registrada" | "concluida_sem_registro";
  exercicios: Array<{
    treinoExercicioId: string;
    nome: string;
    musculo: string | null;
    ordem: number;
    seriesPrescritas: number;
    variacaoId: string | null;
    statusDor: "none" | "discomfort" | "pain";
    feedback: string | null;
    series: Array<{
      numero: number;
      carga: number;
      repeticoes: number;
      cargaPrescrita: number | null;
      repeticoesPrescritas: string | null;
      rirPrescrito: number | null;
      rir: number | null;
      descanso: number | null;
      descansoPrescrito: number;
      concluida: boolean;
      usouPrescricao: boolean;
      prescricaoConfirmada: boolean;
    }>;
  }>;
};

function localDateFromIso(value: string) {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export async function submitWorkoutSession(payload: WorkoutSubmissionPayload) {
  const request: SaveExecutionPayload = {
    sessionId: payload.sessionId,
    data: localDateFromIso(payload.finishedAt),
    inicio: payload.startedAt,
    fim: payload.finishedAt,
    duracaoSegundos: payload.durationSeconds,
    duracaoEsperadaMinutos: payload.expectedDurationMinutes,
    tipoTreino: payload.workoutKind,
    duracaoPlanejadaCardioSegundos: payload.cardio?.plannedDurationSeconds ?? null,
    duracaoRealCardioSegundos: payload.cardio?.activityDurationSeconds ?? null,
    statusRegistro: payload.statusRegistro,
    exercicios: payload.exercises.map((exercise, order) => ({
      treinoExercicioId: exercise.exerciseId,
      nome: exercise.name,
      musculo: exercise.muscle === "Grupo muscular não informado" ? null : exercise.muscle,
      ordem: order,
      seriesPrescritas: exercise.seriesPrescritas,
      variacaoId: exercise.variationId,
      statusDor: exercise.painStatus,
      feedback: exercise.feedback.trim() || null,
      series: exercise.sets.map((set) => ({
        numero: set.setNumber,
        carga: set.performed.load ?? 0,
        repeticoes: set.performed.reps ?? 0,
        cargaPrescrita: set.prescribed.load,
        repeticoesPrescritas: set.prescribed.reps,
        rirPrescrito: set.prescribed.rir,
        rir: set.performed.rir ?? (set.performed.usedPrescription ? set.prescribed.rir : null),
        descanso: set.performed.restSeconds,
        descansoPrescrito: set.prescribed.restSeconds,
        concluida: set.completed,
        usouPrescricao: set.performed.usedPrescription,
        prescricaoConfirmada: set.performed.prescriptionConfirmed,
      })),
    })),
  };

  return apiPut(`/api/treinos/${payload.workoutId}/execucoes/atual`, request);
}
