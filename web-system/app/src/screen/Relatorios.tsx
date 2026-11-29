import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
    BsBarChart,
    BsClipboard2Pulse,
    BsPeople,
    BsPersonPlus,
    BsActivity,
    BsFileEarmarkText,
    BsDownload,
} from "react-icons/bs";
import { relatoriosService } from "../service/relatoriosService";
import { useAuth } from "../context/authContext";
import { LoadingState } from "../components/LoadingState";

const dataLocalISO = (data: Date) => `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(data.getDate()).padStart(2, "0")}`;
const hojeISO = () => dataLocalISO(new Date());
const inicioPadrao = () => {
    const data = new Date();
    data.setDate(data.getDate() - 29);
    return dataLocalISO(data);
};

export default function Relatorios() {
    const { user } = useAuth();
    const [inicio, setInicio] = useState(inicioPadrao);
    const [fim, setFim] = useState(hojeISO);
    const [periodoRapido, setPeriodoRapido] = useState<number | null>(30);
    const relatorio = useQuery({
        queryKey: ["relatorios", inicio, fim],
        queryFn: () => relatoriosService.obter(inicio, fim),
        enabled: Boolean(inicio && fim && inicio <= fim),
    });
    const dados = relatorio.data;
    const coberturaFicha = dados?.totalAlunos
        ? Math.round((dados.alunosComFichaTecnica / dados.totalAlunos) * 100)
        : 0;
    const maximo = Math.max(
        1,
        ...(dados?.evolucaoMensal ?? []).flatMap(item => [
            item.alunosNovos,
            item.avaliacoesCriadas,
            item.treinosCriados,
            item.execucoes,
        ]),
    );

    function aplicarPeriodo(dias: number) {
        const final = new Date();
        const inicial = new Date(final);
        inicial.setDate(inicial.getDate() - (dias - 1));
        setInicio(dataLocalISO(inicial));
        setFim(dataLocalISO(final));
        setPeriodoRapido(dias);
    }

    function exportarCsv() {
        if (!dados) return;
        const linhas: Array<Array<string | number>> = [
            ["Relatório da equipe", `${dados.inicio} até ${dados.fim}`],
            [],
            ["Indicador", "Período atual", "Período anterior"],
            ["Alunos cadastrados", dados.totalAlunos, "—"],
            ["Alunos com ficha técnica", dados.alunosComFichaTecnica, "—"],
            ["Alunos sem ficha técnica", dados.alunosSemFichaTecnica, "—"],
            ["Cobertura de ficha técnica (%)", coberturaFicha, "—"],
            ["Cadastros em análise", dados.cadastrosEmAnalise, "—"],
            ["Treinos ativos", dados.treinosAtivos, "—"],
            ["Avaliações ativas", dados.avaliacoesAtivas, "—"],
            ["Novos alunos", dados.alunosNovosNoPeriodo, dados.alunosNovosPeriodoAnterior],
            ["Avaliações criadas", dados.avaliacoesCriadasNoPeriodo, dados.avaliacoesCriadasPeriodoAnterior],
            ["Treinos criados", dados.treinosCriadosNoPeriodo, dados.treinosCriadosPeriodoAnterior],
            ["Execuções registradas", dados.execucoesNoPeriodo, dados.execucoesPeriodoAnterior],
            [],
            ["Mês", "Novos alunos", "Avaliações", "Treinos", "Execuções"],
            ...dados.evolucaoMensal.map(item => [item.mes, item.alunosNovos, item.avaliacoesCriadas, item.treinosCriados, item.execucoes]),
        ];
        const csv = linhas.map(linha => linha.map(valor => `"${String(valor ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
        const arquivo = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(arquivo);
        const link = document.createElement("a");
        link.href = url;
        link.download = `relatorio-equipe-${dados.inicio}-${dados.fim}.csv`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    const comparativos = dados ? [
        { titulo: "Novos alunos", atual: dados.alunosNovosNoPeriodo, anterior: dados.alunosNovosPeriodoAnterior },
        { titulo: "Avaliações criadas", atual: dados.avaliacoesCriadasNoPeriodo, anterior: dados.avaliacoesCriadasPeriodoAnterior },
        { titulo: "Treinos criados", atual: dados.treinosCriadosNoPeriodo, anterior: dados.treinosCriadosPeriodoAnterior },
        { titulo: "Execuções", atual: dados.execucoesNoPeriodo, anterior: dados.execucoesPeriodoAnterior },
    ] : [];

    const indicadores = [
        {
            titulo: user?.tipo === "ADMIN" ? "Alunos cadastrados" : "Alunos da equipe",
            valor: dados?.totalAlunos,
            descricao:
                user?.tipo === "ADMIN" ? "Contas aprovadas no sistema" : "Contas aprovadas disponíveis para a equipe",
            icone: <BsPeople />,
            tom: "accent",
        },
        {
            titulo: "Sem ficha técnica",
            valor: dados?.alunosSemFichaTecnica,
            descricao: "Precisam iniciar o preenchimento",
            icone: <BsFileEarmarkText />,
            tom: "warning",
        },
        {
            titulo: "Fichas cadastradas",
            valor: dados?.alunosComFichaTecnica,
            descricao: "Com avaliação, anamnese ou treino",
            icone: <BsClipboard2Pulse />,
            tom: "success",
        },
        {
            titulo: "Em análise",
            valor: dados?.cadastrosEmAnalise,
            descricao: `${dados?.cadastrosAguardandoFormulario ?? 0} aguardando formulário`,
            icone: <BsPersonPlus />,
            tom: "info",
        },
        {
            titulo: "Treinos ativos",
            valor: dados?.treinosAtivos,
            descricao: "Prescrições ativas",
            icone: <BsActivity />,
            tom: "accent",
        },
        {
            titulo: "Avaliações ativas",
            valor: dados?.avaliacoesAtivas,
            descricao: "Avaliações físicas registradas",
            icone: <BsBarChart />,
            tom: "accent",
        },
        {
            titulo: "Cobertura de ficha",
            valor: dados ? `${coberturaFicha}%` : undefined,
            descricao: `${dados?.alunosComFichaTecnica ?? 0} de ${dados?.totalAlunos ?? 0} alunos com ficha`,
            icone: <BsClipboard2Pulse />,
            tom: "success",
        },
        {
            titulo: "Novos alunos no período",
            valor: dados?.alunosNovosNoPeriodo,
            descricao: "Cadastros aprovados dentro do intervalo",
            icone: <BsPersonPlus />,
            tom: "info",
        },
        {
            titulo: "Execuções no período",
            valor: dados?.execucoesNoPeriodo,
            descricao: "Sessões registradas pelos alunos",
            icone: <BsActivity />,
            tom: "accent",
        },
    ] as const;

    return (
        <section className="mx-auto w-full max-w-[1440px] space-y-6">
            <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-6">
                <div>
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[.18em] text-[var(--accent-text)]">
                        Treinamento / Indicadores
                    </p>
                    <h1 className="text-[28px] font-semibold tracking-[-.045em] text-[var(--text-primary)]">
                        Relatórios
                    </h1>
                    <p className="mt-1.5 max-w-2xl text-[12px] leading-5 text-[var(--text-secondary)]">
                        Acompanhe o conjunto de alunos da equipe, o preenchimento das fichas e a evolução
                        operacional da equipe.
                    </p>
                </div>
                <div className="grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:items-end">
                        <label className="grid gap-1 text-[9px] font-semibold text-[var(--text-muted)]">
                            De
                            <input
                                type="date"
                                value={inicio}
                                max={fim || undefined}
                                onChange={event => { setInicio(event.target.value); setPeriodoRapido(null); }}
                                className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-2 text-[11px] text-[var(--text-primary)]"
                            />
                        </label>
                        <label className="grid gap-1 text-[9px] font-semibold text-[var(--text-muted)]">
                            Até
                            <input
                                type="date"
                                value={fim}
                                min={inicio || undefined}
                                onChange={event => { setFim(event.target.value); setPeriodoRapido(null); }}
                                className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-2 text-[11px] text-[var(--text-primary)]"
                            />
                        </label>
                    </div>
                    <button
                        type="button"
                        onClick={exportarCsv}
                        disabled={!dados}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-3 text-[10px] font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <BsDownload /> Exportar CSV
                    </button>
                </div>
            </header>

            <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[9px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Período rápido</span>
                {[7, 30, 90, 365].map(dias => (
                    <button
                        key={dias}
                        type="button"
                        aria-pressed={periodoRapido === dias}
                        onClick={() => aplicarPeriodo(dias)}
                        className={`rounded-lg px-3 py-2 text-[10px] font-semibold transition ${periodoRapido === dias ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--accent)]"}`}
                    >
                        {dias === 365 ? "12 meses" : `${dias} dias`}
                    </button>
                ))}
                <span className="ml-auto text-[9px] text-[var(--text-muted)]">Comparação automática com o período anterior de mesma duração</span>
            </div>

            {inicio && fim && inicio > fim && (
                <p
                    role="alert"
                    className="rounded-lg bg-[var(--danger-soft)] p-3 text-xs text-[var(--danger)]"
                >
                    A data inicial não pode ser posterior à data final.
                </p>
            )}
            {relatorio.isLoading && (
                <LoadingState label="Consolidando indicadores..." className="py-10" />
            )}
            {relatorio.isError && (
                <p
                    role="alert"
                    className="rounded-xl border border-[var(--danger)]/20 bg-[var(--danger-soft)] p-4 text-xs text-[var(--danger)]"
                >
                    Não foi possível carregar os relatórios.
                </p>
            )}

            {dados && (
                <>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        {indicadores.map(item => (
                            <article
                                key={item.titulo}
                                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-[10px] font-medium text-[var(--text-muted)]">
                                            {item.titulo}
                                        </p>
                                        <p className="mt-1 text-[26px] font-semibold tracking-[-.05em] text-[var(--text-primary)]">
                                            {item.valor ?? "—"}
                                        </p>
                                    </div>
                                    <span
                                        className={`grid h-10 w-10 place-items-center rounded-xl ${item.tom === "warning" ? "bg-amber-500/10 text-amber-600" : item.tom === "success" ? "bg-[var(--success-soft)] text-[var(--success)]" : item.tom === "info" ? "bg-sky-500/10 text-sky-600" : "bg-[var(--accent-soft)] text-[var(--accent)]"}`}
                                    >
                                        {item.icone}
                                    </span>
                                </div>
                                <p className="mt-2 text-[10px] text-[var(--text-muted)]">
                                    {item.descricao}
                                </p>
                            </article>
                        ))}
                    </div>

                    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
                        <div className="flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <p className="text-[9px] font-bold uppercase tracking-[.15em] text-[var(--accent-text)]">Leitura de desempenho</p>
                                <h2 className="mt-1 text-sm font-semibold text-[var(--text-primary)]">Comparativo com o período anterior</h2>
                            </div>
                            <span className="text-[9px] text-[var(--text-muted)]">Intervalos com a mesma quantidade de dias</span>
                        </div>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            {comparativos.map(item => {
                                const variacao = item.anterior === 0
                                    ? item.atual > 0 ? "Novo movimento" : "Sem registros"
                                    : `${item.atual > item.anterior ? "+" : ""}${(((item.atual - item.anterior) / item.anterior) * 100).toFixed(1)}%`;
                                const cor = item.anterior === 0
                                    ? "text-[var(--text-muted)]"
                                    : item.atual > item.anterior
                                        ? "text-[var(--success)]"
                                        : item.atual < item.anterior
                                            ? "text-rose-600"
                                            : "text-[var(--text-muted)]";
                                return (
                                    <article key={item.titulo} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
                                        <p className="text-[10px] font-medium text-[var(--text-muted)]">{item.titulo}</p>
                                        <div className="mt-2 flex items-end justify-between gap-2">
                                            <strong className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">{item.atual}</strong>
                                            <span className={`text-[10px] font-bold ${cor}`}>{variacao}</span>
                                        </div>
                                        <p className="mt-2 text-[9px] text-[var(--text-muted)]">Anterior: {item.anterior}</p>
                                    </article>
                                );
                            })}
                        </div>
                    </section>

                    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,.8fr)]">
                        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                                        Evolução operacional
                                    </h2>
                                    <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                                        Evolução mensal dentro do período selecionado
                                    </p>
                                </div>
                                <span className="rounded-md bg-[var(--surface-tertiary)] px-2 py-1 text-[9px] font-semibold text-[var(--text-secondary)]">
                                    Série mensal
                                </span>
                            </div>
                            <div className="mt-6 overflow-x-auto pb-2">
                                <div className="grid min-w-[420px] gap-2 sm:gap-4" style={{ gridTemplateColumns: `repeat(${Math.max(1, dados.evolucaoMensal.length)}, minmax(0, 1fr))` }}>
                                {(dados.evolucaoMensal ?? []).map(item => (
                                    <div
                                        key={item.mes}
                                        className="flex min-w-0 flex-col items-center gap-2"
                                    >
                                        <div className="flex h-36 w-full items-end justify-center gap-0.5 sm:gap-1">
                                            {[
                                                {
                                                    valor: item.alunosNovos,
                                                    cor: "bg-[var(--accent)]",
                                                    label: "Alunos",
                                                },
                                                {
                                                    valor: item.avaliacoesCriadas,
                                                    cor: "bg-sky-500",
                                                    label: "Avaliações",
                                                },
                                                {
                                                    valor: item.treinosCriados,
                                                    cor: "bg-amber-500",
                                                    label: "Treinos",
                                                },
                                                {
                                                    valor: item.execucoes,
                                                    cor: "bg-emerald-500",
                                                    label: "Execuções",
                                                },
                                            ].map(barra => (
                                                <div
                                                    key={barra.label}
                                                    title={`${barra.label}: ${barra.valor}`}
                                                    className={`w-full max-w-5 rounded-t-sm ${barra.cor} opacity-90`}
                                                    style={{
                                                        height: `${barra.valor === 0 ? 2 : Math.max(5, (barra.valor / maximo) * 100)}%`,
                                                    }}
                                                />
                                            ))}
                                        </div>
                                        <span className="truncate text-[9px] text-[var(--text-muted)]">
                                            {item.mes}
                                        </span>
                                    </div>
                                ))}
                                </div>
                            </div>
                            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--border)] pt-4">
                                {[
                                    { label: "Alunos", cor: "bg-[var(--accent)]" },
                                    { label: "Avaliações", cor: "bg-sky-500" },
                                    { label: "Treinos", cor: "bg-amber-500" },
                                    { label: "Execuções", cor: "bg-emerald-500" },
                                ].map(item => (
                                    <span
                                        key={item.label}
                                        className="inline-flex items-center gap-1.5 text-[9px] text-[var(--text-secondary)]"
                                    >
                                        <span className={`h-2 w-2 rounded-sm ${item.cor}`} />
                                        {item.label}
                                    </span>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
                            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                                Atividade no período
                            </h2>
                            <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                                {new Date(`${dados.inicio}T12:00:00`).toLocaleDateString("pt-BR")}{" "}
                                até {new Date(`${dados.fim}T12:00:00`).toLocaleDateString("pt-BR")}
                            </p>
                            <div className="mt-5 space-y-4">
                                <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                                    <span className="text-[11px] text-[var(--text-secondary)]">
                                        Novos alunos
                                    </span>
                                    <strong className="text-lg text-[var(--text-primary)]">
                                        {dados.alunosNovosNoPeriodo}
                                    </strong>
                                </div>
                                <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                                    <span className="text-[11px] text-[var(--text-secondary)]">
                                        Execuções registradas
                                    </span>
                                    <strong className="text-lg text-[var(--text-primary)]">
                                        {dados.execucoesNoPeriodo}
                                    </strong>
                                </div>
                                <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                                    <span className="text-[11px] text-[var(--text-secondary)]">Avaliações criadas</span>
                                    <strong className="text-lg text-[var(--text-primary)]">{dados.avaliacoesCriadasNoPeriodo}</strong>
                                </div>
                                <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                                    <span className="text-[11px] text-[var(--text-secondary)]">Treinos criados</span>
                                    <strong className="text-lg text-[var(--text-primary)]">{dados.treinosCriadosNoPeriodo}</strong>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-[11px] text-[var(--text-secondary)]">
                                        Alunos sem ficha técnica
                                    </span>
                                    <strong className="text-lg text-amber-600">
                                        {dados.alunosSemFichaTecnica}
                                    </strong>
                                </div>
                                <div className="border-t border-[var(--border)] pt-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-[11px] text-[var(--text-secondary)]">Cobertura de ficha técnica</span>
                                        <strong className="text-sm text-[var(--text-primary)]">{coberturaFicha}%</strong>
                                    </div>
                                    <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-[var(--surface-tertiary)]">
                                        <div className="h-full bg-[var(--success)] transition-[width]" style={{ width: `${coberturaFicha}%` }} />
                                        <div className="h-full bg-amber-500/70" style={{ width: `${100 - coberturaFicha}%` }} />
                                    </div>
                                    <p className="mt-2 text-[9px] text-[var(--text-muted)]">{dados.alunosComFichaTecnica} com ficha · {dados.alunosSemFichaTecnica} sem ficha</p>
                                </div>
                            </div>
                        </section>
                    </div>

                    <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                        <div className="border-b border-[var(--border)] px-5 py-4 sm:px-6">
                            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Detalhamento mensal</h2>
                            <p className="mt-1 text-[10px] text-[var(--text-muted)]">Valores usados no gráfico do período selecionado</p>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[620px] text-left">
                                <thead className="bg-[var(--surface-secondary)] text-[9px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                                    <tr>
                                        <th className="px-5 py-3">Mês</th>
                                        <th className="px-4 py-3 text-right">Alunos</th>
                                        <th className="px-4 py-3 text-right">Avaliações</th>
                                        <th className="px-4 py-3 text-right">Treinos</th>
                                        <th className="px-5 py-3 text-right">Execuções</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--border)]">
                                    {dados.evolucaoMensal.map(item => (
                                        <tr key={item.mes} className="text-[11px] text-[var(--text-secondary)]">
                                            <td className="px-5 py-3 font-semibold text-[var(--text-primary)]">{item.mes}</td>
                                            <td className="px-4 py-3 text-right tabular-nums">{item.alunosNovos}</td>
                                            <td className="px-4 py-3 text-right tabular-nums">{item.avaliacoesCriadas}</td>
                                            <td className="px-4 py-3 text-right tabular-nums">{item.treinosCriados}</td>
                                            <td className="px-5 py-3 text-right tabular-nums">{item.execucoes}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                    <p className="text-[10px] leading-5 text-[var(--text-muted)]">
                        Os indicadores de alunos, avaliações e treinos respeitam os vínculos ativos
                        do usuário. Cadastros em análise representam solicitações pendentes da
                        equipe e podem ainda estar aguardando o formulário inicial.
                    </p>
                </>
            )}
        </section>
    );
}
