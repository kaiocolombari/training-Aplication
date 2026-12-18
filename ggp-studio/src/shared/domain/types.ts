export type ViewId = "overview" | "athletes" | "student-preview" | "web-console" | "training" | "assessment" | "intelligence" | "library" | "anatomy" | "settings";

export interface SessionUser {
  usuarioId: string;
  email: string;
  tipo: "ADMIN" | "PERSONAL" | "ALUNO" | string;
  personalId?: string | null;
  alunoId?: string | null;
  nome: string;
  statusCadastro?: string | null;
  formularioEnviado?: boolean;
  controleAvancadoHabilitado?: boolean;
}

export interface Student {
  id: string;
  nomeCompleto: string;
  email: string;
  telefone?: string | null;
  genero?: string | null;
  dataNascimento?: string | null;
  criadoEm?: string;
  statusCadastro?: string;
  possuiFichaTecnica?: boolean;
  convidadoPorPersonalNome?: string | null;
  massa?: number | null;
  estatura?: number | null;
}

export interface Exercise {
  id: string;
  nome: string;
  descricao?: string | null;
  grupoMuscular?: string | null;
  equipamento?: string | null;
  nivel?: string | null;
  origem?: string | null;
  videos?: unknown[];
}

export interface Assessment {
  id: string;
  criadaEm?: string;
  realizadaEm?: string;
  criadoEm?: string;
  dataAvaliacao?: string;
  peso?: number | null;
  massa?: number | null;
  percentualGordura?: number | null;
  observacoes?: string | null;
  [key: string]: unknown;
}

export interface MuscleGroup {
  id: string;
  nome: string;
}

export interface Periodization {
  id: string;
  nome?: string | null;
  dataInicio?: string;
  alunoId?: string;
}

export interface Workout {
  id: string;
  alunoId: string;
  nome: string;
  criadoEm?: string | null;
}
