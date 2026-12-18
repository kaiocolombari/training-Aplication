import { initialState } from "../context/avaliacaoContext";
import { criarAvaliacaoFisicaInicial, type Avaliacao, type AvaliacaoFisica } from "../types/avaliacao";
import type { ExercicioTreino } from "../interface/interfaceExercicio";
import type { ExecucaoTreino } from "../interface/execucaoTreino";
import type { ExecucaoExercicio } from "../interface/execucaoExercicio";
import type Serie from "../interface/interfaceSeriesRIR";
import type { VolumeMuscular } from "../interface/interfaceVolume";
import type { VolumeSemanal } from "../interface/interfaceVolumeSemanal";
import { gruposMusculares } from "../interface/gruposMusculares";
import { normalizeMuscleGroupIds } from "./muscleGroups";
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from "./api";

let filaSalvarFicha: Promise<void> = Promise.resolve();
let gruposMuscularesCache: GrupoApi[] | null = null;
let gruposMuscularesRequest: Promise<GrupoApi[]> | null = null;

function listarGruposMuscularesApi() {
    if (gruposMuscularesCache) return Promise.resolve(gruposMuscularesCache);
    if (!gruposMuscularesRequest) {
        gruposMuscularesRequest = apiGet<GrupoApi[]>("/api/grupos-musculares")
            .then(grupos => {
                gruposMuscularesCache = grupos;
                return grupos;
            })
            .finally(() => { gruposMuscularesRequest = null; });
    }
    return gruposMuscularesRequest;
}

function enfileirarSalvarFicha<T>(operacao: () => Promise<T>): Promise<T> {
    const resultado = filaSalvarFicha.then(operacao, operacao);
    filaSalvarFicha = resultado.then(() => undefined, () => undefined);
    return resultado;
}

export interface AlunoResumoApi {
    id: string;
    nomeCompleto: string;
    email: string;
    telefone?: string | null;
    genero?: string | null;
    dataNascimento?: string | null;
    etnia?: string | null;
    criadoEm?: string;
    statusCadastro?: string;
    possuiFichaTecnica?: boolean;
    convidadoPorPersonalNome?: string | null;
}

export interface PersonalResumoApi {
    id: string;
    usuarioId: string;
    nomeCompleto: string;
    email: string;
    telefone?: string | null;
}

export interface PersonalAlunoVinculoApi {
    id: string;
    personalId: string;
    personalNome: string;
    alunoId: string;
    ativo: boolean;
    criadoEm: string;
}

export interface MotivoOperacaoPayload {
    motivo: string;
    detalhe?: string;
}

export interface PersonalExclusaoResumoApi {
    id: string;
    nomeCompleto: string;
    email: string;
    totalAlunos: number;
    alunos: Array<{
        id: string;
        nomeCompleto: string;
        email: string;
    }>;
}

export interface AvaliacaoHistoricoApi {
    id: string;
    avaliacaoId: string;
    acao: string;
    resumo: string;
    criadoEm: string;
    usuarioEmail: string;
    usuarioTipo: string;
}

interface AlunoCompletoApi extends AlunoResumoApi {
    massa?: number | null; estatura?: number | null; femur?: number | null; tibia?: number | null;
    una?: number | null; umero?: number | null; fcRepouso?: number | null; fcReserva?: number | null;
    glicose?: number | null; triglicerideos?: number | null; ldl?: number | null; hdl?: number | null;
    sistolica?: number | null; diastolica?: number | null;
}

