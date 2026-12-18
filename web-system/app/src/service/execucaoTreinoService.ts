import { apiGet } from "./api";

export interface ExecucaoSerieHistorico {
    id: string;
    numero: number;
    carga: number;
    repeticoes: number;
    cargaPrescrita?: number | null;
    repeticoesPrescritas?: string | null;
    rirPrescrito?: number | null;
    rir?: number | null;
    concluida: boolean;
    usouPrescricao: boolean;
    prescricaoConfirmada: boolean;
}

export interface ExecucaoExercicioHistorico {
    id: string;
    treinoExercicioId?: string | null;
    nome: string;
    ordem: number;
    seriesPrescritas: number;
    series: ExecucaoSerieHistorico[];
}

export interface ExecucaoTreinoHistorico {
    id: string;
    sessionId?: string | null;
    treinoId: string;
    data: string;
    inicio?: string | null;
    fim?: string | null;
    duracaoRealCardioSegundos?: number | null;
    statusRegistro: "registrada" | "concluida_sem_registro";
    exercicios: ExecucaoExercicioHistorico[];
}

export const execucaoTreinoService = {
    listar: (treinoId: string) =>
        apiGet<ExecucaoTreinoHistorico[]>(`/api/treinos/${treinoId}/execucoes`),
};
