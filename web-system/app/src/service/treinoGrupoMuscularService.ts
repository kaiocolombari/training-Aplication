import { apiGet, apiPut } from "./api";

export interface TreinoGruposMusculares {
    treinoId: string;
    automaticos: string[];
    manuais: string[];
}

export const treinoGrupoMuscularService = {
    obter: (treinoId: string) => apiGet<TreinoGruposMusculares>(`/api/treinos/${treinoId}/grupos-musculares`),
    atualizar: (treinoId: string, gruposMusculares: string[]) =>
        apiPut<TreinoGruposMusculares>(`/api/treinos/${treinoId}/grupos-musculares`, { gruposMusculares }),
};