interface AnamneseApi { id: string; alunoId: string; tipo: string; objetivo: string; observacoes: string; }
export interface AvaliacaoApi {
    id: string; alunoId: string; numero: number; idade?: number | null; peso?: number | null;
    altura?: number | null; percentualGordura?: number | null; realizadaEm: string;
    objetivo?: string | null; observacoes?: string | null; ativo: boolean; criadaEm: string;
    criadaPorEmail?: string | null; atualizadaEm?: string | null; atualizadaPorEmail?: string | null;
}
interface DobraApi { id: string; avaliacaoId: string; medida: number; triceps?: number | null; subescapular?: number | null; biceps?: number | null; iliaca?: number | null; supraespinhal?: number | null; abdominal?: number | null; coxaMedia?: number | null; panturrilha?: number | null; }
interface PerimetroApi { id: string; avaliacaoId: string; braco_D?: number | null; braco_E?: number | null; antebraco_D?: number | null; antebraco_E?: number | null; torax?: number | null; cintura?: number | null; abdomen?: number | null; quadril?: number | null; coxa_Sup_D?: number | null; coxa_Sup_E?: number | null; coxa_Med_D?: number | null; coxa_Med_E?: number | null; panturrilha_D?: number | null; panturrilha_E?: number | null; }
interface TesteCargaApi { id: string; alunoId: string; numero: number; realizadaEm: string; }
interface CargaApi { id: string; testeCargaId: string; exercicio: string; carga?: number | null; repeticoes?: number | null; }
interface VariacaoApi { id: string; exercicio: string; ordem?: number | null; series?: number | null; repeticoes?: number | null; intervalo?: number | null; carga?: number | null; rirMax?: number | null; observacoes?: string | null; }
interface ExercicioApi { id: string; treinoId: string; exercicio: string; ordem?: number | null; series?: number | null; repeticoes?: number | null; intervalo?: number | null; carga?: number | null; rirMax?: number | null; observacoes?: string | null; variacoes: VariacaoApi[]; }
interface TreinoApi { id: string; alunoId: string; nome: string; criadoEm: string; }
interface PeriodizacaoApi { id: string; alunoId: string; nome?: string | null; dataInicio: string; }
interface SemanaApi { id: string; periodizacaoId: string; numero: number; }
interface DiaApi { id: string; semanaId: string; data: string; diaSemana: number; }
interface TreinoDiaApi { id: string; diaId: string; treinoId: string; ordem: number; }
interface GrupoApi { id: string; nome: string; }
interface VolumeApi { id: string; periodizacaoSemanaId: string; grupoMuscularId: string; seriesDiretas?: number | null; seriesLivres?: number | null; }
interface ExecucaoSerieApi { id: string; numero: number; carga: number; repeticoes: number; cargaPrescrita?: number | null; repeticoesPrescritas?: string | null; rirPrescrito?: number | null; rir?: number | null; descanso?: number | null; descansoPrescrito?: number | null; concluida?: boolean; usouPrescricao?: boolean; prescricaoConfirmada?: boolean; velocidade?: number | null; rpe?: number | null; clusterAtivo: boolean; clusterBlocos: number[]; dropSet: boolean; restPause: boolean; falha: boolean; }
interface ExecucaoExercicioApi { id: string; treinoExercicioId?: string | null; nome: string; musculo?: string | null; ordem?: number; seriesPrescritas?: number; variacaoId?: string | null; statusDor?: string; feedback?: string | null; hardSets: number; intensidade: number; tonelagem: number; estimulo: number; series: ExecucaoSerieApi[]; }
interface ExecucaoApi { id: string; sessionId?: string | null; treinoId: string; data: string; inicio?: string | null; fim?: string | null; duracaoSegundos?: number | null; duracaoEsperadaMinutos?: number | null; tipoTreino?: string; statusRegistro?: string; duracaoPlanejadaCardioSegundos?: number | null; duracaoRealCardioSegundos?: number | null; exercicios: ExecucaoExercicioApi[]; }

export interface CadastroCompletoApi {
    aluno: AlunoCompletoApi;
    personais: Array<{ id: string; personalId: string; alunoId: string; ativo: boolean }>;
    anamneses: AnamneseApi[];
    avaliacoes: AvaliacaoApi[];
    dobrasCutaneas: DobraApi[];
    perimetros: PerimetroApi[];
    testesCarga: TesteCargaApi[];
    cargasExercicios: CargaApi[];
    treinos: TreinoApi[];
    exerciciosTreino: ExercicioApi[];
    periodizacoes: PeriodizacaoApi[];
    semanas: SemanaApi[];
    dias: DiaApi[];
    treinosDia: TreinoDiaApi[];
    volumesSemanais: VolumeApi[];
    execucoesTreino: ExecucaoApi[];
}

const valor = (input: number | string | null | undefined) =>
    input === null || input === undefined ? "" : String(input);

const numero = (input: string | number | null | undefined): number | null => {
    if (input === null || input === undefined || String(input).trim() === "") return null;
    if (typeof input === "number") return Number.isFinite(input) ? input : null;

    const texto = input.trim().replace(/\s/g, "");
    const normalizado = texto.includes(",")
        ? texto.includes(".")
            ? texto.replace(/\./g, "").replace(",", ".")
            : texto.replace(",", ".")
        : texto;
    const parsed = Number(normalizado);
    return Number.isFinite(parsed) ? parsed : null;
};

