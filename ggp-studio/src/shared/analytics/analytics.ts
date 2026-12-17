import type { Student } from "../domain/types";

export interface RosterCoverage {
  total: number;
  active: number;
  pending: number;
  withName: number;
  withEmail: number;
  withMass: number;
  withHeight: number;
  withBoth: number;
  completenessPercent: number;
}

export function calculateRosterCoverage(students: Student[]): RosterCoverage {
  const withName = students.filter((student) => Boolean(student.nomeCompleto?.trim())).length;
  const withEmail = students.filter((student) => Boolean(student.email?.trim())).length;
  const withBoth = students.filter((student) => Boolean(student.nomeCompleto?.trim() && student.email?.trim())).length;
  const active = students.filter((student) => (student.statusCadastro ?? "APROVADO") === "APROVADO").length;
  const pending = students.filter((student) => student.statusCadastro === "PENDENTE").length;
  return {
    total: students.length,
    active,
    pending,
    withName,
    withEmail,
    withMass: 0,
    withHeight: 0,
    withBoth,
    completenessPercent: students.length ? Math.round((withBoth / students.length) * 100) : 0,
  };
}
