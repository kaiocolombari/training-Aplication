import { desktopApi } from "../../../shared/api/desktopApi";
import { apiGet, apiPost, ApiError, isDesktopRuntime } from "./api";

export type UserRole = "ADMIN" | "PERSONAL" | "ALUNO";

export interface AuthUser {
  usuarioId: string;
  email: string;
  tipo: UserRole;
  personalId: string | null;
  alunoId: string | null;
  nome: string;
  statusCadastro: "PENDENTE" | "APROVADO" | "REPROVADO" | null;
  formularioEnviado: boolean;
  observacaoAnalise?: string | null;
  controleAvancadoHabilitado: boolean;
  convidadoPorPersonalNome?: string | null;
  convidadoPorPersonalTelefone?: string | null;
}

export interface LoginPayload {
  email: string;
  senha: string;
  termosVersao: string;
}

export interface RegisterStudentPayload {
  nomeCompleto: string;
  email: string;
  telefone: string;
  senha: string;
  tokenConvite: string;
  termosVersao: string;
  captchaToken: string;
  website?: string;
}

export const authService = {
  me: async () => {
    if (!isDesktopRuntime()) return apiGet<AuthUser>("/api/auth/me");
    try {
      return await desktopApi.currentSession() as AuthUser;
    } catch (error) {
      const cached = await desktopApi.cachedSession().catch(() => null);
      if (cached) return cached as AuthUser;
      throw new ApiError(error instanceof Error ? error.message : String(error), 401, error);
    }
  },
  login: async (payload: LoginPayload) => isDesktopRuntime()
    ? desktopApi.login(payload.email, payload.senha) as Promise<AuthUser>
    : apiPost<AuthUser>("/api/auth/login", payload),
  registerStudent: async (payload: RegisterStudentPayload) => {
    if (!isDesktopRuntime()) return apiPost<AuthUser>("/api/auth/register/invite", payload);
    throw new ApiError("O cadastro por convite é realizado pelo aplicativo do aluno. O GGP Studio aceita somente contas profissionais.", 403);
  },
  logout: async () => {
    if (!isDesktopRuntime()) {
      await apiPost<void>("/api/auth/logout");
      return;
    }
    await desktopApi.logout();
    window.dispatchEvent(new Event("ggp:desktop-logout"));
  },
};