const intervaloParaSegundos = (input: string | number | null | undefined): number | null => {
    if (input === null || input === undefined || String(input).trim() === "") return null;
    if (typeof input === "number") {
        return Number.isInteger(input) && input >= 0 && input <= 3600 ? input : null;
    }

    const texto = input
        .trim()
        .toLocaleLowerCase("pt-BR")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ");
    const relogio = texto.match(/^(\d+):(\d{1,2})$/);
    if (relogio) {
        const total = Number(relogio[1]) * 60 + Number(relogio[2]);
        return Number(relogio[2]) < 60 && total <= 3600 ? total : null;
    }

    const minutosEncontrados = [...texto.matchAll(/(\d+(?:[.,]\d+)?)\s*min(?:uto)?s?/g)];
    const segundosEncontrados = [...texto.matchAll(/(\d+(?:[.,]\d+)?)\s*seg(?:undo)?s?/g)];
    if (minutosEncontrados.length || segundosEncontrados.length) {
        const minutos = minutosEncontrados.reduce((total, item) => total + (numero(item[1]) ?? 0), 0);
        const segundos = segundosEncontrados.reduce((total, item) => total + (numero(item[1]) ?? 0), 0);
        const total = Math.round(minutos * 60 + segundos);
        return Number.isInteger(total) && total >= 0 && total <= 3600 ? total : null;
    }

    const somenteSegundos = numero(texto);
    return somenteSegundos !== null && Number.isInteger(somenteSegundos) && somenteSegundos >= 0 && somenteSegundos <= 3600
        ? somenteSegundos
        : null;
};

const formatarIntervalo = (input: number | string | null | undefined) => {
    if (input === null || input === undefined || String(input).trim() === "") return "";
    const segundos = Number(input);
    if (!Number.isInteger(segundos) || segundos < 0) return String(input);
    const minutos = Math.floor(segundos / 60);
    const resto = segundos % 60;
    if (minutos && resto) return `${minutos} min e ${resto} seg`;
    if (minutos) return minutos === 1 ? "1 min" : `${minutos} mins`;
    return `${segundos} segundos`;
};

function validarIntervalosPrescricao(dados: Avaliacao) {
    for (const treino of dados.treino.filter(item => item.nome.trim().length >= 2)) {
        for (const exercicio of treino.exercicios.filter(item => item.exercicio.trim().length >= 2)) {
            const variacoesValidas = (exercicio.variacoes ?? []).filter(
                item => item.exercicio.trim().length >= 2,
            );
            const itens = [exercicio, ...variacoesValidas];
            for (const item of itens) {
                if (!item.intervalo?.trim()) continue;
                if (intervaloParaSegundos(item.intervalo) === null) {
                    throw new Error(
                        `Intervalo inválido em "${item.exercicio || exercicio.exercicio || treino.nome}". Use segundos ou formatos como "2 min" e "1 min e 30 seg" (máximo de 60 minutos).`,
                    );
                }
            }
        }
    }
}

const idadeAtual = (dataNascimento?: string | null) => {
    if (!dataNascimento) return "";
    const nascimento = new Date(dataNascimento);
    if (Number.isNaN(nascimento.getTime())) return "";
    const hoje = new Date();
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    const aniversarioAindaNaoOcorreu =
        hoje.getMonth() < nascimento.getMonth() ||
        (hoje.getMonth() === nascimento.getMonth() && hoje.getDate() < nascimento.getDate());
    if (aniversarioAindaNaoOcorreu) idade--;
    return String(Math.max(0, idade));
};

function mapearDobras(registro: DobraApi | undefined) {
    return {
        triceps: valor(registro?.triceps),
        subescapular: valor(registro?.subescapular),
        biceps: valor(registro?.biceps),
        iliaca: valor(registro?.iliaca),
        supraespinhal: valor(registro?.supraespinhal),
        abdominal: valor(registro?.abdominal),
        coxaMedia: valor(registro?.coxaMedia),
        panturrilha: valor(registro?.panturrilha),
    };
}

function mapearPerimetros(registro: PerimetroApi | undefined) {
    return {
        bracoD: valor(registro?.braco_D), bracoE: valor(registro?.braco_E),
        antebracoD: valor(registro?.antebraco_D), antebracoE: valor(registro?.antebraco_E),
        torax: valor(registro?.torax), cintura: valor(registro?.cintura),
        abdomen: valor(registro?.abdomen), quadril: valor(registro?.quadril),
        coxaSupD: valor(registro?.coxa_Sup_D), coxaSupE: valor(registro?.coxa_Sup_E),
        coxaMediaD: valor(registro?.coxa_Med_D), coxaMediaE: valor(registro?.coxa_Med_E),
        panturrilhaD: valor(registro?.panturrilha_D), panturrilhaE: valor(registro?.panturrilha_E),
    };
}

