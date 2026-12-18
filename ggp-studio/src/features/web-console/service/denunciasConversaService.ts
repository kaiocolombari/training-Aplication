import { apiGet, apiPatch } from "./api";

export type DenunciaConversa = {
    id: string;
    conversaId: string;
    denuncianteUsuarioId: string;
    motivo: string;
    detalhes: string | null;
    historico: {
        participantes: Array<{ id: string; nome: string }>;
        mensagens: Array<{
            id: string;
            remetenteId: string;
            remetente: string;
            conteudo: string;
            enviadaEm: string;
            anexos: Array<{ nomeOriginal: string; tipoConteudo: string; tamanhoBytes: number }>;
        }>;
    };
    status: "PENDENTE" | "EM_ANALISE" | "PROCEDENTE" | "IMPROCEDENTE" | "ARQUIVADA" | string;
    criadaEmUtc: string;
    revisadaEmUtc: string | null;
    parecerAdmin: string | null;
};

export const denunciasConversaService = {
    listar: () => apiGet<DenunciaConversa[]>("/api/comunicacao/denuncias"),
    revisar: (id: string, status: string, parecer: string) =>
        apiPatch<void>(`/api/comunicacao/denuncias/${id}`, { status, parecer }),
};
