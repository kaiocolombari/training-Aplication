import { apiPost, apiGet, apiDelete } from "./api";

export interface ConvitePublico {
    valido: boolean;
    motivoInvalidade?: "PERSONAL_DESATIVADO" | null;
    personalNome: string;
    apelido: string;
}

export interface ConviteResumo {
    id: string;
    apelido: string;
    criadoEm: string;
    expiraEm: string;
    revogadoEm: string | null;
    utilizacoes: number;
    ativo: boolean;
    linkDisponivel: boolean;
}

export interface ConviteCriado extends Omit<ConviteResumo, "revogadoEm" | "ativo" | "linkDisponivel"> {
    token: string;
}

export interface ConviteHistorico {
    personalId: string;
    personalNome: string;
    pessoasConvidadas: number;
}

export const conviteService = {
    validar: (token: string) => apiPost<ConvitePublico>("/api/convites/validar", { token }),
    criar: (apelido: string, nomePersonal?: string) => apiPost<ConviteCriado>("/api/convites", { apelido, nomePersonal }),
    meus: () => apiGet<ConviteResumo[]>("/api/convites/meus"),
    link: (id: string) => apiGet<{ token: string }>(`/api/convites/${id}/link`),
    revogar: (id: string) => apiDelete<void>(`/api/convites/${id}`),
    historico: () => apiGet<ConviteHistorico[]>("/api/convites/historico"),
};