export function mapearAvaliacaoApiParaFisica(registro: AvaliacaoApi): AvaliacaoFisica {
    const base = criarAvaliacaoFisicaInicial(registro.numero, registro.id);
    return {
        ...base,
        numero: registro.numero,
        realizadaEm: registro.realizadaEm?.slice(0, 10) ?? base.realizadaEm,
        criadaEm: registro.criadaEm ?? null,
        criadaPorEmail: registro.criadaPorEmail ?? null,
        atualizadaEm: registro.atualizadaEm ?? null,
        atualizadaPorEmail: registro.atualizadaPorEmail ?? null,
        ativo: registro.ativo !== false,
        idade: valor(registro.idade),
        peso: valor(registro.peso),
        altura: valor(registro.altura),
        percentualGordura: valor(registro.percentualGordura),
        anamnese: {
            objetivo: registro.objetivo ?? "",
            observacoes: registro.observacoes ?? "",
        },
    };
}

function mapearAnamnese(anamneses: AnamneseApi[], categoria: "inicial" | "reavaliacao" | "comparacao") {
    const found = anamneses.find(item => {
        const tipo = item.tipo.toLocaleLowerCase("pt-BR");
        if (categoria === "comparacao") return tipo.includes("compar");
        if (categoria === "reavaliacao") return tipo.includes("reav") || tipo.includes("segunda") || tipo.includes("2");
        return tipo.includes("inicial") || tipo.includes("primeira") || tipo.includes("1");
    });
    return { objetivo: found?.objetivo ?? "", observacoes: found?.observacoes ?? "" };
}

function mapearExecucao(registro: ExecucaoApi): ExecucaoTreino {
    return {
        treinoId: registro.treinoId,
        data: registro.data,
        exercicios: registro.exercicios.map((item): ExecucaoExercicio => ({
            // Execuções antigas mantêm o snapshot mesmo após a remoção do exercício prescrito.
            exercicioId: item.treinoExercicioId ?? "",
            nome: item.nome,
            series: item.series.map((serie): Serie => ({
                numero: serie.numero,
                carga: serie.carga,
                repeticoes: serie.repeticoes,
                rir: serie.rir ?? 0,
                rirInformado: serie.rir !== null && serie.rir !== undefined,
                descanso: serie.descanso ?? 0,
                velocidade: serie.velocidade ?? undefined,
                rpe: serie.rpe ?? undefined,
                cluster: { ativo: serie.clusterAtivo, blocos: serie.clusterBlocos ?? [] },
                dropSet: serie.dropSet,
                restPause: serie.restPause,
                falha: serie.falha,
            })),
            resultado: {
                hardSets: item.hardSets,
                intensidade: item.intensidade,
                tonelagem: item.tonelagem,
                estimulo: item.estimulo,
            },
        })),
    };
}

