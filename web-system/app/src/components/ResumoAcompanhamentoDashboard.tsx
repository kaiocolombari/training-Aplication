import { useQuery } from "@tanstack/react-query";
import {
    BsActivity,
    BsArrowUpRight,
    BsBell,
    BsCalendar2Check,
    BsCheck2Circle,
    BsExclamationTriangle,
    BsHeartPulse,
} from "react-icons/bs";
import { acompanhamentoPersonalService, type PendenciaAcompanhamento } from "../service/acompanhamentoPersonalService";
import { LoadingState } from "./LoadingState";

type Props = {
    onNavigate: (section: string) => void;
    onAbrirAluno: (alunoId: string, destino: "ficha" | "controle") => void;
};

function dataHora(value?: string | null) {
    if (!value) return "Data indisponível";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? "Data indisponível"
        : date.toLocaleString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

function prioridadeClass(prioridade: string) {
    if (prioridade === "URGENTE") return "border-rose-500/25 bg-rose-500/10 text-rose-600";
    if (prioridade === "ALTA") return "border-amber-500/25 bg-amber-500/10 text-amber-700";
    return "border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--text-muted)]";
}

export default function ResumoAcompanhamentoDashboard({ onNavigate, onAbrirAluno }: Props) {
    const query = useQuery({
        queryKey: ["acompanhamento-personal"],
        queryFn: acompanhamentoPersonalService.obterPainel,
        refetchInterval: 30000,
    });

    if (query.isLoading && !query.data) {
        return (
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
                <LoadingState label="Carregando sinais do acompanhamento..." className="justify-start" />
            </section>
        );
    }

    if (!query.data) {
        return (
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-[9px] font-bold uppercase tracking-[.15em] text-[var(--accent-text)]">Acompanhamento da equipe</p>
                        <h2 className="mt-1 text-[16px] font-semibold text-[var(--text-primary)]">Radar de acompanhamento</h2>
                        <p className="mt-1 text-[10px] text-[var(--text-muted)]">Não foi possível consultar os sinais enviados pelos alunos.</p>
                    </div>
                    <button type="button" onClick={() => void query.refetch()} disabled={query.isFetching} className="rounded-lg border border-[var(--border)] px-3 py-2 text-[10px] font-semibold text-[var(--accent-text)] disabled:opacity-50">Tentar novamente</button>
                </div>
            </section>
        );
    }

    const data = query.data;
    const pendencias = [...data.pendencias]
        .sort((a, b) => {
            const prioridade = (value: string) => value === "URGENTE" ? 0 : value === "ALTA" ? 1 : value === "MEDIA" ? 2 : 3;
            return prioridade(a.prioridade) - prioridade(b.prioridade)
                || new Date(b.criadaEm).getTime() - new Date(a.criadaEm).getTime();
        })
        .slice(0, 3);

    function abrirPendencia(item: PendenciaAcompanhamento) {
        if (item.tipo === "FEEDBACK") {
            onNavigate("feedback");
            return;
        }
        if (item.alunoId) {
            onAbrirAluno(item.alunoId, "controle");
            return;
        }
        onNavigate(item.tipo === "TAREFA_ATRASADA" ? "tarefas" : "controleAluno");
    }

    const metricas = [
        { label: "Treinos para revisar", value: data.enviosAguardandoRevisao, icon: <BsActivity />, tone: "text-sky-600 bg-sky-500/10" },
        { label: "Relatos de dor", value: data.alertasDeDor, icon: <BsHeartPulse />, tone: "text-rose-600 bg-rose-500/10" },
        { label: "Avaliações pendentes", value: data.solicitacoesAvaliacaoPendentes, icon: <BsCalendar2Check />, tone: "text-amber-600 bg-amber-500/10" },
        { label: "Feedbacks novos", value: data.feedbacksNovos, icon: <BsBell />, tone: "text-[var(--accent-text)] bg-[var(--accent-soft)]" },
    ];

    return (
        <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border)] px-5 py-4 sm:px-6">
                <div>
                    <p className="text-[9px] font-bold uppercase tracking-[.15em] text-[var(--accent-text)]">Acompanhamento da equipe</p>
                    <h2 className="mt-1 text-[16px] font-semibold text-[var(--text-primary)]">Radar de acompanhamento</h2>
                    <p className="mt-1 text-[10px] text-[var(--text-muted)]">Sinais importantes recebidos dos alunos e ações que merecem atenção.</p>
                </div>
                <button type="button" onClick={() => onNavigate("controleAluno")} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] px-3 text-[10px] font-semibold text-[var(--accent-text)] transition hover:bg-[var(--row-hover)]">
                    Abrir central <BsArrowUpRight />
                </button>
            </header>

            <div className="grid grid-cols-2 divide-x divide-y divide-[var(--border)] sm:grid-cols-4 sm:divide-y-0">
                {metricas.map(item => (
                    <div key={item.label} className="flex min-w-0 items-center gap-3 px-4 py-4 sm:px-5">
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${item.tone}`}>{item.icon}</span>
                        <span className="min-w-0">
                            <strong className="block text-xl font-semibold tracking-tight text-[var(--text-primary)]">{item.value}</strong>
                            <span className="block text-[9px] leading-4 text-[var(--text-muted)]">{item.label}</span>
                        </span>
                    </div>
                ))}
            </div>

            <div className="border-t border-[var(--border)] px-5 py-4 sm:px-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10px] font-bold text-[var(--text-secondary)]">Próximas ações recomendadas</p>
                    <span className="text-[9px] text-[var(--text-muted)]">Atualizado {dataHora(data.geradoEm)}</span>
                </div>
                {pendencias.length ? (
                    <div className="divide-y divide-[var(--border)]">
                        {pendencias.map((item, index) => (
                            <button key={`${item.tipo}-${item.referenciaId ?? item.alunoId ?? index}`} type="button" onClick={() => abrirPendencia(item)} className="flex w-full items-center gap-3 py-3 text-left transition hover:bg-[var(--row-hover)]">
                                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--surface-secondary)] text-[var(--text-muted)]">
                                    {item.prioridade === "URGENTE" ? <BsExclamationTriangle className="text-rose-600" /> : <BsActivity />}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <strong className="block truncate text-[10px] font-semibold text-[var(--text-primary)]">{item.titulo}</strong>
                                    <span className="mt-0.5 block truncate text-[9px] text-[var(--text-muted)]">{item.nomeAluno ? `${item.nomeAluno} · ` : ""}{item.descricao}</span>
                                </span>
                                <span className={`shrink-0 rounded-full border px-2 py-1 text-[8px] font-bold ${prioridadeClass(item.prioridade)}`}>{item.prioridade}</span>
                                <BsArrowUpRight className="shrink-0 text-[11px] text-[var(--text-muted)]" />
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="flex items-center gap-3 rounded-xl bg-[var(--success-soft)] px-4 py-4">
                        <BsCheck2Circle className="shrink-0 text-[var(--success)]" />
                        <div>
                            <p className="text-[10px] font-semibold text-[var(--text-primary)]">Nenhuma ação crítica no momento.</p>
                            <p className="mt-0.5 text-[9px] text-[var(--text-muted)]">Continue acompanhando os treinos e relatos enviados pelos alunos.</p>
                        </div>
                    </div>
                )}
                {query.isError ? <p className="mt-3 text-[9px] text-amber-700">Não foi possível atualizar. Exibindo os últimos dados carregados.</p> : null}
                {query.isFetching ? <p className="mt-2 text-[9px] text-[var(--accent-text)]">Atualizando dados...</p> : null}
            </div>
        </section>
    );
}
