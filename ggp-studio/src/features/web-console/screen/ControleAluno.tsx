import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
    BsActivity,
    BsArrowLeft,
    BsArrowUpRight,
    BsBullseye,
    BsCalendar3,
    BsCheck2Circle,
    BsChatDots,
    BsClipboard2Pulse,
    BsClockHistory,
    BsCpu,
    BsExclamationTriangle,
    BsFileEarmarkText,
    BsGraphUp,
    BsHeartPulse,
    BsJournalText,
    BsPersonCheck,
    BsPlusLg,
    BsSearch,
    BsShieldCheck,
    BsStars,
    BsX,
} from "react-icons/bs";
import type { Avaliacao } from "../types/avaliacao";
import type { Treino } from "../interface/interfaceTreino";
import type { AlunoResumoApi } from "../service/cadastroService";
import type { PersonalResumoApi } from "../service/cadastroService";
import AlunoMonitoramentoPicker, { type AlunoMonitoramentoOption } from "../components/AlunoMonitoramentoPicker";
import AlunoVinculosPersonais from "../components/AlunoVinculosPersonais";
import ControleVolumeTreino from "./ControleVolumeTreino";
import { ControleEstatistico } from "./ControleAvancado";
import ChatAlunoConversa from "../components/ChatAlunoConversa";
import AssessmentScheduleCalendar from "../components/AssessmentScheduleCalendar";
import EvolucaoExecucoes from "../components/EvolucaoExecucoes";
import ChecklistAluno from "../components/ChecklistAluno";
import { comunicacaoService } from "../service/comunicacaoService";
import { execucaoTreinoService } from "../service/execucaoTreinoService";
import { treinoGrupoMuscularService } from "../service/treinoGrupoMuscularService";
import {
    findMuscleGroupContributions,
    findMuscleGroups,
    MUSCLE_GROUPS,
    normalizeMuscleGroupIds,
} from "../service/muscleGroups";
import { interpretarAcaoFicha, interpretarAuditoria } from "../utils/interpretarHistorico";

const MuscleViewer3D = lazy(() => import("../components/MuscleViewer3D"));

type AlunoControle = Pick<
    AlunoResumoApi,
    "id" | "nomeCompleto" | "email" | "telefone" | "criadoEm" | "possuiFichaTecnica" | "convidadoPorPersonalNome"
>;
const abas = [
    { id: "resumo", label: "Visão 360°", icon: <BsActivity /> },
    { id: "mensagens", label: "Mensagens", icon: <BsChatDots /> },
    { id: "treinos", label: "Treinos", icon: <BsClipboard2Pulse /> },
    { id: "anatomia", label: "Mapa muscular 3D", icon: <BsActivity /> },
    { id: "volume", label: "Volume mensal", icon: <BsGraphUp /> },
    { id: "analises", label: "Análises", icon: <BsCpu /> },
    { id: "checkins", label: "Check-ins", icon: <BsHeartPulse /> },
    { id: "dor", label: "Dor e limitações", icon: <BsShieldCheck /> },
    { id: "evolucao", label: "Evolução", icon: <BsStars /> },
    { id: "periodizacao", label: "Periodização", icon: <BsCalendar3 /> },
    { id: "pendencias", label: "Pendências", icon: <BsExclamationTriangle /> },
    { id: "tarefas", label: "Checklist da equipe", icon: <BsClipboard2Pulse /> },
    { id: "diario", label: "Diário técnico", icon: <BsJournalText /> },
    { id: "metas", label: "Metas", icon: <BsBullseye /> },
    { id: "historico", label: "Histórico", icon: <BsClockHistory /> },
] as const;
export type AbaId = (typeof abas)[number]["id"];
export type EstadoAbasControleAluno = {
    aba: AbaId;
    abasAbertas: AbaId[];
};

function dataPt(data?: string | null) {
    if (!data) return "Sem registro";
    const parsed = new Date(/^\d{4}-\d{2}-\d{2}$/.test(data) ? `${data}T12:00:00` : data);
    return Number.isNaN(parsed.getTime())
        ? "Sem registro"
        : parsed.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function dataHoraPt(data: string) {
    const parsed = new Date(/^\d{4}-\d{2}-\d{2}$/.test(data) ? `${data}T12:00:00` : data);
    return Number.isNaN(parsed.getTime()) ? "Data indisponível" : parsed.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function repeticoesNumericas(value: unknown): number | null {
    if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, value);
    const text = String(value ?? "").trim();
    const range = text.match(/(\d+)\s*[-–]\s*(\d+)/);
    if (range) return (Number(range[1]) + Number(range[2])) / 2;
    const match = text.match(/\d+/);
    return match ? Number(match[0]) : null;
}

function Vazio({ titulo, descricao }: { titulo: string; descricao: string }) {
    return (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-secondary)] px-6 py-9 text-center">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-[var(--surface-tertiary)] text-[var(--text-muted)]">
                <BsClipboard2Pulse className="text-lg" />
            </span>
            <h3 className="mt-3 text-[13px] font-semibold text-[var(--text-primary)]">{titulo}</h3>
            <p className="mx-auto mt-1 max-w-[470px] text-[12px] leading-5 text-[var(--text-muted)]">
                {descricao}
            </p>
        </div>
    );
}

function Metrica({
    titulo,
    valor,
    detalhe,
    icone,
}: {
    titulo: string;
    valor: string | number;
    detalhe: string;
    icone: React.ReactNode;
}) {
    return (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-start justify-between gap-3">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">{titulo}</span>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-text)]">
                    {icone}
                </span>
            </div>
            <p className="mt-3 text-[25px] font-semibold tracking-[-0.05em] text-[var(--text-primary)]">
                {valor}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">{detalhe}</p>
        </div>
    );
}

type EventoAluno = {
    id: string;
    data: string;
    titulo: string;
    detalhe: string;
    origem: "Cadastro" | "Ficha" | "Mobile" | "Controle" | "Equipe" | "Sistema";
    autor?: string | null;
    status?: string | null;
    metodoHttp?: string;
    rota?: string;
    statusCode?: number;
};