export function mapearCadastroParaAvaliacao(cadastro: CadastroCompletoApi, grupos: GrupoApi[]): Avaliacao {
    const dados = structuredClone(initialState);
    const aluno = cadastro.aluno;

    dados.aluno = {
        ...dados.aluno,
        nomeCompleto: aluno.nomeCompleto,
        email: aluno.email,
        telefone: aluno.telefone ?? "",
        dataNascimento: aluno.dataNascimento ?? "",
        idade: idadeAtual(aluno.dataNascimento),
        genero: aluno.genero ?? "",
        etnia: aluno.etnia ?? "",
        massa: valor(aluno.massa), estatura: valor(aluno.estatura),
        femur: valor(aluno.femur), tibia: valor(aluno.tibia),
        una: valor(aluno.una), umero: valor(aluno.umero),
        fcRepouso: valor(aluno.fcRepouso), fcReserva: valor(aluno.fcReserva),
        glicose: valor(aluno.glicose), triglicerideos: valor(aluno.triglicerideos),
        ldl: valor(aluno.ldl), hdl: valor(aluno.hdl),
        sistolica: valor(aluno.sistolica), diastolica: valor(aluno.diastolica),
    };

    dados.anamneseComparacao = mapearAnamnese(cadastro.anamneses, "comparacao");

    dados.avaliacoes = cadastro.avaliacoes
        .filter(item => item.ativo !== false)
        .sort((a, b) => a.numero - b.numero)
        .map((registro): AvaliacaoFisica => {
            const base = criarAvaliacaoFisicaInicial(registro.numero, registro.id);
            const perimetros = cadastro.perimetros.find(item => item.avaliacaoId === registro.id);
            const dobras = cadastro.dobrasCutaneas.filter(item => item.avaliacaoId === registro.id);
            const teste = cadastro.testesCarga.find(item => item.numero === registro.numero);
            const cargas = teste
                ? cadastro.cargasExercicios.filter(item => item.testeCargaId === teste.id)
                : [];

            for (const key of ["supino", "terra", "remada", "agachamento"] as const) {
                const item = cargas.find(carga => carga.exercicio.toLocaleLowerCase("pt-BR").includes(key));
                base.testeCarga[key] = { carga: valor(item?.carga), repeticoes: valor(item?.repeticoes) };
            }

            return {
                ...base,
                id: registro.id,
                numero: registro.numero,
                realizadaEm: registro.realizadaEm?.slice(0, 10) ?? base.realizadaEm,
                criadaEm: registro.criadaEm ?? null,
                criadaPorEmail: registro.criadaPorEmail ?? null,
                atualizadaEm: registro.atualizadaEm ?? null,
                atualizadaPorEmail: registro.atualizadaPorEmail ?? null,
                ativo: registro.ativo !== false,
                peso: valor(registro.peso),
                altura: valor(registro.altura),
                idade: valor(registro.idade),
                percentualGordura: valor(registro.percentualGordura),
                perimetros: mapearPerimetros(perimetros),
                dobrasCutaneas: {
                    medida1: mapearDobras(dobras.find(item => item.medida === 1)),
                    medida2: mapearDobras(dobras.find(item => item.medida === 2)),
                },
                anamnese: {
                    objetivo: registro.objetivo ?? "",
                    observacoes: registro.observacoes ?? "",
                },
            };
        });

    const execucoes = [...cadastro.execucoesTreino].sort((a, b) => b.data.localeCompare(a.data));
    const dataLocalAtual = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000)
        .toISOString().slice(0, 10);
    dados.treino = cadastro.treinos
        .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))
        .map(treino => {
            const exercicios = cadastro.exerciciosTreino
                .filter(item => item.treinoId === treino.id)
                .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
                .map((item): ExercicioTreino => {
                    const sessaoAtual = execucoes.find(session =>
                        session.treinoId === treino.id && session.data.slice(0, 10) === dataLocalAtual
                    );
                    const execution = sessaoAtual?.exercicios
                        .find(entry => entry.treinoExercicioId === item.id);
                    return {
                        id: item.id,
                        exercicio: item.exercicio,
                        series: valor(item.series),
                        repeticoes: valor(item.repeticoes),
                        intervalo: formatarIntervalo(item.intervalo),
                        carga: valor(item.carga),
                        rirMax: valor(item.rirMax),
                        observacoes: item.observacoes ?? "",
                        variacoes: (item.variacoes ?? []).map(variation => ({
                            id: variation.id,
                            exercicio: variation.exercicio,
                            series: valor(variation.series),
                            repeticoes: valor(variation.repeticoes),
                            intervalo: formatarIntervalo(variation.intervalo),
                            carga: valor(variation.carga),
                            rirMax: valor(variation.rirMax),
                            observacoes: variation.observacoes ?? "",
                            variacoes: [],
                        })),
                        seriesIntensidade: sessaoAtual ? (execution?.series ?? []).map(serie => ({
                            reps: valor(serie.repeticoes),
                            carga: valor(serie.carga),
                            rir: valor(serie.rir),
                            descanso: serie.descanso ?? undefined,
                            velocidade: serie.velocidade ?? undefined,
                            rpe: serie.rpe ?? undefined,
                            cluster: { ativo: serie.clusterAtivo, blocos: serie.clusterBlocos ?? [] },
                            dropSet: serie.dropSet,
                            restPause: serie.restPause,
                            falha: serie.falha,
                        })) : undefined,
                    };
                });
            return { id: treino.id, nome: treino.nome, exercicios };
        });

    const periodizacao = cadastro.periodizacoes[0];
    if (periodizacao) {
        const semanas = cadastro.semanas
            .filter(semana => semana.periodizacaoId === periodizacao.id)
            .sort((a, b) => a.numero - b.numero);
        const dataInicio = periodizacao.dataInicio.slice(0, 10);
        dados.periodizacao = {
            nome: periodizacao.nome ?? "",
            dataInicio,
            semanas: semanas.length > 0
                ? semanas.map(semana => {
                    const diasSalvos = cadastro.dias
                        .filter(dia => dia.semanaId === semana.id)
                        .sort((a, b) => a.data.localeCompare(b.data));
                    const diaPorData = new Map(diasSalvos.map(dia => [dia.data.slice(0, 10), dia]));

                    // O banco pode ter semanas antigas sem os sete registros de dia.
                    // Reconstroi os dias ausentes para a interface nunca acessar um dia inexistente.
                    const dias = Array.from({ length: 7 }, (_, diaIndex) => {
                        const dataEsperada = new Date(`${dataInicio}T00:00:00`);
                        dataEsperada.setDate(dataEsperada.getDate() + (semana.numero - 1) * 7 + diaIndex);
                        const dataEsperadaIso = `${dataEsperada.getFullYear()}-${String(dataEsperada.getMonth() + 1).padStart(2, "0")}-${String(dataEsperada.getDate()).padStart(2, "0")}`;
                        const dia = diaPorData.get(dataEsperadaIso) ??
                            (diasSalvos.length === 7 ? diasSalvos[diaIndex] : undefined);

                        return {
                            data: dataEsperadaIso,
                            treinoIds: dia
                                ? cadastro.treinosDia
                                    .filter(link => link.diaId === dia.id)
                                    .sort((a, b) => a.ordem - b.ordem)
                                    .map(link => link.treinoId)
                                    .concat(["", "", ""])
                                    .slice(0, 3)
                                : ["", "", ""],
                        };
                    });

                    return { numero: semana.numero, dias };
                })
                : dados.periodizacao.semanas,
        };

        const grupoApiIdPorGrupo = new Map<string, string>();
        grupos.forEach(group => normalizeMuscleGroupIds([group.nome]).forEach(id => grupoApiIdPorGrupo.set(id, group.id)));
        dados.volume = semanas.length > 0 ? semanas.map(semana => {
            const volumes = cadastro.volumesSemanais.filter(item => item.periodizacaoSemanaId === semana.id);
            const volumeByGroup = new Map(volumes.map(item => [item.grupoMuscularId, item]));
            const groups: VolumeMuscular[] = gruposMusculares.map(group => {
                const apiGroupId = grupoApiIdPorGrupo.get(group.id);
                const volume = apiGroupId ? volumeByGroup.get(apiGroupId) : undefined;
                return {
                    ...group,
                    seriesDiretas: volume?.seriesDiretas ?? 0,
                    seriesLivres: volume?.seriesLivres ?? 0,
                };
            });
            return { semana: semana.numero, grupos: groups } satisfies VolumeSemanal;
        }) : dados.periodizacao.semanas.map(semana => ({
            semana: semana.numero,
            grupos: gruposMusculares.map(group => ({
                ...group,
                seriesDiretas: 0,
                seriesLivres: 0,
            })),
        }));
    } else {
        // Alunos recém-criados ainda não têm periodização; use os IDs reais
        // dos grupos vindos da API em vez dos IDs estáticos do estado inicial.
        dados.volume = dados.periodizacao.semanas.map(semana => ({
            semana: semana.numero,
            grupos: gruposMusculares.map(group => ({
                ...group,
                seriesDiretas: 0,
                seriesLivres: 0,
            })),
        }));
    }

    dados.seriesRIR = execucoes.map(mapearExecucao);
    return dados;
}

