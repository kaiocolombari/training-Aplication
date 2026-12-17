import type { Assessment, Exercise, MuscleGroup, Student } from "../domain/types";

export const demoStudents: Student[] = [
  { id: "demo-001", nomeCompleto: "Marina Oliveira", email: "marina.demo@ggp.local", telefone: "(16) 99999-0101", genero: "Feminino", massa: 64.8, estatura: 1.66, statusCadastro: "APROVADO", possuiFichaTecnica: true, convidadoPorPersonalNome: "Equipe GGP" },
  { id: "demo-002", nomeCompleto: "Lucas Ferreira", email: "lucas.demo@ggp.local", telefone: "(16) 99999-0102", genero: "Masculino", massa: 82.4, estatura: 1.79, statusCadastro: "APROVADO", possuiFichaTecnica: true, convidadoPorPersonalNome: "Equipe GGP" },
  { id: "demo-003", nomeCompleto: "Beatriz Santos", email: "bia.demo@ggp.local", telefone: "(16) 99999-0103", genero: "Feminino", massa: 58.2, estatura: 1.61, statusCadastro: "APROVADO", possuiFichaTecnica: true, convidadoPorPersonalNome: "Equipe GGP" },
  { id: "demo-004", nomeCompleto: "Rafael Costa", email: "rafael.demo@ggp.local", telefone: "(16) 99999-0104", genero: "Masculino", massa: 91.1, estatura: 1.83, statusCadastro: "PENDENTE", possuiFichaTecnica: false, convidadoPorPersonalNome: "Equipe GGP" },
];

export const demoExercises: Exercise[] = [
  { id: "ex-01", nome: "Supino reto com barra", grupoMuscular: "Peitoral", equipamento: "Barra", nivel: "Intermediário", origem: "Catálogo GGP" },
  { id: "ex-02", nome: "Agachamento livre", grupoMuscular: "Quadríceps", equipamento: "Barra", nivel: "Avançado", origem: "Catálogo GGP" },
  { id: "ex-03", nome: "Remada curvada", grupoMuscular: "Costas", equipamento: "Barra", nivel: "Intermediário", origem: "Catálogo GGP" },
  { id: "ex-04", nome: "Elevação lateral", grupoMuscular: "Ombros", equipamento: "Halteres", nivel: "Iniciante", origem: "Catálogo GGP" },
  { id: "ex-05", nome: "Levantamento terra romeno", grupoMuscular: "Posterior de coxa", equipamento: "Barra", nivel: "Avançado", origem: "Catálogo GGP" },
  { id: "ex-06", nome: "Puxada alta", grupoMuscular: "Costas", equipamento: "Polia", nivel: "Iniciante", origem: "Catálogo GGP" },
];

export const demoMuscles: MuscleGroup[] = [
  { id: "m-01", nome: "Peitoral" }, { id: "m-02", nome: "Costas" },
  { id: "m-03", nome: "Ombros" }, { id: "m-04", nome: "Quadríceps" },
  { id: "m-05", nome: "Posterior de coxa" }, { id: "m-06", nome: "Glúteos" },
  { id: "m-07", nome: "Bíceps" }, { id: "m-08", nome: "Tríceps" },
];

export const demoAssessments: Assessment[] = [
  { id: "av-01", criadoEm: "2026-11-28T10:00:00Z", massa: 64.8, percentualGordura: 24.1, observacoes: "Avaliação de acompanhamento" },
  { id: "av-02", criadoEm: "2026-10-28T10:00:00Z", massa: 65.6, percentualGordura: 24.8, observacoes: "Avaliação anterior" },
];

export const performanceSeries = [
  { week: "Sem 1", adherence: 72, volume: 168 },
  { week: "Sem 2", adherence: 81, volume: 184 },
  { week: "Sem 3", adherence: 76, volume: 176 },
  { week: "Sem 4", adherence: 88, volume: 198 },
  { week: "Sem 5", adherence: 91, volume: 212 },
  { week: "Sem 6", adherence: 86, volume: 205 },
];

export const muscleDistribution = [
  { name: "Peitoral", value: 18, color: "#c7f36b" },
  { name: "Costas", value: 22, color: "#7eaa8b" },
  { name: "Quadríceps", value: 16, color: "#d9b77b" },
  { name: "Posterior", value: 12, color: "#8ca6d9" },
  { name: "Ombros", value: 10, color: "#d99b9b" },
  { name: "Outros", value: 22, color: "#b6b9ae" },
];