function LinhaDoTempo({ eventos, compact = false }: { eventos: EventoAluno[]; compact?: boolean }) {
    const itens = compact ? eventos.slice(0, 5) : eventos;
    if (!itens.length) {
        return <Vazio titulo="Ainda não há movimentações" descricao="Quando a equipe atualizar a ficha, o aluno enviar dados pelo aplicativo ou uma tarefa for registrada, tudo aparecerá aqui em ordem cronológica." />;
    }
    return (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
            <div className="space-y-0">
                {itens.map((evento, index) => (
                    <div key={evento.id} className="relative flex gap-3 pb-4 last:pb-0">
                        <div className="flex w-3 shrink-0 flex-col items-center">
                            <span className="z-10 mt-1 h-2.5 w-2.5 rounded-full border-2 border-[var(--accent)] bg-[var(--surface)]" />
                            {index < itens.length - 1 ? <span className="absolute bottom-0 top-4 w-px bg-[var(--border)]" /> : null}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <p className="text-[11px] font-semibold text-[var(--text-primary)]">{evento.titulo}</p>
                                <span className="rounded-full bg-[var(--surface-secondary)] px-2 py-0.5 text-[8px] font-semibold text-[var(--text-muted)]">{evento.origem}</span>
                                {evento.status ? <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[8px] font-semibold text-[var(--accent-text)]">{evento.status.replace(/_/g, " ")}</span> : null}
                            </div>
                            <p className="mt-1 text-[10px] leading-5 text-[var(--text-secondary)]">{evento.detalhe}</p>
                            <p className="mt-0.5 text-[9px] text-[var(--text-muted)]">{evento.autor ? `${evento.autor} · ` : ""}{dataHoraPt(evento.data)}</p>
            {!compact && evento.rota ? <details className="mt-2"><summary className="cursor-pointer text-[9px] font-semibold text-[var(--accent-text)]">Detalhes técnicos</summary><p className="mt-1 break-all rounded-lg bg-[var(--surface-secondary)] p-2 text-[9px] text-[var(--text-muted)]">{evento.metodoHttp} {evento.rota}{evento.statusCode ? ` · HTTP ${evento.statusCode}` : ""}</p></details> : null}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function respostasFormulario(json?: string | null) {
    if (!json) return [] as Array<[string, string]>;
    try {
        const dados = JSON.parse(json) as Record<string, unknown>;
        return Object.entries(dados)
            .filter(([, valor]) => ["string", "number", "boolean"].includes(typeof valor) && String(valor).trim())
            .slice(0, 8)
            .map(([chave, valor]) => [chave.replace(/([A-Z])/g, " $1").replace(/[_-]/g, " "), String(valor)] as [string, string]);
    } catch {
        return [];
    }
}

export default function ControleAluno({
    aluno,
    alunosDisponiveis,
    ficha,
    alunoCarregando,
    onBack,
    onSelecionarAluno,
    onNavigate,
    canChat,
    isAdmin,
    canAnalyze,
    personais,
    estadoAbas,
    onEstadoAbasChange,
}: {
    aluno: AlunoControle;
    alunosDisponiveis: AlunoMonitoramentoOption[];
    ficha: Avaliacao;
    alunoCarregando: boolean;
    onBack: () => void;
    onSelecionarAluno: (alunoId: string) => void;
    onNavigate: (section: string) => void;
    canChat: boolean;
    isAdmin: boolean;
    canAnalyze: boolean;
    personais: PersonalResumoApi[];
    estadoAbas: EstadoAbasControleAluno;
    onEstadoAbasChange: (estado: EstadoAbasControleAluno) => void;
}) {
    const { aba, abasAbertas } = estadoAbas;
    const [buscaHistorico, setBuscaHistorico] = useState("");
    const [origemHistorico, setOrigemHistorico] = useState("TODOS");
    const [historicoDe, setHistoricoDe] = useState("");
    const [historicoAte, setHistoricoAte] = useState("");
    const [musculoSelecionado, setMusculoSelecionado] = useState<string | null>(null);
    const [malhaMuscularSelecionada, setMalhaMuscularSelecionada] = useState<string | null>(null);
    const [modoMapaMuscular, setModoMapaMuscular] = useState<"selection" | "exercise-volume" | "set-volume" | "coverage">("selection");
    const [tipoAnatomia, setTipoAnatomia] = useState<"musculos" | "tendoes">("musculos");
    const [estruturaTendineaSelecionada, setEstruturaTendineaSelecionada] = useState<string | null>(null);
    const [mostrarSinergistas, setMostrarSinergistas] = useState(false);
    const [classificacoesManuais, setClassificacoesManuais] = useState<Record<string, string>>({});
    const [classificacoesCarregadasPara, setClassificacoesCarregadasPara] = useState<string | null>(null);
    const abrirAba = (id: AbaId) => {
        onEstadoAbasChange({
            aba: id,
            abasAbertas: abasAbertas.includes(id) ? abasAbertas : [...abasAbertas, id],
        });
    };
    const fecharAba = (id: AbaId) => {
        if (id === "resumo") return;
        const indice = abasAbertas.indexOf(id);
        const restantes = abasAbertas.filter(item => item !== id);
        onEstadoAbasChange({
            aba: aba === id ? restantes[Math.max(0, indice - 1)] ?? "resumo" : aba,
            abasAbertas: restantes.length ? restantes : ["resumo"],
        });
    };
    useEffect(() => {
        setBuscaHistorico("");
        setOrigemHistorico("TODOS");
        setHistoricoDe("");
        setHistoricoAte("");
        setMusculoSelecionado("esterocostal");
        setMalhaMuscularSelecionada(null);
        setModoMapaMuscular("selection");
        setTipoAnatomia("musculos");
        setClassificacoesCarregadasPara(null);
        try {
            const saved = localStorage.getItem(`ggp-muscle-overrides:${aluno.id}`);
            setClassificacoesManuais(saved ? JSON.parse(saved) as Record<string, string> : {});
        } catch {
            setClassificacoesManuais({});
        }
        setClassificacoesCarregadasPara(aluno.id);
    }, [aluno.id]);
    useEffect(() => {
        if (classificacoesCarregadasPara !== aluno.id) return;
        try {
            localStorage.setItem(`ggp-muscle-overrides:${aluno.id}`, JSON.stringify(classificacoesManuais));
        } catch {
            // The map remains editable for this session when browser storage is unavailable.
        }
    }, [aluno.id, classificacoesManuais, classificacoesCarregadasPara]);
    const atividadesQuery = useQuery({
        queryKey: ["aluno", "contexto-auditoria", aluno.id],
        queryFn: () => comunicacaoService.obterContextoChatAluno(aluno.id),
        enabled: abasAbertas.includes("historico") || abasAbertas.includes("resumo"),
    });
    const contexto = atividadesQuery.data;
    const alunoEmFoco = alunosDisponiveis.find(item => item.id === aluno.id);
    const mensagensNaoLidasAluno = alunoEmFoco?.mensagensNaoLidas ?? 0;
    const treinos = useMemo(
        () => ficha.treino.filter(t => t.nome.trim() || t.exercicios.some(e => e.exercicio.trim())),
        [ficha.treino],
    );
    const idsTreinosHistoricos = useMemo(() => Array.from(new Set([
        ...treinos.map(treino => treino.id),
        ...ficha.periodizacao.semanas.flatMap(semana => semana.dias.flatMap(dia => dia.treinoIds)),
    ].filter(Boolean))), [treinos, ficha.periodizacao.semanas]);
    const execucoesTreinoQuery = useQuery({
        queryKey: ["aluno", "evolucao-execucoes", aluno.id, idsTreinosHistoricos.join("|")],
        queryFn: async () => (await Promise.all(idsTreinosHistoricos.map(treinoId => execucaoTreinoService.listar(treinoId)))).flat(),
        enabled: abasAbertas.includes("evolucao") && idsTreinosHistoricos.length > 0,
        staleTime: 30_000,
    });
    const exercicios = treinos.flatMap(t => t.exercicios.filter(e => e.exercicio.trim()));
    const gruposMuscularesQuery = useQuery({
        queryKey: ["aluno", "mapa-muscular", aluno.id, treinos.map(treino => treino.id).join("|")],
        queryFn: () => Promise.all(treinos.map(treino => treinoGrupoMuscularService.obter(treino.id))),
        enabled: abasAbertas.includes("anatomia") && treinos.length > 0,
    });
    const avaliacoes = ficha.avaliacoes.filter(a => a.ativo);
    const execucoes = ficha.seriesRIR;
    const semanas = ficha.periodizacao.semanas.filter(s =>
        s.dias.some(d => d.treinoIds.some(Boolean)),
    );
    const ultima = avaliacoes.at(-1);
    const objetivo =
        ultima?.anamnese.objetivo ||
        ficha.anamneseComparacao.objetivo ||
        "Objetivo ainda não definido";
    const pendencias = [
        ...(!aluno.possuiFichaTecnica ? ["Completar a ficha técnica do aluno"] : []),
        ...(!avaliacoes.length ? ["Registrar a avaliação física inicial"] : []),
        ...(!treinos.length ? ["Criar a primeira prescrição de treino"] : []),
        ...(!semanas.length ? ["Organizar as sessões da periodização"] : []),
    ];
    const eventosContexto = useMemo<EventoAluno[]>(() => {
        if (!contexto) return [];
        const eventos: EventoAluno[] = [];
        const adicionar = (evento: EventoAluno) => eventos.push(evento);
        if (aluno.criadoEm) adicionar({ id: "aluno-criado", data: aluno.criadoEm, titulo: "Conta do aluno criada", detalhe: aluno.convidadoPorPersonalNome ? `Cadastro originado pelo convite de ${aluno.convidadoPorPersonalNome}.` : "Início do registro do aluno na equipe.", origem: "Cadastro" });
        if (contexto.solicitacaoCadastro) {
            adicionar({ id: "cadastro-formulario", data: contexto.solicitacaoCadastro.enviadaEm, titulo: "Formulário de entrada enviado", detalhe: ["Respostas enviadas pelo aplicativo.", contexto.solicitacaoCadastro.observacaoAnalise, contexto.solicitacaoCadastro.avaliadorNome ? `Analisado por ${contexto.solicitacaoCadastro.avaliadorNome}.` : null].filter(Boolean).join(" "), origem: "Cadastro", autor: "Aluno", status: contexto.solicitacaoCadastro.statusAnalise });
            if (contexto.solicitacaoCadastro.analisadaEm) adicionar({ id: "cadastro-analisado", data: contexto.solicitacaoCadastro.analisadaEm, titulo: "Análise do cadastro concluída", detalhe: contexto.solicitacaoCadastro.observacaoAnalise || `Resultado: ${contexto.solicitacaoCadastro.statusAnalise.replace(/_/g, " ")}.`, origem: "Equipe", autor: contexto.solicitacaoCadastro.avaliadorNome, status: contexto.solicitacaoCadastro.statusAnalise });
        }
        if (contexto.ultimaAnamnese) adicionar({ id: "anamnese", data: contexto.ultimaAnamnese.criadoEm, titulo: "Anamnese registrada", detalhe: [contexto.ultimaAnamnese.tipo, contexto.ultimaAnamnese.objetivo, contexto.ultimaAnamnese.observacoes].filter(Boolean).join(" · ") || "Dados iniciais de saúde e objetivos atualizados.", origem: "Ficha" });
        contexto.avaliacoes.forEach(item => adicionar({ id: `avaliacao-${item.id}`, data: item.realizadaEm, titulo: `Avaliação física #${item.numero}`, detalhe: [item.peso != null ? `${item.peso} kg` : null, item.altura != null ? `${item.altura} cm` : null, item.percentualGordura != null ? `${item.percentualGordura}% de gordura` : null, item.idade != null ? `${item.idade} anos` : null, item.objetivo, item.observacoes, ...item.perimetros.map(medida => `${medida.nome}: ${medida.valor ?? "—"}`), ...item.dobrasCutaneas.map(medida => `${medida.nome}: ${medida.valor ?? "—"}`)].filter(Boolean).join(" · ") || "Avaliação física registrada.", origem: "Ficha", autor: item.criadaPorNome }));
        contexto.historicoAvaliacoes.forEach(item => adicionar({ id: `ficha-historico-${item.id}`, data: item.criadoEm, titulo: interpretarAcaoFicha(item.acao, item.resumo), detalhe: item.resumo, origem: "Ficha", autor: item.usuarioNome }));
        contexto.treinosAtuais.forEach(item => {
            adicionar({ id: `treino-${item.id}`, data: item.criadoEm, titulo: `Prescrição criada: ${item.nome}`, detalhe: `${item.exercicios.length} exercícios cadastrados na prescrição.`, origem: "Ficha" });
            item.exercicios.forEach((exercicio, index) => adicionar({ id: `prescrito-${item.id}-${index}`, data: item.criadoEm, titulo: `Exercício prescrito: ${exercicio.nome}`, detalhe: [`Treino ${item.nome}`, exercicio.series != null ? `${exercicio.series} séries` : null, exercicio.repeticoes != null ? `${exercicio.repeticoes} repetições` : null, exercicio.carga != null ? `${exercicio.carga} kg` : null, exercicio.descansoSegundos != null ? `Descanso ${exercicio.descansoSegundos}s` : null, exercicio.rir != null ? `RIR ${exercicio.rir}` : null, exercicio.observacoes].filter(Boolean).join(" · "), origem: "Ficha" }));
        });
        contexto.periodizacoes.forEach(item => adicionar({ id: `periodizacao-${item.id}`, data: item.dataInicio, titulo: `Periodização: ${item.nome}`, detalhe: `${item.totalSemanas} semanas estruturadas.`, origem: "Ficha" }));
        contexto.execucoesRecentes.forEach(item => {
            const relatos = item.exercicios.filter(exercicio => exercicio.statusDor !== "none" || Boolean(exercicio.feedback)).length;
            adicionar({ id: `execucao-${item.id}`, data: item.inicio || item.data, titulo: `Treino realizado: ${item.treinoNome}`, detalhe: `${item.exercicios.length} exercícios registrados${relatos ? ` · ${relatos} exercício(s) com relato de dor/observação` : ""}${item.duracaoSegundos ? ` · ${Math.round(item.duracaoSegundos / 60)} min` : ""}.`, origem: "Mobile", autor: "Aluno" });
            item.exercicios.forEach((exercicio, index) => adicionar({ id: `execucao-exercicio-${item.id}-${index}`, data: item.inicio || item.data, titulo: `Exercício executado: ${exercicio.nome}`, detalhe: [`Treino ${item.treinoNome}`, exercicio.statusDor && exercicio.statusDor !== "none" ? `Relato de dor: ${exercicio.statusDor}` : "Sem relato de dor", exercicio.feedback, exercicio.hardSets ? `${exercicio.hardSets} séries efetivas` : null, exercicio.tonelagem ? `Tonelagem ${exercicio.tonelagem}` : null].filter(Boolean).join(" · "), origem: "Mobile", autor: "Aluno", status: exercicio.statusDor && exercicio.statusDor !== "none" ? "RELATO DE DOR" : null }));
        });
        contexto.feedbacks.forEach((item, index) => adicionar({ id: `feedback-${index}-${item.criadoEm}`, data: item.criadoEm, titulo: `Feedback do aluno: ${item.categoria}`, detalhe: `Nota ${item.nota}/5 · ${item.comentario}${item.respostaEquipe ? ` · Resposta: ${item.respostaEquipe}` : ""}`, origem: "Mobile", autor: "Aluno", status: item.status }));
        contexto.solicitacoesAvaliacao.forEach((item, index) => adicionar({ id: `solicitacao-${index}-${item.criadaEm}`, data: item.criadaEm, titulo: "Solicitação de avaliação", detalhe: [item.motivo, `Data desejada: ${dataPt(item.dataDesejada)}`].filter(Boolean).join(" · "), origem: "Mobile", autor: "Aluno", status: item.status }));
        contexto.tarefas.forEach(item => adicionar({ id: `tarefa-${item.id}`, data: item.concluidaEm || item.atualizadaEm || item.criadaEm, titulo: `Tarefa: ${item.titulo}`, detalhe: [item.descricao, item.dataLimite ? `Prazo: ${dataPt(item.dataLimite)}` : null, `Prioridade: ${item.prioridade}`].filter(Boolean).join(" · "), origem: "Controle", autor: item.criadoPorNome, status: item.status }));
        contexto.atividades.forEach((item, index) => {
            const interpretacao = interpretarAuditoria(item);
            const origem: EventoAluno["origem"] = item.usuarioTipo === "ALUNO"
                ? "Mobile"
                : ["SISTEMA", "ANONIMO"].includes(item.usuarioTipo.toUpperCase())
                    ? "Sistema"
                    : "Equipe";
            adicionar({
                id: `auditoria-${index}-${item.criadoEm}`,
                data: item.criadoEm,
                titulo: interpretacao.titulo,
                detalhe: interpretacao.descricao,
                origem,
                autor: `${item.usuarioNome} (${item.usuarioTipo})`,
                status: interpretacao.resultado,
                metodoHttp: item.metodoHttp,
                rota: item.rota,
                statusCode: item.statusCode,
            });
        });
        return eventos.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
    }, [contexto, aluno.criadoEm, aluno.convidadoPorPersonalNome]);
    const eventosHistoricoFiltrados = useMemo(() => {
        const termo = buscaHistorico.trim().toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const inicio = historicoDe ? new Date(`${historicoDe}T00:00:00`) : null;
        const fim = historicoAte ? new Date(`${historicoAte}T23:59:59.999`) : null;
        return eventosContexto.filter(evento => {
            if (origemHistorico !== "TODOS" && evento.origem !== origemHistorico) return false;
            const dataEvento = new Date(evento.data);
            if (inicio && (!Number.isNaN(dataEvento.getTime()) && dataEvento < inicio || Number.isNaN(dataEvento.getTime()))) return false;
            if (fim && (!Number.isNaN(dataEvento.getTime()) && dataEvento > fim || Number.isNaN(dataEvento.getTime()))) return false;
            if (!termo) return true;
            const conteudo = [evento.titulo, evento.detalhe, evento.autor, evento.status, evento.origem, evento.rota]
                .filter(Boolean).join(" ").toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            return conteudo.includes(termo);
        });
    }, [buscaHistorico, eventosContexto, historicoAte, historicoDe, origemHistorico]);

    const resumo = (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <div><p className="text-[9px] font-bold uppercase tracking-[.15em] text-[var(--text-muted)]">Origem do cadastro</p><p className="mt-1 text-[11px] font-semibold text-[var(--text-primary)]">{aluno.convidadoPorPersonalNome || "Origem não registrada (cadastro legado)"}</p></div>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[9px] font-bold text-[var(--accent-text)]">Acesso compartilhado</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Metrica
                    titulo="Treinos prescritos"
                    valor={treinos.length}
                    detalhe="Estruturas identificadas"
                    icone={<BsClipboard2Pulse />}
                />
                <Metrica
                    titulo="Exercícios cadastrados"
                    valor={exercicios.length}
                    detalhe="Na prescrição atual"
                    icone={<BsActivity />}
                />
                <Metrica
                    titulo="Execuções registradas"
                    valor={execucoes.length}
                    detalhe="Histórico disponível na ficha"
                    icone={<BsCheck2Circle />}
                />
                <Metrica
                    titulo="Avaliações ativas"
                    valor={avaliacoes.length}
                    detalhe="Registros físicos ativos"
                    icone={<BsPersonCheck />}
                />
            </div>
            {isAdmin ? (
                <AlunoVinculosPersonais
                    alunoId={aluno.id}
                    personais={personais}
                    convidadoPorPersonalNome={aluno.convidadoPorPersonalNome}
                />
            ) : null}
            {contexto?.solicitacaoCadastro ? (
                <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[var(--accent-text)]">Entrada pelo aplicativo</p>
                            <h3 className="mt-1 text-[14px] font-semibold text-[var(--text-primary)]">Formulário de cadastro</h3>
                            <p className="mt-1 text-[10px] text-[var(--text-muted)]">Enviado em {dataPt(contexto.solicitacaoCadastro.enviadaEm)}{contexto.solicitacaoCadastro.avaliadorNome ? ` · Analisado por ${contexto.solicitacaoCadastro.avaliadorNome}` : ""}</p>
                        </div>
                        <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[9px] font-semibold text-[var(--accent-text)]">{contexto.solicitacaoCadastro.statusAnalise.replace(/_/g, " ")}</span>
                    </div>
                    {contexto.solicitacaoCadastro.observacaoAnalise ? <p className="mt-3 rounded-xl bg-[var(--surface-secondary)] p-3 text-[10px] leading-5 text-[var(--text-secondary)]">{contexto.solicitacaoCadastro.observacaoAnalise}</p> : null}
                    {respostasFormulario(contexto.solicitacaoCadastro.respostasJson).length ? (
                        <details className="mt-3">
                            <summary className="cursor-pointer text-[10px] font-semibold text-[var(--accent-text)]">Consultar respostas enviadas</summary>
                            <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                                {respostasFormulario(contexto.solicitacaoCadastro.respostasJson).map(([pergunta, resposta]) => <div key={pergunta} className="rounded-lg bg-[var(--surface-secondary)] p-3"><dt className="text-[9px] font-semibold uppercase text-[var(--text-muted)]">{pergunta}</dt><dd className="mt-1 text-[10px] leading-5 text-[var(--text-primary)]">{resposta}</dd></div>)}
                            </dl>
                        </details>
                    ) : null}
                </section>
            ) : null}
            <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
                <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                    <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--accent-text)]">
                        Contexto do atendimento
                    </p>
                    <h3 className="mt-1 text-[15px] font-semibold text-[var(--text-primary)]">
                        Objetivo e situação atual
                    </h3>
                    <p className="mt-4 text-[13px] font-medium text-[var(--text-primary)]">
                        {objetivo}
                    </p>
                    <div className="mt-4 grid gap-3 border-t border-[var(--border)] pt-4 sm:grid-cols-3">
                        <div>
                            <p className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">
                                Última avaliação
                            </p>
                            <p className="mt-1 text-[12px] font-semibold text-[var(--text-primary)]">
                                {dataPt(ultima?.realizadaEm)}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">
                                Último treino
                            </p>
                            <p className="mt-1 text-[12px] font-semibold text-[var(--text-primary)]">
                                {dataPt(execucoes.at(-1)?.data)}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">
                                Periodização
                            </p>
                            <p className="mt-1 text-[12px] font-semibold text-[var(--text-primary)]">
                                {ficha.periodizacao.nome || "Não definida"}
                            </p>
                        </div>
                    </div>
                </section>
                <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--accent-text)]">
                                Atenção do profissional
                            </p>
                            <h3 className="mt-1 text-[15px] font-semibold text-[var(--text-primary)]">
                                Pontos para revisar
                            </h3>
                        </div>
                        <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold text-amber-600">
                            {pendencias.length} itens
                        </span>
                    </div>
                    {pendencias.length ? (
                        <ul className="mt-4 space-y-3">
                            {pendencias.map(item => (
                                <li
                                    key={item}
                                    className="flex gap-2.5 text-[12px] leading-5 text-[var(--text-secondary)]"
                                >
                                    <BsExclamationTriangle className="mt-0.5 shrink-0 text-amber-500" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-4 text-[12px] text-[var(--text-muted)]">
                            Nenhuma pendência estrutural detectada nos dados da ficha.
                        </p>
                    )}
                    <p className="mt-4 border-t border-[var(--border)] pt-3 text-[10px] leading-4 text-[var(--text-muted)]">
                        Alertas de adesão, recuperação e dor dependem da integração dos registros do
                        aplicativo.
                    </p>
                </section>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
                <button
                    onClick={() => abrirAba("treinos")}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition hover:border-[var(--accent)]"
                >
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
                        <BsActivity />
                    </span>
                    <h3 className="mt-3 text-[12px] font-semibold text-[var(--text-primary)]">
                        Execução e prescrição
                    </h3>
                    <p className="mt-1 text-[11px] leading-5 text-[var(--text-muted)]">
                        Compare o que foi planejado com os registros do treino.
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-text)]">
                        Abrir módulo <BsArrowUpRight />
                    </span>
                </button>
                <button
                    onClick={() => abrirAba("evolucao")}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition hover:border-[var(--accent)]"
                >
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
                        <BsStars />
                    </span>
                    <h3 className="mt-3 text-[12px] font-semibold text-[var(--text-primary)]">
                        Evolução física
                    </h3>
                    <p className="mt-1 text-[11px] leading-5 text-[var(--text-muted)]">
                        Consulte avaliações, medidas e testes preservando o histórico.
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-text)]">
                        Abrir módulo <BsArrowUpRight />
                    </span>
                </button>
                <button
                    onClick={() => abrirAba("volume")}
                    className="rounded-2xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] p-4 text-left transition hover:border-[var(--accent)]"
                >
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--accent)] text-white">
                        <BsGraphUp />
                    </span>
                    <h3 className="mt-3 text-[12px] font-semibold text-[var(--text-primary)]">
                        Volume mensal
                    </h3>
                    <p className="mt-1 text-[11px] leading-5 text-[var(--text-muted)]">
                        Inicie um ciclo e acompanhe os registros mensais deste treino.
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-text)]">
                        Abrir acompanhamento <BsArrowUpRight />
                    </span>
                </button>
                <button
                    onClick={() => onNavigate("chat")}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition hover:border-[var(--accent)]"
                >
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
                        <BsJournalText />
                    </span>
                    <h3 className="mt-3 text-[12px] font-semibold text-[var(--text-primary)]">
                        Comunicação da equipe
                    </h3>
                    <p className="mt-1 text-[11px] leading-5 text-[var(--text-muted)]">
                        Acesse a central existente para tratar deste atendimento.
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-text)]">
                        Abrir central <BsArrowUpRight />
                    </span>
                </button>
                <button
                    onClick={() => abrirAba("analises")}
                    className="rounded-2xl border border-[var(--accent)]/35 bg-[var(--surface)] p-4 text-left transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                >
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
                        <BsCpu />
                    </span>
                    <h3 className="mt-3 text-[12px] font-semibold text-[var(--text-primary)]">
                        Análises estatísticas
                    </h3>
                    <p className="mt-1 text-[11px] leading-5 text-[var(--text-muted)]">
                        Explore indicadores, tendências e ferramentas estatísticas deste aluno.
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-text)]">
                        Abrir estatísticas <BsArrowUpRight />
                    </span>
                </button>
            </div>
            <section className="space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-2">
                    <div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[var(--accent-text)]">Movimentações recentes</p><h3 className="mt-1 text-[14px] font-semibold text-[var(--text-primary)]">O que aconteceu com este aluno</h3><p className="mt-1 text-[10px] text-[var(--text-muted)]">Ficha, aplicativo, tarefas e ações da equipe em uma única sequência.</p></div>
                    <button type="button" onClick={() => abrirAba("historico")} className="text-[10px] font-semibold text-[var(--accent-text)] hover:underline">Abrir histórico completo</button>
                </div>
                {atividadesQuery.isLoading ? <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-[10px] text-[var(--text-muted)]">Carregando movimentações...</p> : atividadesQuery.isError ? <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-[10px] text-[var(--danger)]">Não foi possível carregar o contexto recente.</p> : <LinhaDoTempo eventos={eventosContexto} compact />}
            </section>
        </div>
    );

    const treinosView = (
        <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                        Prescrição e execução
                    </h3>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                        A prescrição é a referência; a execução deve ser guardada como histórico
                        independente.
                    </p>
                </div>
                <button
                    onClick={() => onNavigate("avaliacoes")}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] px-3 text-[11px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--row-hover)]"
                >
                    Abrir ficha técnica <BsArrowUpRight />
                </button>
            </div>
            {treinos.length ? (
                treinos.map((treino, index) => {
                    const itens = treino.exercicios.filter(e => e.exercicio.trim());
                    return (
                        <article
                            key={treino.id}
                            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <p className="text-[10px] uppercase tracking-[.14em] text-[var(--text-muted)]">
                                        Treino {String.fromCharCode(65 + index)}
                                    </p>
                                    <h4 className="mt-1 text-[13px] font-semibold text-[var(--text-primary)]">
                                        {treino.nome || "Treino sem nome"}
                                    </h4>
                                </div>
                                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[10px] font-semibold text-[var(--accent-text)]">
                                    {itens.length} exercícios
                                </span>
                            </div>
                            <div className="mt-4 divide-y divide-[var(--border)]">
                                {itens.map((e, i) => (
                                    <div
                                        key={e.id}
                                        className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[var(--surface-tertiary)] text-[10px] font-semibold text-[var(--text-muted)]">
                                                {String(i + 1).padStart(2, "0")}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate text-[12px] font-semibold text-[var(--text-primary)]">
                                                    {e.exercicio}
                                                </p>
                                                <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                                                    {e.variacoes?.length ?? 0} variações cadastradas
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex gap-3 text-[10px] text-[var(--text-secondary)]">
                                            <span>{e.series || "—"} séries</span>
                                            <span>{e.repeticoes || "—"} reps</span>
                                            <span>{e.carga || "—"} kg</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </article>
                    );
                })
            ) : (
                <Vazio
                    titulo="Nenhuma prescrição encontrada"
                    descricao="Quando o profissional cadastrar treinos na ficha técnica, cada sessão e seus exercícios serão apresentados aqui."
                />
            )}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                <div className="flex items-center justify-between gap-3">
                    <h4 className="text-[12px] font-semibold text-[var(--text-primary)]">
                        Sessões executadas
                    </h4>
                    <span className="text-[11px] text-[var(--text-muted)]">
                        {execucoes.length} registros
                    </span>
                </div>
                {execucoes.length ? (
                    <div className="mt-3 space-y-2">
                        {execucoes.map((e, index) => (
                            <div
                                key={index}
                                className="flex items-center justify-between gap-3 rounded-xl bg-[var(--surface-secondary)] px-3 py-3"
                            >
                                <div>
                                    <p className="text-[11px] font-semibold text-[var(--text-primary)]">
                                        Sessão {index + 1}
                                    </p>
                                    <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                                        {e.exercicios.length} exercícios · {dataPt(e.data)}
                                    </p>
                                </div>
                                <span className="text-[11px] text-[var(--text-secondary)]">
                                    {e.exercicios.reduce(
                                        (sum, item) => sum + item.series.length,
                                        0,
                                    )}{" "}
                                    séries
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="mt-3 text-[11px] text-[var(--text-muted)]">
                        Ainda não existem execuções sincronizadas para este aluno.
                    </p>
                )}
            </section>
        </div>
    );

    const evolucaoView = (
        <div className="space-y-4">
            <div>
                <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                    Evolução física e desempenho
                </h3>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    Comparações cronológicas, preservando método, data e origem da medição.
                </p>
            </div>
            <EvolucaoExecucoes
                key={aluno.id}
                execucoes={execucoesTreinoQuery.data ?? []}
                treinos={treinos}
                semanas={ficha.periodizacao.semanas}
                isLoading={execucoesTreinoQuery.isLoading}
                error={execucoesTreinoQuery.isError}
                onRetry={() => void execucoesTreinoQuery.refetch()}
            />
            <AssessmentScheduleCalendar alunoId={aluno.id} avaliacoes={avaliacoes} />
            {avaliacoes.length ? (
                <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                    <div className="grid grid-cols-[1.2fr_repeat(3,minmax(70px,1fr))] gap-2 border-b border-[var(--border)] bg-[var(--surface-secondary)] px-4 py-3 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                        <span>Avaliação</span>
                        <span>Peso</span>
                        <span>Altura</span>
                        <span>Gordura</span>
                    </div>
                    {avaliacoes.map(a => (
                        <div
                            key={a.id}
                            className="grid grid-cols-[1.2fr_repeat(3,minmax(70px,1fr))] gap-2 border-b border-[var(--border)] px-4 py-3 last:border-0"
                        >
                            <span>
                                <strong className="block text-[11px] text-[var(--text-primary)]">
                                    #{a.numero}
                                </strong>
                                <small className="text-[10px] text-[var(--text-muted)]">
                                    {dataPt(a.realizadaEm)}
                                </small>
                            </span>
                            <span className="self-center text-[11px] text-[var(--text-secondary)]">
                                {a.peso || "—"} kg
                            </span>
                            <span className="self-center text-[11px] text-[var(--text-secondary)]">
                                {a.altura || "—"} cm
                            </span>
                            <span className="self-center text-[11px] text-[var(--text-secondary)]">
                                {a.percentualGordura || "—"}%
                            </span>
                        </div>
                    ))}
                </div>
            ) : (
                <Vazio
                    titulo="Histórico físico ainda vazio"
                    descricao="As avaliações futuras aparecerão em uma linha do tempo comparável, incluindo perímetros, dobras cutâneas e testes de carga."
                />
            )}
            <div className="grid gap-4 md:grid-cols-2">
                <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                    <h4 className="text-[12px] font-semibold text-[var(--text-primary)]">
                        Antropometria
                    </h4>
                    <p className="mt-1 text-[11px] leading-5 text-[var(--text-muted)]">
                        Peso, estatura, perímetros e dobras cutâneas com identificação da avaliação
                        e protocolo.
                    </p>
                </section>
                <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                    <h4 className="text-[12px] font-semibold text-[var(--text-primary)]">
                        Força e capacidade
                    </h4>
                    <p className="mt-1 text-[11px] leading-5 text-[var(--text-muted)]">
                        Testes de carga e desempenho comparados por exercício, carga, repetições e
                        condições do teste.
                    </p>
                </section>
            </div>
        </div>
    );

    const periodizacaoView = (
        <div className="space-y-4">
            <div>
                <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                    Planejamento de treinamento
                </h3>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    Visão do ciclo, semanas estruturadas, dias planejados e volume prescrito.
                </p>
            </div>
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">
                            Ciclo atual
                        </p>
                        <h4 className="mt-1 text-[14px] font-semibold text-[var(--text-primary)]">
                            {ficha.periodizacao.nome || "Periodização principal"}
                        </h4>
                    </div>
                    <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[10px] font-semibold text-[var(--accent-text)]">
                        {semanas.length} semanas com sessões
                    </span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {ficha.periodizacao.semanas.map((s, index) => {
                        const dias = s.dias.filter(d => d.treinoIds.some(Boolean)).length;
                        return (
                            <div
                                key={index}
                                className="rounded-xl border border-[var(--border)] p-3"
                            >
                                <p className="text-[10px] text-[var(--text-muted)]">
                                    Semana {s.numero}
                                </p>
                                <p className="mt-1 text-[16px] font-semibold text-[var(--text-primary)]">
                                    {dias}
                                    <span className="ml-1 text-[10px] font-normal text-[var(--text-muted)]">
                                        dias
                                    </span>
                                </p>
                                <div className="mt-2 h-1 overflow-hidden rounded-full bg-[var(--surface-tertiary)]">
                                    <div
                                        className="h-full rounded-full bg-[var(--accent)]"
                                        style={{ width: (dias / 7) * 100 + "%" }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                <h4 className="text-[12px] font-semibold text-[var(--text-primary)]">
                    Volume semanal
                </h4>
                <div className="mt-3 space-y-2">
                    {ficha.volume.slice(0, 6).map(s => {
                        const total = s.grupos.reduce(
                            (sum, g) =>
                                sum + Number(g.seriesDiretas || 0) + Number(g.seriesLivres || 0),
                            0,
                        );
                        return (
                            <div
                                key={s.semana}
                                className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-2 last:border-0"
                            >
                                <span className="text-[11px] text-[var(--text-secondary)]">
                                    Semana {s.semana}
                                </span>
                                <strong className="text-[12px] text-[var(--text-primary)]">
                                    {total} séries
                                </strong>
                            </div>
                        );
                    })}
                </div>
            </section>
        </div>
    );

    const gruposPorTreino = new Map((gruposMuscularesQuery.data ?? []).map(item => [item.treinoId, item]));
    const musculoAtual = MUSCLE_GROUPS.find(item => item.id === musculoSelecionado) ?? null;
    const chaveClassificacao = (treinoId: string, exercicioId: string) => `${treinoId}:${exercicioId}`;
    const gruposParaExercicio = (treino: Treino, exercicio: Treino["exercicios"][number]) => {
        const chave = chaveClassificacao(treino.id, exercicio.id);
        const substituicaoManual = classificacoesManuais[chave];
        if (substituicaoManual) return [{ id: substituicaoManual, factor: 1 }];

        const identificados = findMuscleGroupContributions(exercicio.exercicio);
        if (identificados.length) return identificados;

        const gruposTreino = gruposPorTreino.get(treino.id);
        const manuais = normalizeMuscleGroupIds(gruposTreino?.manuais ?? []);
        const automaticos = [...new Set((gruposTreino?.automaticos ?? []).flatMap(valor => findMuscleGroups(valor).map(grupo => grupo.id)))];
        const fallback = manuais.length === 1 ? manuais : automaticos.length === 1 ? automaticos : [];
        return fallback.map(id => ({ id, factor: 1 }));
    };
    const gruposCobertos = [...new Set(treinos.flatMap(treino =>
        treino.exercicios.flatMap(exercicio => gruposParaExercicio(treino, exercicio)
            .filter(grupo => mostrarSinergistas || grupo.factor >= 1)
            .map(grupo => grupo.id)),
    ))];
    const volumeMuscular = useMemo(() => {
        const focal: { exercicios: Record<string, number>; series: Record<string, number> } = { exercicios: {}, series: {} };
        const sinergista: { exercicios: Record<string, number>; series: Record<string, number> } = { exercicios: {}, series: {} };
        treinos.forEach(treino => {
            treino.exercicios.filter(item => item.exercicio.trim()).forEach(item => {
                gruposParaExercicio(treino, item).forEach(({ id: grupoId, factor }) => {
                    const destino = factor >= 1 ? focal : sinergista;
                    destino.exercicios[grupoId] = (destino.exercicios[grupoId] ?? 0) + factor;
                    const quantidadeSeries = Number(item.series);
                    destino.series[grupoId] = (destino.series[grupoId] ?? 0) + (Number.isFinite(quantidadeSeries) ? Math.max(0, quantidadeSeries) * (factor >= 1 ? 1 : factor) : 0);
                });
            });
        });
        return { focal, sinergista };
    }, [treinos, gruposMuscularesQuery.data, classificacoesManuais]);
    const treinosDoMusculo = treinos.map(treino => {
        const grupos = gruposPorTreino.get(treino.id);
        const automaticos = [...new Set((grupos?.automaticos ?? []).flatMap(valor => findMuscleGroups(valor).map(grupo => grupo.id)))];
        const manuais = normalizeMuscleGroupIds(grupos?.manuais ?? []);
        const automatico = Boolean(musculoSelecionado && automaticos.includes(musculoSelecionado));
        const manual = Boolean(musculoSelecionado && manuais.includes(musculoSelecionado));
        const exerciciosCorrespondentes = treino.exercicios.flatMap(exercicio => {
            const contribuicao = gruposParaExercicio(treino, exercicio).find(grupo =>
                (!musculoSelecionado || grupo.id === musculoSelecionado) && (mostrarSinergistas || grupo.factor >= 1),
            );
            if (musculoSelecionado && !contribuicao) return [];
            if (!musculoSelecionado && !mostrarSinergistas && !gruposParaExercicio(treino, exercicio).some(grupo => grupo.factor >= 1)) return [];
            return [{ ...exercicio, estimulo: contribuicao?.factor ?? 1 }];
        });
        const associado = exerciciosCorrespondentes.length > 0;
        return {
            treino,
            automatico,
            manual,
            associado,
            exercicios: exerciciosCorrespondentes,
        };
    }).filter(item => item.associado);
    const quantidadeTreinosAssociados = treinosDoMusculo.length;
    const linksTendineos: Record<string, Array<{ id: string; factor: number }>> = {
        "calcaneal tendon": [{ id: "panturrilhas", factor: 1 }],
        "iliotibial tract": [{ id: "gluteoMaximo", factor: .65 }],
        "posterior layer of thoracolumbar fascia": [{ id: "costasUpper", factor: .35 }, { id: "costasLower", factor: .35 }, { id: "lombar", factor: .3 }],
        "linea alba": [{ id: "abdomen", factor: .5 }],
    };
    const nomesEstruturasTendineas = ["Left calcaneal tendon", "Right calcaneal tendon", "Left iliotibial tract", "Right iliotibial tract", "Left posterior layer of thoracolumbar fascia", "Right posterior layer of thoracolumbar fascia", "Linea alba"];
    const chaveTendinea = (name: string) => Object.keys(linksTendineos).find(key => name.toLowerCase().includes(key)) ?? "";
    const volumePorEstruturaTendinea = Object.fromEntries(nomesEstruturasTendineas.map(name => {
        const links = linksTendineos[chaveTendinea(name)] ?? [];
        const exposure = treinos.reduce((total, treino) => total + treino.exercicios.reduce((subtotal, exercicio) => {
            const contributions = gruposParaExercicio(treino, exercicio);
            const repetitions = repeticoesNumericas(exercicio.repeticoes) ?? 1;
            return subtotal + links.reduce((sum, link) => sum + (contributions.find(group => group.id === link.id)?.factor ?? 0) * link.factor * Math.max(0, Number(exercicio.series) || 0) * repetitions, 0);
        }, 0), 0);
        return [name, exposure];
    }));
    const estruturaTendineaAtiva = estruturaTendineaSelecionada ?? "Right calcaneal tendon";
    const linksTendineosAtivos = linksTendineos[chaveTendinea(estruturaTendineaAtiva)] ?? [];
    const exerciciosTendao = treinos.flatMap(treino => treino.exercicios.flatMap(exercicio => {
        const contributions = gruposParaExercicio(treino, exercicio);
        const estimulo = linksTendineosAtivos.reduce((sum, link) => sum + (contributions.find(group => group.id === link.id)?.factor ?? 0) * link.factor, 0);
        return estimulo > 0 ? [{ treino, exercicio, estimulo }] : [];
    }));
    const treinosTendao = new Set(exerciciosTendao.map(item => item.treino.id)).size;
    const seriesEquivalentesTendao = exerciciosTendao.reduce((total, item) => {
        const series = Number(item.exercicio.series);
        return total + (Number.isFinite(series) ? Math.max(0, series) * item.estimulo : 0);
    }, 0);
    const repeticoesEquivalentesTendao = exerciciosTendao.reduce((total, item) => total + (Number(item.exercicio.series) || 0) * (repeticoesNumericas(item.exercicio.repeticoes) ?? 1) * item.estimulo, 0);
    const volumeVisivel = {
        exercicios: mostrarSinergistas
            ? { ...volumeMuscular.focal.exercicios, ...Object.fromEntries(Object.entries(volumeMuscular.sinergista.exercicios).map(([id, valor]) => [id, (volumeMuscular.focal.exercicios[id] ?? 0) + valor])) }
            : volumeMuscular.focal.exercicios,
        series: mostrarSinergistas
            ? { ...volumeMuscular.focal.series, ...Object.fromEntries(Object.entries(volumeMuscular.sinergista.series).map(([id, valor]) => [id, (volumeMuscular.focal.series[id] ?? 0) + valor])) }
            : volumeMuscular.focal.series,
    };
    const anatomiaView = (
        <div className="space-y-4">
            <header>
                <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--accent-text)]">Análise da prescrição</p>
                <h3 className="mt-1 text-[15px] font-semibold text-[var(--text-primary)]">Anatomia de {aluno.nomeCompleto}</h3>
                <p className="mt-1 text-[11px] leading-5 text-[var(--text-muted)]">Modelo anatômico masculino Écorché. Alterne entre análise muscular e tendínea; os indicadores são derivados dos exercícios e das séries cadastradas na ficha.</p>
            </header>
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,.9fr)]">
                <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4">
                    <div className="flex flex-wrap gap-2" aria-label="Camada anatômica">
                        {([["musculos", "Músculos"], ["tendoes", "Tendões / aponeuroses"]] as const).map(([value, label]) => <button key={value} type="button" onClick={() => { setTipoAnatomia(value); setMusculoSelecionado(null); setMalhaMuscularSelecionada(null); }} aria-pressed={tipoAnatomia === value} className={`rounded-full border px-3 py-2 text-[9px] font-semibold transition ${tipoAnatomia === value ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]" : "border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--text-secondary)] hover:border-[var(--accent)]"}`}>{label}</button>)}
                    </div>
                    {tipoAnatomia === "musculos" && <div className="flex flex-wrap gap-2" aria-label="Filtros do mapa muscular">
                        {([
                            ["selection", "Interativo"],
                            ["exercise-volume", "Nº exercícios"],
                            ["set-volume", "Séries prescritas"],
                            ["coverage", "Cobertura"],
                        ] as const).map(([value, label]) => <button key={value} type="button" onClick={() => setModoMapaMuscular(value)} aria-pressed={modoMapaMuscular === value} className={`rounded-full border px-3 py-2 text-[9px] font-semibold transition ${modoMapaMuscular === value ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]" : "border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--text-secondary)] hover:border-[var(--accent)]"}`}>{label}</button>)}
                    </div>}
                    <p className="text-[9px] leading-4 text-[var(--text-muted)]">{tipoAnatomia === "tendoes" ? "Destaque do tendão calcâneo nomeado e de regiões tendíneas/aponeuróticas aproximadas pelas cores do modelo." : modoMapaMuscular === "selection" ? "Clique no modelo para filtrar os exercícios focais. Ative Sinergistas para consultar estímulos secundários." : modoMapaMuscular === "coverage" ? "Verde: grupo com estímulo focal" : modoMapaMuscular === "exercise-volume" ? "O mapa prioriza exercícios focais; ao ativar Sinergistas, inclui contribuições ponderadas." : "O mapa prioriza séries focais; ao ativar Sinergistas, soma séries equivalentes pelo percentual de estímulo."}</p>
                    <Suspense fallback={<div className="grid h-[350px] place-items-center rounded-2xl bg-[#F1F3F5] text-xs text-slate-500">Carregando visualizador 3D...</div>}>
                        <MuscleViewer3D
                            selectedMuscleId={musculoSelecionado}
                            onMuscleSelected={setMusculoSelecionado}
                            selectedMeshName={malhaMuscularSelecionada}
                            onMeshSelected={setMalhaMuscularSelecionada}
                            coveredMuscleIds={gruposCobertos}
                            volumeByMuscle={modoMapaMuscular === "set-volume" ? volumeVisivel.series : volumeVisivel.exercicios}
                            mode={modoMapaMuscular}
                            anatomyType={tipoAnatomia === "tendoes" ? "tendons" : "muscles"}
                            selectedTendonName={estruturaTendineaSelecionada}
                            onTendonSelected={setEstruturaTendineaSelecionada}
                            volumeByTendon={volumePorEstruturaTendinea}
                            showSynergists={mostrarSinergistas}
                            onToggleSynergists={tipoAnatomia === "musculos" ? () => setMostrarSinergistas(atual => !atual) : undefined}
                        />
                    </Suspense>
                    {tipoAnatomia === "musculos" && <div className="flex flex-wrap items-center gap-3 text-[9px] text-[var(--text-muted)]">
                        {modoMapaMuscular === "exercise-volume" || modoMapaMuscular === "set-volume" ? <><span>Menor volume</span><span className="h-2.5 w-28 rounded-full bg-gradient-to-r from-[#D9DEE6] via-[#EFA9A1] to-[#B51224]" /><span>Maior volume</span></> : <><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#BBF7D0]" /> Com treino cadastrado</span><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" /> Selecionado</span></>}
                    </div>}
                    {tipoAnatomia === "tendoes" && <div className="flex items-center gap-2 text-[9px] text-[var(--text-muted)]"><span>Menor exposição</span><span className="h-2.5 w-28 rounded-full bg-gradient-to-r from-[#D9DEE6] via-[#EFA9A1] to-[#B51224]" /><span>Maior exposição</span><span className="ml-2 h-2.5 w-2.5 rounded-full bg-[#2563EB]" /> Selecionado</div>}
                    {tipoAnatomia === "musculos" && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {MUSCLE_GROUPS.map(grupo => <button key={grupo.id} type="button" onClick={() => { setMusculoSelecionado(atual => atual === grupo.id ? null : grupo.id); setMalhaMuscularSelecionada(null); }} aria-pressed={musculoSelecionado === grupo.id} className={`rounded-xl border px-3 py-2 text-left text-[10px] font-semibold transition ${musculoSelecionado === grupo.id ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]" : gruposCobertos.includes(grupo.id) ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:border-emerald-400" : "border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--text-secondary)] hover:border-[var(--accent)]"}`}><span className="block">{grupo.name}</span><span className="mt-0.5 block text-[8px] font-normal opacity-70">{grupo.region}{modoMapaMuscular === "exercise-volume" ? ` · ${(volumeVisivel.exercicios[grupo.id] ?? 0).toFixed(1)} estímulo` : modoMapaMuscular === "set-volume" ? ` · ${(volumeVisivel.series[grupo.id] ?? 0).toFixed(1)} séries eq.` : ""}</span></button>)}
                    </div>}
                </section>
                <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                        <div><p className="text-[9px] font-bold uppercase tracking-wide text-[var(--text-muted)]">{tipoAnatomia === "tendoes" ? "ESTRUTURA ANATÔMICA" : musculoAtual ? "Região selecionada" : "Visão geral"}</p><h4 className="mt-1 text-[16px] font-semibold text-[var(--text-primary)]">{tipoAnatomia === "tendoes" ? estruturaTendineaSelecionada ?? "Tendão calcâneo · visão geral" : musculoAtual?.name ?? "Todos os grupos musculares"}</h4></div>
                        <div className="flex items-center gap-2"><span className="rounded-full bg-[var(--accent-soft)] px-3 py-1.5 text-[9px] font-bold text-[var(--accent-text)]">{tipoAnatomia === "tendoes" ? `${treinosTendao} treinos` : `${quantidadeTreinosAssociados} treinos`}</span><button type="button" onClick={() => setMusculoSelecionado(null)} disabled={!musculoSelecionado || tipoAnatomia === "tendoes"} className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[9px] font-semibold text-[var(--text-secondary)] disabled:opacity-40">{musculoSelecionado ? "Ver todos" : "Todos"}</button></div>
                    </div>
                    {tipoAnatomia === "tendoes" && <div className="mt-3 grid grid-cols-2 gap-2">
                        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3"><p className="text-[9px] text-[var(--text-muted)]">Exercícios associados</p><strong className="mt-1 block text-xl text-[var(--text-primary)]">{exerciciosTendao.length}</strong></div>
                        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3"><p className="text-[9px] text-[var(--text-muted)]">Séries eq. · repetições eq.</p><strong className="mt-1 block text-xl text-[var(--text-primary)]">{seriesEquivalentesTendao.toFixed(1)} · {repeticoesEquivalentesTendao.toFixed(0)}</strong></div>
                    </div>}
                    {tipoAnatomia === "tendoes" ? (exerciciosTendao.length ? <div className="mt-3 space-y-2">{exerciciosTendao.map(({ treino, exercicio, estimulo }) => <article key={`${treino.id}-${exercicio.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3"><div className="min-w-0"><strong className="block text-[10px] text-[var(--text-primary)]">{exercicio.exercicio}</strong><small className="mt-1 block text-[9px] text-[var(--text-muted)]">{treino.nome} · estímulo associado {Math.round(estimulo * 100)}%</small></div><span className="shrink-0 text-[9px] text-[var(--text-muted)]">{exercicio.series || "—"} séries</span></article>)}</div> : <Vazio titulo="Sem exposição associada" descricao="Não foram encontrados exercícios classificados para panturrilhas nesta ficha." />) : gruposMuscularesQuery.isLoading ? <p className="py-6 text-center text-[11px] text-[var(--text-muted)]">Analisando exercícios e classificações...</p> : gruposMuscularesQuery.isError ? <p role="alert" className="py-5 text-[11px] text-[var(--danger)]">Não foi possível carregar os grupos musculares. <button type="button" onClick={() => void gruposMuscularesQuery.refetch()} className="font-bold underline">Tentar novamente</button></p> : treinos.length === 0 ? <Vazio titulo="Nenhum treino cadastrado" descricao="Quando houver prescrições para este aluno, elas serão analisadas e exibidas por região muscular." /> : treinosDoMusculo.length === 0 ? <Vazio titulo="Nenhum exercício encontrado" descricao="Este aluno ainda não possui exercícios associados ao grupo selecionado. Escolha outra região ou veja todos os treinos." /> : <div className="mt-3 space-y-2">{treinosDoMusculo.map(({ treino, automatico, manual, exercicios: exerciciosDoTreino }) => {
                        return <article key={treino.id} className="rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/25 p-3">
                            <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><h5 className="text-[11px] font-semibold text-[var(--text-primary)]">{treino.nome || "Treino sem nome"}</h5><p className="mt-1 text-[9px] text-[var(--text-muted)]">{exerciciosDoTreino.length} exercícios exibidos · {automatico ? "Identificação automática" : manual ? "Associação manual" : "Correspondência pelo exercício"}</p></div>{(automatico || manual) && <span className="rounded-full bg-[var(--accent-soft)] px-2 py-1 text-[8px] font-bold text-[var(--accent-text)]">{manual ? "Manual" : "Automático"}</span>}</div>
                            <ul className="mt-3 space-y-2">{exerciciosDoTreino.map(exercicio => {
                                const chave = chaveClassificacao(treino.id, exercicio.id);
                                const manualId = classificacoesManuais[chave] ?? "AUTO";
                                const gruposDetectados = gruposParaExercicio(treino, exercicio)
                                    .filter(grupo => mostrarSinergistas || grupo.factor >= 1)
                                    .map(grupo => ({ ...grupo, name: MUSCLE_GROUPS.find(item => item.id === grupo.id)?.name }))
                                    .filter(grupo => grupo.name);
                                return <li key={exercicio.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-[var(--surface)] px-2.5 py-2">
                                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                                    <div className="min-w-0 flex-1">
                                        <p className="text-[10px] font-medium text-[var(--text-primary)]">{exercicio.exercicio}</p>
                                        <p className="mt-0.5 text-[8px] text-[var(--text-muted)]">{exercicio.series || "—"} × {exercicio.repeticoes || "—"} · {manualId === "AUTO" ? `Identificação: ${gruposDetectados.map(grupo => `${grupo.name} (${Math.round(grupo.factor * 100)}%)`).join(", ") || "não identificada"}` : "Classificação ajustada manualmente"}</p>
                                        {mostrarSinergistas && exercicio.estimulo < 1 && <span className="mt-1 inline-flex rounded-full bg-orange-100 px-2 py-0.5 text-[8px] font-bold text-orange-800">Estímulo secundário · {Math.round(exercicio.estimulo * 100)}%</span>}
                                    </div>
                                    <label className="flex min-w-[150px] items-center gap-1.5 text-[8px] font-semibold text-[var(--text-muted)]">
                                        <span className="shrink-0">Músculo</span>
                                        <select
                                            aria-label={`Classificar ${exercicio.exercicio}`}
                                            value={manualId}
                                            onChange={event => setClassificacoesManuais(atual => {
                                                const proximo = { ...atual };
                                                if (event.target.value === "AUTO") delete proximo[chave];
                                                else proximo[chave] = event.target.value;
                                                return proximo;
                                            })}
                                            className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] px-2 py-1.5 text-[9px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                                        >
                                            <option value="AUTO">Automático</option>
                                            {MUSCLE_GROUPS.map(grupo => <option key={grupo.id} value={grupo.id}>{grupo.name}</option>)}
                                        </select>
                                    </label>
                                </li>;
                            })}</ul>
                        </article>;
                    })}</div>}
                    <p className="mt-3 text-[9px] leading-4 text-[var(--text-muted)]">{tipoAnatomia === "tendoes" ? "A cor representa exposição estimada a partir de séries × repetições × associação muscular. É uma aproximação da prescrição, não uma medição de tensão mecânica, carga real ou risco de lesão; as relações das fáscias são estimativas." : "Ajustes manuais por exercício ficam salvos neste navegador e substituem a identificação automática no cálculo de volume deste aluno."}</p>
                </section>
            </div>
        </div>
    );

    const renderConteudo = (abaAtual: AbaId) => {
        if (abaAtual === "resumo") return resumo;
        if (abaAtual === "mensagens") return (
            <ChatAlunoConversa
                modo="personal"
                alunoId={aluno.id}
                onAbrirFicha={() => abrirAba("resumo")}
                onAbrirHistorico={() => abrirAba("historico")}
            />
        );
        if (abaAtual === "treinos") return treinosView;
        if (abaAtual === "anatomia") return anatomiaView;
        if (abaAtual === "volume") return <ControleVolumeTreino alunoId={aluno.id} treinos={treinos} />;
        if (abaAtual === "analises") return (
            <ControleEstatistico
                isAdmin={isAdmin}
                autorizado={canAnalyze}
                personais={personais}
                alunosDisponiveis={alunosDisponiveis}
                alunoInicialId={aluno.id}
                contextoAluno
                onBack={() => abrirAba("resumo")}
            />
        );
        if (abaAtual === "evolucao") return evolucaoView;
        if (abaAtual === "periodizacao") return periodizacaoView;
        if (abaAtual === "pendencias")
            return (
                <div className="space-y-4">
                    <div>
                        <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                            Central de acompanhamento
                        </h3>
                        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                            Pendências estruturais derivadas dos dados atuais. Alertas
                            comportamentais dependem dos registros do aplicativo.
                        </p>
                    </div>
                    {pendencias.length ? (
                        pendencias.map((item, index) => (
                            <div
                                key={item}
                                className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4"
                            >
                                <span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-500/10 text-amber-600">
                                    <BsExclamationTriangle />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="text-[12px] font-semibold text-[var(--text-primary)]">
                                        {item}
                                    </p>
                                    <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                                        Prioridade sugerida · item {index + 1}
                                    </p>
                                </div>
                                <span className="rounded-full bg-amber-500/10 px-2 py-1 text-[9px] font-semibold text-amber-700">
                                    Pendente
                                </span>
                            </div>
                        ))
                    ) : (
                        <Vazio
                            titulo="Nenhuma pendência estrutural"
                            descricao="Os dados cadastrais e de prescrição estão presentes. O acompanhamento contínuo será alimentado pelos próximos módulos."
                        />
                    )}
                </div>
            );
        if (abaAtual === "tarefas") return <ChecklistAluno alunoId={aluno.id} />;
        if (abaAtual === "historico") {
            return (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                        <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                            Histórico completo do aluno
                        </h3>
                        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                            Pesquise exercícios, relatos, avaliações, feedbacks e alterações feitas pela equipe.
                        </p>
                        </div>
                        <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1.5 text-[10px] font-semibold text-[var(--accent-text)]">{eventosHistoricoFiltrados.length} de {eventosContexto.length} registros</span>
                    </div>
                    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
                        <div className="grid gap-3 lg:grid-cols-[minmax(220px,1.6fr)_minmax(150px,.8fr)_minmax(140px,.7fr)_minmax(140px,.7fr)]">
                            <label className="block">
                                <span className="mb-1.5 block text-[9px] font-bold uppercase tracking-wide text-[var(--text-muted)]">Buscar nos registros</span>
                                <span className="flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3 focus-within:border-[var(--accent)]">
                                    <BsSearch className="shrink-0 text-[var(--text-muted)]" />
                                    <input value={buscaHistorico} onChange={event => setBuscaHistorico(event.target.value)} placeholder="Ex.: agachamento, dor no joelho, feedback..." className="h-full min-w-0 flex-1 bg-transparent text-[11px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]" />
                                </span>
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-[9px] font-bold uppercase tracking-wide text-[var(--text-muted)]">Tipo de registro</span>
                                <select value={origemHistorico} onChange={event => setOrigemHistorico(event.target.value)} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3 text-[11px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]">
                                    <option value="TODOS">Todos os tipos</option>
                                    <option value="Mobile">Aplicativo do aluno</option>
                                    <option value="Ficha">Ficha e prescrição</option>
                                    <option value="Cadastro">Cadastro</option>
                                    <option value="Controle">Tarefas e controle</option>
                                    <option value="Equipe">Ações da equipe</option>
                                    <option value="Sistema">Ações automáticas do sistema</option>
                                </select>
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-[9px] font-bold uppercase tracking-wide text-[var(--text-muted)]">De</span>
                                <input type="date" value={historicoDe} max={historicoAte || undefined} onChange={event => setHistoricoDe(event.target.value)} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3 text-[11px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-[9px] font-bold uppercase tracking-wide text-[var(--text-muted)]">Até</span>
                                <input type="date" value={historicoAte} min={historicoDe || undefined} onChange={event => setHistoricoAte(event.target.value)} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3 text-[11px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                            </label>
                        </div>
                        {(buscaHistorico || origemHistorico !== "TODOS" || historicoDe || historicoAte) ? (
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                                <p className="text-[9px] text-[var(--text-muted)]">Os filtros são combinados para refinar os resultados.</p>
                                <button type="button" onClick={() => { setBuscaHistorico(""); setOrigemHistorico("TODOS"); setHistoricoDe(""); setHistoricoAte(""); }} className="text-[10px] font-semibold text-[var(--accent-text)] hover:underline">Limpar filtros</button>
                            </div>
                        ) : null}
                    </section>
                    {atividadesQuery.isError ? <p role="alert" className="text-[11px] text-[var(--danger)]">Não foi possível carregar o histórico. <button type="button" onClick={() => void atividadesQuery.refetch()} className="font-bold underline">Tentar novamente</button></p> : atividadesQuery.isLoading ? <p className="text-[11px] text-[var(--text-muted)]">Carregando histórico...</p> : eventosHistoricoFiltrados.length ? <LinhaDoTempo eventos={eventosHistoricoFiltrados} /> : <Vazio titulo="Nenhum registro encontrado" descricao="Tente outro termo, altere o tipo de registro ou amplie o período selecionado." />}
                </div>
            );
        }
        const textos: Record<
            "checkins" | "dor" | "diario" | "metas",
            {
                titulo: string;
                descricao: string;
                itens: [string, string][];
                vazio: string;
                detalhe: string;
            }
        > = {
            checkins: {
                titulo: "Check-in diário e prontidão",
                descricao:
                    "Acompanhamento subjetivo para contextualizar a resposta ao treinamento, sem finalidade diagnóstica.",
                itens: [
                    ["Sono", "Duração, qualidade percebida e regularidade"],
                    ["Energia", "Disposição para iniciar e concluir a sessão"],
                    ["Fadiga", "Fadiga geral e sensação de recuperação"],
                    ["Estresse", "Percepção de estresse e carga externa"],
                    ["Motivação", "Motivação para treinar e aderência à rotina"],
                    ["Dor muscular tardia", "Região, intensidade e duração da sensibilidade"],
                ],
                vazio: "Aguardando check-ins do aplicativo",
                detalhe:
                    "A interface está preparada para receber respostas diárias, visualizar tendências por período e sinalizar mudanças relevantes. Nenhuma pontuação foi inventada.",
            },
            dor: {
                titulo: "Relatos de dor e limitações",
                descricao:
                    "Registros relatados pelo aluno e decisões documentadas pelo profissional. O sistema não realiza diagnóstico.",
                itens: [
                    ["Localização", "Região corporal e lado"],
                    ["Intensidade", "Escala relatada de 0 a 10"],
                    ["Contexto", "Exercício, movimento e momento do relato"],
                ],
                vazio: "Nenhum relato de dor sincronizado",
                detalhe:
                    "Quando o aluno enviar um relato, será possível registrar recorrência, evolução, orientação do personal, exercício pausado ou substituído e data de reavaliação.",
            },
            diario: {
                titulo: "Diário técnico",
                descricao:
                    "Anotações contextualizadas, com autoria e visibilidade claramente separadas.",
                itens: [
                    ["Interna da equipe", "Somente profissionais autorizados"],
                    ["Compartilhada", "Visível para toda a equipe"],
                    ["Orientação ao aluno", "Conteúdo aprovado para exibição no aplicativo"],
                ],
                vazio: "Diário sem anotações",
                detalhe:
                    "O histórico de notas deverá preservar autor, data, categoria e nível de visibilidade. Notas internas nunca serão exibidas ao aluno.",
            },
            metas: {
                titulo: "Metas e objetivos",
                descricao:
                    "Objetivos definidos em conjunto, com prazo, indicador de sucesso e revisões periódicas.",
                itens: [
                    ["Performance", "Carga, repetições, técnica e consistência"],
                    ["Aderência", "Sessões planejadas versus realizadas"],
                    ["Evolução física", "Medidas e indicadores definidos"],
                ],
                vazio: "Nenhuma meta cadastrada",
                detalhe:
                    "As metas poderão ser vinculadas a ciclos de treinamento, com marcos, progresso e registro de revisão pelo profissional.",
            },
        };
        const item = textos[abaAtual as "checkins" | "dor" | "diario" | "metas"];
        return (
            <div className="space-y-4">
                <div>
                    <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                        {item.titulo}
                    </h3>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">{item.descricao}</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {item.itens.map(([titulo, descricao]) => (
                        <div
                            key={titulo}
                            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
                        >
                            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-text)]">
                                <BsHeartPulse />
                            </span>
                            <h4 className="mt-3 text-[12px] font-semibold text-[var(--text-primary)]">
                                {titulo}
                            </h4>
                            <p className="mt-1 text-[11px] leading-5 text-[var(--text-muted)]">
                                {descricao}
                            </p>
                        </div>
                    ))}
                </div>
                <Vazio titulo={item.vazio} descricao={item.detalhe} />
            </div>
        );
    };

    return (
        <section className="w-full max-w-[1500px]">
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_220px]">
                <aside className="order-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm xl:sticky xl:top-[82px] xl:order-2 xl:col-start-2 xl:row-start-1">
                    <div className="flex items-center gap-3 xl:flex-col xl:items-start">
                        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[var(--accent)] text-base font-bold text-[var(--on-accent)]">{aluno.nomeCompleto.slice(0, 1).toUpperCase() || "A"}</div>
                        <div className="min-w-0">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--success-soft)] px-2 py-1 text-[8px] font-bold uppercase tracking-wide text-[var(--success)]"><BsCheck2Circle /> Em atendimento</span>
                            <h2 className="mt-2 truncate text-[13px] font-semibold text-[var(--text-primary)]" title={aluno.nomeCompleto}>{aluno.nomeCompleto}</h2>
                            <p className="mt-0.5 truncate text-[9px] text-[var(--text-muted)]" title={aluno.email}>{aluno.email}</p>
                        </div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2 xl:grid-cols-1">
                        <div className="rounded-xl bg-[var(--surface-secondary)] p-3"><p className="text-[8px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Ficha técnica</p><p className="mt-1 text-[10px] font-semibold text-[var(--text-primary)]">{aluno.possuiFichaTecnica ? "Disponível" : "Incompleta"}</p></div>
                        <div className="rounded-xl bg-[var(--surface-secondary)] p-3"><p className="text-[8px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Pendências</p><p className="mt-1 text-[10px] font-semibold text-[var(--text-primary)]">{alunoEmFoco?.tarefasAbertas ?? 0} tarefas · {mensagensNaoLidasAluno} mensagens</p></div>
                    </div>
                    <div className="mt-4 border-t border-[var(--border)] pt-4">
                        <p className="mb-2 text-[9px] font-semibold text-[var(--text-secondary)]">Troca rápida de aluno</p>
                        <AlunoMonitoramentoPicker compact alunos={alunosDisponiveis} selectedId={aluno.id} loading={alunoCarregando} onOpen={onSelecionarAluno} />
                    </div>
                    <button type="button" onClick={onBack} className="mt-4 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] px-3 text-[10px] font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--row-hover)]"><BsArrowLeft /> Fechar atendimento</button>
                </aside>
                <div className="order-2 min-w-0 space-y-5 xl:order-1 xl:col-start-1 xl:row-start-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] text-[var(--text-muted)]">Você está trabalhando com <strong className="text-[var(--text-primary)]">{aluno.nomeCompleto}</strong></p>
                <button type="button" onClick={() => abrirAba("analises")} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 text-[10px] font-semibold text-[var(--accent-text)] transition hover:border-[var(--accent)]"><BsCpu /> Análises estatísticas</button>
            </div>
            <header className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7">
                <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full bg-[var(--accent)] opacity-[.07] blur-3xl" />
                <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-end">
                    <div className="flex min-w-0 items-center gap-4">
                        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[var(--accent)] text-xl font-semibold text-white">
                            {aluno.nomeCompleto.slice(0, 1).toUpperCase() || "A"}
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[var(--accent-text)]">
                                Acompanhamento individual · Aluno 360°
                            </p>
                            <h1 className="mt-1 truncate text-[22px] font-semibold tracking-[-.045em] text-[var(--text-primary)] sm:text-[27px]">
                                {aluno.nomeCompleto}
                            </h1>
                            <p className="mt-1 truncate text-[11px] text-[var(--text-muted)]">
                                {aluno.email}
                                {aluno.telefone ? " · " + aluno.telefone : ""}
                            </p>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:min-w-[260px]">
                        <div className="rounded-xl bg-[var(--surface-secondary)] p-3">
                            <p className="text-[10px] text-[var(--text-muted)]">Cadastro desde</p>
                            <p className="mt-1 text-[12px] font-semibold text-[var(--text-primary)]">
                                {dataPt(aluno.criadoEm)}
                            </p>
                        </div>
                        <div className="rounded-xl bg-[var(--surface-secondary)] p-3">
                            <p className="text-[10px] text-[var(--text-muted)]">Ficha técnica</p>
                            <p className="mt-1 text-[12px] font-semibold text-[var(--text-primary)]">
                                {aluno.possuiFichaTecnica ? "Disponível" : "Incompleta"}
                            </p>
                        </div>
                    </div>
                </div>
            </header>
            {canChat && mensagensNaoLidasAluno > 0 && (
                <section className="flex flex-col gap-3 rounded-2xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="text-[11px] font-semibold text-[var(--text-primary)]">
                            {mensagensNaoLidasAluno} {mensagensNaoLidasAluno === 1 ? "nova mensagem" : "novas mensagens"} de {aluno.nomeCompleto}
                        </p>
                        <p className="mt-1 text-[9px] text-[var(--text-secondary)]">Abra a conversa ou confira a ficha e o histórico antes de responder.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => abrirAba("mensagens")} className="rounded-lg bg-[var(--accent)] px-3 py-2 text-[9px] font-semibold text-[var(--on-accent)]">Abrir chat</button>
                        <button type="button" onClick={() => abrirAba("resumo")} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[9px] font-semibold text-[var(--text-primary)]">Ver ficha</button>
                    </div>
                </section>
            )}
            <section className="sticky top-[60px] z-10 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 shadow-sm backdrop-blur-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-2">
                    <div className="flex items-center gap-2">
                        <span className="grid h-7 w-7 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-text)]"><BsActivity /></span>
                        <div>
                            <p className="text-[10px] font-semibold text-[var(--text-primary)]">Espaço de trabalho</p>
                            <p className="text-[8px] text-[var(--text-muted)]">Abra módulos em abas e mantenha suas consultas à mão</p>
                        </div>
                    </div>
                    <label className="flex h-8 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] px-2.5 text-[9px] font-semibold text-[var(--text-secondary)] focus-within:border-[var(--accent)]">
                        <BsPlusLg className="text-[var(--accent-text)]" />
                        <span className="hidden sm:inline">Abrir módulo</span>
                        <select
                            aria-label="Abrir módulo em nova aba"
                            defaultValue=""
                            onChange={event => {
                                const id = event.target.value as AbaId;
                                if (id) abrirAba(id);
                                event.currentTarget.value = "";
                            }}
                            className="max-w-[145px] cursor-pointer bg-transparent text-[9px] text-[var(--text-primary)] outline-none"
                        >
                            <option value="" disabled>Selecionar...</option>
                            {abas.filter(item => (item.id !== "mensagens" || canChat) && !abasAbertas.includes(item.id)).map(item => (
                                <option key={item.id} value={item.id}>{item.label}</option>
                            ))}
                        </select>
                    </label>
                </div>
                <div role="tablist" aria-label="Abas abertas do aluno" className="flex min-h-11 gap-1 overflow-x-auto p-1.5">
                    {abas.filter(item => abasAbertas.includes(item.id)).map(item => (
                        <div key={item.id} className={aba === item.id ? "group flex shrink-0 items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-text)]" : "group flex shrink-0 items-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--row-hover)]"}>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={aba === item.id}
                                onClick={() => onEstadoAbasChange({ ...estadoAbas, aba: item.id })}
                                className="inline-flex min-h-8 items-center gap-2 rounded-l-lg px-3 text-[10px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                            >
                                <span className="text-[11px]">{item.icon}</span>
                                {item.label}
                                {item.id === "mensagens" && mensagensNaoLidasAluno > 0 && <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[8px] font-bold text-white">{mensagensNaoLidasAluno}</span>}
                            </button>
                            {item.id !== "resumo" && (
                                <button type="button" onClick={() => fecharAba(item.id)} aria-label={`Fechar aba ${item.label}`} title={`Fechar ${item.label}`} className="mr-1 grid h-6 w-6 place-items-center rounded-md text-[var(--text-muted)] transition hover:bg-[var(--surface-tertiary)] hover:text-[var(--text-primary)]">
                                    <BsX className="text-sm" />
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </section>
            <div className="min-h-[360px]">
                {abas.filter(item => abasAbertas.includes(item.id)).map(item => (
                    <div key={`${aluno.id}:${item.id}`} role="tabpanel" hidden={aba !== item.id} aria-label={item.label}>
                        {renderConteudo(item.id)}
                    </div>
                ))}
            </div>
            <p className="flex items-start gap-2 px-1 text-[10px] leading-4 text-[var(--text-muted)]">
                <BsFileEarmarkText className="mt-0.5 shrink-0" />
                O contexto reúne a ficha, o histórico de alterações e os registros enviados pelo
                aplicativo, como execuções de treino, feedbacks e solicitações de avaliação.
            </p>
                </div>
            </div>
        </section>
    );
}