export function mapearAvaliacaoParaSalvarFicha(dados: Avaliacao, grupos: GrupoApi[]) {
    validarIntervalosPrescricao(dados);

    const mapearMedidas = (medidas: Record<string, string>) => ({
        Braco_D: numero(medidas.bracoD), Braco_E: numero(medidas.bracoE),
        Antebraco_D: numero(medidas.antebracoD), Antebraco_E: numero(medidas.antebracoE),
        Torax: numero(medidas.torax), Cintura: numero(medidas.cintura),
        Abdomen: numero(medidas.abdomen), Quadril: numero(medidas.quadril),
        Coxa_Sup_D: numero(medidas.coxaSupD), Coxa_Sup_E: numero(medidas.coxaSupE),
        Coxa_Med_D: numero(medidas.coxaMediaD), Coxa_Med_E: numero(medidas.coxaMediaE),
        Panturrilha_D: numero(medidas.panturrilhaD), Panturrilha_E: numero(medidas.panturrilhaE),
    });

    const mapearDobra = (medida: number, item: Record<string, string>) => ({
        medida,
        Triceps: numero(item.triceps), Subescapular: numero(item.subescapular),
        Biceps: numero(item.biceps), Iliaca: numero(item.iliaca),
        Supraespinhal: numero(item.supraespinhal), Abdominal: numero(item.abdominal),
        CoxaMedia: numero(item.coxaMedia), Panturrilha: numero(item.panturrilha),
    });

    const anamneses = [
        { tipo: "COMPARACAO", ...dados.anamneseComparacao },
    ];

    const avaliacoes = dados.avaliacoes.map(item => ({
        id: item.id,
        numero: item.numero,
        idade: numero(item.idade),
        peso: numero(item.peso),
        altura: numero(item.altura),
        percentualGordura: numero(item.percentualGordura),
        realizadaEm: item.realizadaEm ? `${item.realizadaEm}T00:00:00` : null,
        objetivo: item.anamnese.objetivo,
        observacoes: item.anamnese.observacoes,
        perimetros: mapearMedidas(item.perimetros as unknown as Record<string, string>),
        dobras: [
            mapearDobra(1, item.dobrasCutaneas.medida1 as unknown as Record<string, string>),
            mapearDobra(2, item.dobrasCutaneas.medida2 as unknown as Record<string, string>),
        ],
    }));

    const testesCarga = dados.avaliacoes.map(item => {
        const teste = item.testeCarga;
        const cargas = (["supino", "terra", "remada", "agachamento"] as const)
            .map(exercicio => ({
                exercicio: exercicio[0].toUpperCase() + exercicio.slice(1),
                carga: numero(teste[exercicio].carga),
                repeticoes: numero(teste[exercicio].repeticoes),
            }))
            .filter(item => item.carga !== null || item.repeticoes !== null);
        return { numero: item.numero, realizadaEm: item.realizadaEm ? `${item.realizadaEm}T00:00:00` : null, cargas };
    });

    const treinos = dados.treino
        .filter(treino => treino.nome.trim().length >= 2)
        .map(treino => ({
            id: treino.id,
            nome: treino.nome.trim(),
            exercicios: treino.exercicios
                .filter(exercicio => exercicio.exercicio.trim().length >= 2)
                .map((exercicio, ordem) => ({
                    id: exercicio.id,
                    exercicio: exercicio.exercicio.trim(),
                    ordem,
                    series: numero(exercicio.series),
                    repeticoes: numero(exercicio.repeticoes),
                    intervalo: intervaloParaSegundos(exercicio.intervalo),
                    carga: numero(exercicio.carga),
                    rirMax: numero(exercicio.rirMax),
                    observacoes: exercicio.observacoes,
                    variacoes: (exercicio.variacoes ?? [])
                        .filter(variacao => variacao.exercicio.trim().length >= 2)
                        .map((variacao, variacaoOrdem) => ({
                            id: variacao.id,
                            exercicio: variacao.exercicio.trim(),
                            ordem: variacaoOrdem,
                            series: numero(variacao.series),
                            repeticoes: numero(variacao.repeticoes),
                            intervalo: intervaloParaSegundos(variacao.intervalo),
                            carga: numero(variacao.carga),
                            rirMax: numero(variacao.rirMax),
                            observacoes: variacao.observacoes,
                        })),
                })),
        }));

    const treinoIds = new Set(treinos.map(treino => treino.id));
    const periodizacao = {
        nome: dados.periodizacao.nome,
        dataInicio: dados.periodizacao.dataInicio,
        semanas: dados.periodizacao.semanas.map(semana => ({
            numero: semana.numero,
            dias: semana.dias
                .filter(dia => /^\d{4}-\d{2}-\d{2}$/.test(dia.data))
                .map(dia => ({ data: dia.data, treinoIds: dia.treinoIds.filter(id => treinoIds.has(id)) })),
        })),
    };

    const grupoApiIdPorGrupo = new Map<string, string>();
    grupos.forEach(group => normalizeMuscleGroupIds([group.nome]).forEach(id => grupoApiIdPorGrupo.set(id, group.id)));
    const volumes = dados.volume.map(semana => ({
        semana: semana.semana,
        grupos: semana.grupos.flatMap(grupo => {
            const grupoMuscularId = grupoApiIdPorGrupo.get(grupo.id);
            return grupoMuscularId ? [{
            grupoMuscularId,
            seriesDiretas: grupo.seriesDiretas,
            seriesLivres: grupo.seriesLivres,
            }] : [];
        }),
    }));

    const dataLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
    const execucoesAtuais = dados.treino.filter(treino =>
        treinoIds.has(treino.id) && treino.exercicios.some(exercicio => exercicio.seriesIntensidade !== undefined)
    ).map(treino => ({
        treinoId: treino.id,
        data: dataLocal,
        exercicios: treino.exercicios
            .filter(exercicio => exercicio.exercicio.trim() && exercicio.seriesIntensidade !== undefined)
            .map(exercicio => ({
                treinoExercicioId: exercicio.id,
                series: (exercicio.seriesIntensidade ?? []).map((serie, index) => ({
                    numero: index + 1,
                    carga: numero(serie.carga) ?? 0,
                    repeticoes: numero(serie.reps) ?? 0,
                    rir: numero(serie.rir),
                    descanso: serie.descanso ?? null,
                    velocidade: serie.velocidade ?? null,
                    rpe: serie.rpe ?? null,
                    clusterAtivo: serie.cluster?.ativo ?? false,
                    clusterBlocos: serie.cluster?.blocos ?? [],
                    dropSet: serie.dropSet ?? false,
                    restPause: serie.restPause ?? false,
                falha: serie.falha ?? false,
                })).filter(serie => serie.carga > 0 || serie.repeticoes > 0 || serie.rir !== null),
            }))
    }));
    return {
        aluno: {
            nomeCompleto: dados.aluno.nomeCompleto,
            telefone: dados.aluno.telefone || null,
            genero: dados.aluno.genero || null,
            dataNascimento: dados.aluno.dataNascimento || null,
            etnia: dados.aluno.etnia || null,
            massa: numero(dados.aluno.massa), estatura: numero(dados.aluno.estatura),
            femur: numero(dados.aluno.femur), tibia: numero(dados.aluno.tibia),
            una: numero(dados.aluno.una), umero: numero(dados.aluno.umero),
            fcRepouso: numero(dados.aluno.fcRepouso), fcReserva: numero(dados.aluno.fcReserva),
            glicose: numero(dados.aluno.glicose), triglicerideos: numero(dados.aluno.triglicerideos),
            ldl: numero(dados.aluno.ldl), hdl: numero(dados.aluno.hdl),
            sistolica: numero(dados.aluno.sistolica), diastolica: numero(dados.aluno.diastolica),
        },
        anamneses,
        avaliacoes,
        testesCarga,
        treinos,
        periodizacao,
        volumes,
        // O histórico é append-only no servidor; somente a sessão do dia atual é editável nesta tela.
        execucoes: execucoesAtuais,
    };
}

export async function salvarFicha(alunoId: string, dados: Avaliacao) {
    return enfileirarSalvarFicha(async () => {
        const gruposMuscularesApi = await cadastroService.listarGruposMusculares();
        const payload = mapearAvaliacaoParaSalvarFicha(dados, gruposMuscularesApi);
        await apiPut<CadastroCompletoApi>(`/api/cadastros/alunos/${alunoId}`, payload);
        const [cadastro, gruposAtualizados] = await Promise.all([
            cadastroService.obterCadastro(alunoId),
            cadastroService.listarGruposMusculares(),
        ]);
        return mapearCadastroParaAvaliacao(cadastro, gruposAtualizados);
    });
}

export async function salvarFichaAutosave(alunoId: string, dados: Avaliacao) {
    return enfileirarSalvarFicha(async () => {
        const grupos = await cadastroService.listarGruposMusculares();
        const payload = mapearAvaliacaoParaSalvarFicha(dados, grupos);
        await apiPut<void>(`/api/cadastros/alunos/${alunoId}/autosave`, payload);
    });
}

export const cadastroService = {
    listarAlunos: () => apiGet<AlunoResumoApi[]>("/api/Aluno"),
    listarPersonais: () => apiGet<PersonalResumoApi[]>("/api/Personal"),
    listarVinculosAluno: (alunoId: string) =>
        apiGet<PersonalAlunoVinculoApi[]>(`/api/PersonalAluno/aluno/${alunoId}`),
    vincularAlunoPersonal: (alunoId: string, personalId: string) =>
        apiPost<PersonalAlunoVinculoApi>("/api/PersonalAluno", { alunoId, personalId }),
    atualizarVinculoPersonal: (vinculoId: string, payload: { ativo: boolean; motivo?: string; detalhe?: string }) =>
        apiPatch<PersonalAlunoVinculoApi>(`/api/PersonalAluno/${vinculoId}`, payload),
    criarPersonal: (payload: { nomeCompleto: string; email: string; senha: string; telefone?: string }) =>
        apiPost<PersonalResumoApi>("/api/Personal", payload),
    obterResumoExclusaoPersonal: (personalId: string) =>
        apiGet<PersonalExclusaoResumoApi>(`/api/Personal/${personalId}/resumo-exclusao`),
    excluirPersonal: (personalId: string, payload: MotivoOperacaoPayload) =>
        apiDelete<void>(`/api/Personal/${personalId}`, payload),
    obterCadastro: (alunoId: string) => apiGet<CadastroCompletoApi>(`/api/cadastros/alunos/${alunoId}`),
    listarGruposMusculares: listarGruposMuscularesApi,
    criarAvaliacao: (alunoId: string) =>
        apiPost<AvaliacaoApi>(`/api/alunos/${alunoId}/avaliacoes`, {}),
    listarHistoricoAvaliacao: (avaliacaoId: string) =>
        apiGet<AvaliacaoHistoricoApi[]>(`/api/avaliacoes/${avaliacaoId}/historico`),
    arquivarAvaliacao: (avaliacaoId: string) =>
        apiDelete<void>(`/api/avaliacoes/${avaliacaoId}`),
    criarAluno: (payload: { nomeCompleto: string; email: string; senha: string; telefone?: string; dataNascimento?: string }) =>
        apiPost<AlunoResumoApi>("/api/Aluno", payload),
    excluirAluno: (alunoId: string, payload: MotivoOperacaoPayload) =>
        apiDelete<void>(`/api/Aluno/${alunoId}`, payload),
};
