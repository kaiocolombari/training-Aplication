import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ExecucaoTreinoHistorico } from "../service/execucaoTreinoService";
import type { Treino } from "../interface/interfaceTreino";
import type { SemanaPeriodizacao } from "../interface/interfaceSemanaPeriodizacao";

type Props = {
    execucoes: ExecucaoTreinoHistorico[];
    treinos: Treino[];
    semanas: SemanaPeriodizacao[];
    isLoading?: boolean;
    error?: boolean;
    onRetry?: () => void;
};

type Periodo = "semana" | "mes" | "ano";
type Metrica = "series" | "repeticoes" | "carga" | "tonelagem";

const hojeIso = () => {
    const hoje = new Date();
    return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
};

function isoLocal(date: Date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function deslocarDias(date: Date, dias: number) {
    const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    result.setDate(result.getDate() + dias);
    return result;
}

function inicioSemana(date: Date) {
    const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
    return result;
}

function numero(value: string | number | null | undefined) {
    if (typeof value === "number") return Number.isFinite(value) ? value : 0;
    const parsed = Number.parseFloat(String(value ?? "").replace(",", "."));
    return Number.isFinite(parsed) ? parsed : 0;
}

function formatar(value: number, casas = 0) {
    return value.toLocaleString("pt-BR", { maximumFractionDigits: casas });
}

function faixaPeriodo(periodo: Periodo, deslocamento: number) {
    const hoje = new Date();
    if (periodo === "semana") {
        const inicio = inicioSemana(deslocarDias(hoje, deslocamento * 7));
        return { inicio, fim: deslocarDias(inicio, 6) };
    }
    if (periodo === "mes") {
        const referencia = new Date(hoje.getFullYear(), hoje.getMonth() + deslocamento, 1);
        return { inicio: referencia, fim: new Date(referencia.getFullYear(), referencia.getMonth() + 1, 0) };
    }
    const ano = hoje.getFullYear() + deslocamento;
    return { inicio: new Date(ano, 0, 1), fim: new Date(ano, 11, 31) };
}

function rotuloFaixa(periodo: Periodo, inicio: Date, fim: Date) {
    if (periodo === "ano") return String(inicio.getFullYear());
    const opcoes: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short" };
    return `${inicio.toLocaleDateString("pt-BR", opcoes)} – ${fim.toLocaleDateString("pt-BR", opcoes)}`;
}

function metricasDaSessao(execucoes: ExecucaoTreinoHistorico[], exercicioId: string) {
    const series = execucoes.flatMap(execucao => possuiSeriesReais(execucao)
        ? execucao.exercicios.filter(exercicio => exercicioId === "todos" || (exercicio.treinoExercicioId ?? exercicio.nome) === exercicioId)
            .flatMap(exercicio => exercicio.series.filter(serie => serie.concluida && (!serie.usouPrescricao || serie.prescricaoConfirmada)))
        : []);
    return {
        series: series.length,
        repeticoes: series.reduce((total, serie) => total + Math.max(0, serie.repeticoes), 0),
        tonelagem: series.reduce((total, serie) => total + Math.max(0, serie.carga) * Math.max(0, serie.repeticoes), 0),
        maiorCarga: series.reduce((max, serie) => Math.max(max, serie.carga), 0),
    };
}

function possuiSeriesReais(execucao: ExecucaoTreinoHistorico) {
    return execucao.statusRegistro === "registrada" && execucao.exercicios.some(exercicio => exercicio.series.some(serie =>
        (!serie.usouPrescricao || serie.prescricaoConfirmada)
        && (serie.carga > 0 || serie.repeticoes > 0),
    ));
}

function possuiDadosReais(execucao: ExecucaoTreinoHistorico) {
    return execucao.statusRegistro === "registrada" && (
        (execucao.duracaoRealCardioSegundos ?? 0) > 0
        || possuiSeriesReais(execucao)
    );
}

export default function EvolucaoExecucoes({ execucoes, treinos, semanas, isLoading, error, onRetry }: Props) {
    const [periodo, setPeriodo] = useState<Periodo>("mes");
    const [deslocamento, setDeslocamento] = useState(0);
    const [deslocamentoSemana, setDeslocamentoSemana] = useState(0);
    const [metrica, setMetrica] = useState<Metrica>("series");
    const [exercicioId, setExercicioId] = useState("todos");
    const faixa = useMemo(() => faixaPeriodo(periodo, deslocamento), [periodo, deslocamento]);
    const inicioIso = isoLocal(faixa.inicio);
    const fimIso = isoLocal(faixa.fim);
    const execucoesPeriodo = useMemo(() => execucoes.filter(item => item.data >= inicioIso && item.data <= fimIso), [execucoes, inicioIso, fimIso]);
    const opcoesExercicios = useMemo(() => {
        const nomes = new Map<string, string>();
        execucoes.flatMap(item => item.exercicios).forEach(item => nomes.set(item.treinoExercicioId ?? item.nome, item.nome));
        return [...nomes.entries()].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
    }, [execucoes]);
    const exercicioSelecionado = exercicioId === "todos" || opcoesExercicios.some(([id]) => id === exercicioId) ? exercicioId : "todos";
    const totais = useMemo(() => metricasDaSessao(execucoesPeriodo, exercicioSelecionado), [execucoesPeriodo, exercicioSelecionado]);
    const pontos = useMemo(() => {
        const dias: string[] = [];
        if (periodo === "semana") {
            for (let index = 0; index < 7; index++) dias.push(isoLocal(deslocarDias(faixa.inicio, index)));
        } else if (periodo === "mes") {
            for (let dia = 1; dia <= faixa.fim.getDate(); dia++) dias.push(isoLocal(new Date(faixa.inicio.getFullYear(), faixa.inicio.getMonth(), dia)));
        } else {
            for (let mes = 0; mes < 12; mes++) dias.push(isoLocal(new Date(faixa.inicio.getFullYear(), mes, 1)));
        }
        const agrupados = new Map<string, { valor: number; label: string }>();
        dias.forEach(data => {
            const chave = periodo === "ano" ? data.slice(0, 7) : data;
            const label = periodo === "ano"
                ? new Date(`${chave}-01T12:00:00`).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")
                : new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(" de ", "/");
            agrupados.set(chave, { valor: 0, label });
        });
        const series = execucoesPeriodo.flatMap(execucao => possuiSeriesReais(execucao)
            ? execucao.exercicios.flatMap(exercicio => exercicio.series.filter(item => item.concluida && (!item.usouPrescricao || item.prescricaoConfirmada)).map(item => ({
                data: execucao.data,
                exercicioId: exercicio.treinoExercicioId ?? exercicio.nome,
                carga: item.carga,
                repeticoes: item.repeticoes,
                tonelagem: item.carga * item.repeticoes,
            })))
            : []);
        series.forEach(serie => {
            if (exercicioSelecionado !== "todos" && serie.exercicioId !== exercicioSelecionado) return;
            const chave = periodo === "ano" ? serie.data.slice(0, 7) : serie.data;
            const ponto = agrupados.get(chave);
            if (!ponto) return;
            if (metrica === "series") ponto.valor += 1;
            if (metrica === "repeticoes") ponto.valor += serie.repeticoes;
            if (metrica === "tonelagem") ponto.valor += serie.tonelagem;
            if (metrica === "carga") ponto.valor = Math.max(ponto.valor, serie.carga);
        });
        return [...agrupados.values()];
    }, [execucoesPeriodo, exercicioSelecionado, faixa, metrica, periodo]);

    const semanaAtual = useMemo(() => faixaPeriodo("semana", deslocamentoSemana), [deslocamentoSemana]);
    const semanaInicio = isoLocal(semanaAtual.inicio);
    const semanaFim = isoLocal(semanaAtual.fim);
    const agendamentos = useMemo(() => semanas.flatMap(semana => semana.dias.flatMap(dia =>
        dia.data >= semanaInicio && dia.data <= semanaFim
            ? dia.treinoIds.filter(Boolean).map(treinoId => ({ data: dia.data, treinoId, semana: semana.numero }))
            : [],
    )), [semanas, semanaInicio, semanaFim]);
    const treinosPorId = useMemo(() => new Map(treinos.map(treino => [treino.id, treino])), [treinos]);
    const sessoesPorChave = useMemo(() => {
        const mapa = new Map<string, ExecucaoTreinoHistorico[]>();
        execucoes.filter(item => item.data >= semanaInicio && item.data <= semanaFim).forEach(item => {
            const chave = `${item.data}|${item.treinoId}`;
            mapa.set(chave, [...(mapa.get(chave) ?? []), item]);
        });
        return mapa;
    }, [execucoes, semanaInicio, semanaFim]);
    const itensSemana = agendamentos.map(item => {
        const treino = treinosPorId.get(item.treinoId);
        const sessoes = sessoesPorChave.get(`${item.data}|${item.treinoId}`) ?? [];
        const prescricaoSnapshot = sessoes.find(sessao => sessao.exercicios.some(exercicio => exercicio.seriesPrescritas > 0))?.exercicios;
        const prescritas = prescricaoSnapshot
            ? prescricaoSnapshot.reduce((total, exercicio) => total + exercicio.seriesPrescritas, 0)
            : treino?.exercicios.reduce((total, exercicio) => total + Math.max(0, Math.floor(numero(exercicio.series))), 0) ?? 0;
        const feitas = sessoes.reduce((total, sessao) => total + (sessao.statusRegistro === "registrada"
            ? sessao.exercicios.reduce((soma, exercicio) => soma + exercicio.series.filter(serie => serie.concluida && (!serie.usouPrescricao || serie.prescricaoConfirmada)).length, 0)
            : 0), 0);
        const registrada = sessoes.some(possuiDadosReais);
        const semRegistro = !registrada && sessoes.length > 0;
        const hoje = hojeIso();
        return { ...item, treino, sessoes, prescricaoSnapshot, prescritas, feitas, semRegistro, registrada, hoje };
    }).sort((a, b) => a.data.localeCompare(b.data) || (a.treino?.nome ?? "").localeCompare(b.treino?.nome ?? ""));
    const chavesAgendadas = new Set(agendamentos.map(item => `${item.data}|${item.treinoId}`));
    const sessoesForaAgenda = [...sessoesPorChave.entries()]
        .filter(([chave]) => !chavesAgendadas.has(chave))
        .map(([chave, sessoes]) => {
            const [data, treinoId] = chave.split("|");
            const treino = treinosPorId.get(treinoId);
            const prescricaoSnapshot = sessoes.find(sessao => sessao.exercicios.some(exercicio => exercicio.seriesPrescritas > 0))?.exercicios;
            const feitas = sessoes.reduce((total, sessao) => total + (sessao.statusRegistro === "registrada"
                ? sessao.exercicios.reduce((soma, exercicio) => soma + exercicio.series.filter(serie => serie.concluida && (!serie.usouPrescricao || serie.prescricaoConfirmada)).length, 0)
                : 0), 0);
            return { data, treinoId, treino, sessoes, prescricaoSnapshot, feitas, registrada: sessoes.some(possuiDadosReais), semRegistro: !sessoes.some(possuiDadosReais) };
        })
        .sort((a, b) => a.data.localeCompare(b.data));
    const totaisSemana = {
        prescritas: itensSemana.reduce((total, item) => total + item.prescritas, 0),
        feitas: itensSemana.reduce((total, item) => total + item.feitas, 0) + sessoesForaAgenda.reduce((total, item) => total + item.feitas, 0),
        sessoesRegistradas: itensSemana.filter(item => item.registrada).length + sessoesForaAgenda.filter(item => item.registrada).length,
        sessoesPrescritas: itensSemana.length,
    };

    function navegarPeriodo(direcao: number) {
        setDeslocamento(valor => valor + direcao);
    }

    return (
        <div className="space-y-5">
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-[.14em] text-[var(--accent-text)]">EXECUÇÃO REAL</p>
                        <h4 className="mt-1 text-[14px] font-semibold text-[var(--text-primary)]">Evolução de treino</h4>
                        <p className="mt-1 text-[10px] text-[var(--text-muted)]">Somente séries, repetições e cargas registradas pelo aluno no aplicativo. Sem projeções.</p>
                    </div>
                    <div className="flex rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-1">
                        {([ ["semana", "Semana"], ["mes", "Mês"], ["ano", "Ano"] ] as const).map(([value, label]) => (
                            <button key={value} type="button" onClick={() => { setPeriodo(value); setDeslocamento(0); }} className={`rounded-lg px-3 py-2 text-[9px] font-semibold ${periodo === value ? "bg-[var(--surface)] text-[var(--text-primary)] shadow-sm" : "text-[var(--text-muted)]"}`}>{label}</button>
                        ))}
                    </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <button type="button" onClick={() => navegarPeriodo(-1)} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)] text-[var(--text-secondary)]">‹</button>
                        <strong className="min-w-32 text-center text-[11px] text-[var(--text-primary)]">{rotuloFaixa(periodo, faixa.inicio, faixa.fim)}</strong>
                        <button type="button" onClick={() => navegarPeriodo(1)} disabled={deslocamento >= 0} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)] text-[var(--text-secondary)] disabled:opacity-35">›</button>
                    </div>
                    <select value={exercicioSelecionado} onChange={event => setExercicioId(event.target.value)} className="h-9 min-w-48 rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] px-3 text-[10px] text-[var(--text-primary)]">
                        <option value="todos">Geral · todos os exercícios</option>
                        {opcoesExercicios.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
                    </select>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                        ["Séries realizadas", formatar(totais.series), "Séries concluídas e registradas"],
                        ["Repetições", formatar(totais.repeticoes), "Repetições informadas"],
                        ["Tonelagem", `${formatar(totais.tonelagem, 1)} kg`, "Carga × repetições registradas"],
                        ["Maior carga", `${formatar(totais.maiorCarga, 1)} kg`, "Maior valor registrado no período"],
                    ].map(([label, value, detail]) => <div key={label} className="rounded-xl bg-[var(--surface-secondary)] p-3"><p className="text-[9px] text-[var(--text-muted)]">{label}</p><p className="mt-1 text-[19px] font-semibold tabular-nums text-[var(--text-primary)]">{value}</p><p className="mt-1 text-[8px] text-[var(--text-muted)]">{detail}</p></div>)}
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                    {([ ["series", "Séries"], ["repeticoes", "Repetições"], ["carga", "Carga máxima"], ["tonelagem", "Tonelagem"] ] as const).map(([value, label]) => <button key={value} type="button" onClick={() => setMetrica(value)} className={`rounded-full border px-3 py-2 text-[9px] font-semibold ${metrica === value ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]" : "border-[var(--border)] text-[var(--text-muted)]"}`}>{label}</button>)}
                </div>
                {isLoading ? <div className="mt-5 h-56 animate-pulse rounded-xl bg-[var(--surface-secondary)]" /> : error ? <div className="mt-5 rounded-xl border border-[var(--danger)]/20 bg-[var(--danger-soft)] p-4 text-[10px] text-[var(--danger)]">Não foi possível carregar o histórico de execução. <button type="button" onClick={onRetry} className="font-bold underline">Tentar novamente</button></div> : !pontos.some(ponto => ponto.valor > 0) ? <div className="mt-5 rounded-xl border border-dashed border-[var(--border-strong)] p-8 text-center"><p className="text-[12px] font-semibold text-[var(--text-primary)]">Não há valores reais para esta métrica neste período</p><p className="mt-1 text-[10px] text-[var(--text-muted)]">Sessões sem dados reais não entram no gráfico; a prescrição não é usada como substituta.</p></div> : <div className="mt-4 h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={pontos} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}>
                            <defs><linearGradient id="execucaoEvolutionFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity={0.28} /><stop offset="100%" stopColor="var(--accent)" stopOpacity={0.02} /></linearGradient></defs>
                            <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
                            <XAxis dataKey="label" tick={{ fill: "var(--text-muted)", fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={10} />
                            <YAxis tick={{ fill: "var(--text-muted)", fontSize: 9 }} axisLine={false} tickLine={false} allowDecimals={false} />
                            <Tooltip formatter={(value) => [formatar(Number(value), 1), metrica === "carga" ? "kg" : metrica === "tonelagem" ? "kg total" : metrica === "series" ? "séries" : "repetições"]} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--surface)", fontSize: 10 }} />
                            <Area type="monotone" dataKey="valor" stroke="var(--accent)" strokeWidth={2.5} fill="url(#execucaoEvolutionFill)" connectNulls={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>}
                {metrica === "carga" && exercicioSelecionado === "todos" ? <p className="mt-1 text-[9px] text-[var(--text-muted)]">A carga máxima geral reúne movimentos diferentes; selecione um exercício para analisar a evolução de carga de forma comparável.</p> : null}
            </section>

            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-[var(--accent-text)]">PRESCRITO × REALIZADO</p><h4 className="mt-1 text-[14px] font-semibold text-[var(--text-primary)]">Realização semanal</h4><p className="mt-1 text-[10px] text-[var(--text-muted)]">Sessões previstas na periodização comparadas com os registros recebidos do mobile.</p></div>
                    <div className="flex items-center gap-2"><button type="button" onClick={() => setDeslocamentoSemana(valor => valor - 1)} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)]">‹</button><span className="text-[10px] font-semibold text-[var(--text-primary)]">{rotuloFaixa("semana", semanaAtual.inicio, semanaAtual.fim)}</span><button type="button" onClick={() => setDeslocamentoSemana(valor => Math.min(0, valor + 1))} disabled={deslocamentoSemana >= 0} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)] disabled:opacity-35">›</button></div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                        ["Treinos prescritos", totaisSemana.sessoesPrescritas],
                        ["Treinos com registro", totaisSemana.sessoesRegistradas],
                        ["Séries prescritas", totaisSemana.prescritas],
                        ["Séries realizadas", totaisSemana.feitas],
                    ].map(([label, value]) => <div key={label} className="rounded-xl bg-[var(--surface-secondary)] p-3"><p className="text-[9px] text-[var(--text-muted)]">{label}</p><p className="mt-1 text-[20px] font-semibold tabular-nums text-[var(--text-primary)]">{value}</p></div>)}
                </div>
                {itensSemana.length ? <div className="mt-4 space-y-2">
                    {itensSemana.map(item => {
        const estado = item.semRegistro ? (item.sessoes.some(sessao => sessao.statusRegistro === "concluida_sem_registro") ? "Não informou execução" : "Sem dados reais confirmados") : item.registrada ? "Execução registrada" : item.data > item.hoje ? "Agendado" : "Sem sessão registrada";
                        const cor = item.semRegistro ? "border-amber-500/30 bg-amber-500/5" : item.registrada ? "border-[var(--accent)]/30 bg-[var(--accent-soft)]/40" : "border-[var(--border)] bg-[var(--surface-secondary)]";
                        return <article key={`${item.data}|${item.treinoId}`} className={`rounded-xl border p-3 ${cor}`}>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div><p className="text-[10px] font-semibold text-[var(--text-primary)]">{new Date(`${item.data}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "short" })} · {item.treino?.nome ?? "Treino arquivado"}</p><p className={`mt-1 text-[9px] font-bold ${item.semRegistro ? "text-amber-700" : item.registrada ? "text-[var(--accent-text)]" : "text-[var(--text-muted)]"}`}>{estado}</p></div>
                                <div className="text-right"><p className="text-[10px] font-semibold text-[var(--text-primary)]">{item.feitas}/{item.prescritas} séries</p><p className="mt-0.5 text-[8px] text-[var(--text-muted)]">realizadas / prescritas</p></div>
                            </div>
                            {item.semRegistro ? <div className="mt-2 rounded-lg bg-[var(--surface)]/70 px-3 py-2 text-[9px] leading-4 text-[var(--text-secondary)]"><p>O aluno encerrou a sessão sem enviar os dados realizados. <span className="font-semibold">Prescrição de referência: {item.prescritas} séries</span>{item.prescricaoSnapshot?.length ? ` · ${item.prescricaoSnapshot.length} exercícios` : item.treino?.exercicios.length ? ` · ${item.treino.exercicios.length} exercícios` : ""}.</p>{item.prescricaoSnapshot?.length ? <details className="mt-2"><summary className="cursor-pointer font-semibold text-[var(--text-muted)]">Consultar prescrição salva nesta sessão</summary><div className="mt-2 space-y-1.5">{item.prescricaoSnapshot.map(exercicio => <div key={exercicio.id} className="border-t border-[var(--border)]/70 pt-1.5"><div className="flex flex-wrap justify-between gap-x-3"><span className="font-medium">{exercicio.nome}</span><span className="text-[var(--text-muted)]">{exercicio.seriesPrescritas} séries</span></div><p className="mt-1 text-[8px] text-[var(--text-muted)]">{exercicio.series.map(serie => `${serie.repeticoesPrescritas ?? "reps —"} · ${serie.cargaPrescrita != null ? `${formatar(serie.cargaPrescrita, 1)} kg` : "carga —"}${serie.rirPrescrito != null ? ` · RIR ${serie.rirPrescrito}` : ""}`).join(" / ")}</p></div>)}</div></details> : item.treino?.exercicios.length ? <details className="mt-2"><summary className="cursor-pointer font-semibold text-[var(--text-muted)]">Consultar prescrição atual (referência)</summary><div className="mt-2 space-y-1.5">{item.treino.exercicios.map(exercicio => <div key={exercicio.id} className="flex flex-wrap justify-between gap-x-3 border-t border-[var(--border)]/70 pt-1.5"><span className="font-medium">{exercicio.exercicio}</span><span className="text-[var(--text-muted)]">{exercicio.series || "—"} séries · {exercicio.repeticoes || "—"} reps · {exercicio.carga || "—"} kg</span></div>)}</div></details> : null}</div> : item.registrada ? <p className="mt-2 text-[9px] text-[var(--text-secondary)]">{item.sessoes.length} sessão(ões) encerrada(s) · {item.sessoes.filter(sessao => sessao.statusRegistro === "concluida_sem_registro").length} sem dados informados.</p> : <p className="mt-2 text-[9px] text-[var(--text-muted)]">A prescrição permanece como planejamento; não há dados de execução recebidos.</p>}
                        </article>;
                })}
                </div> : <div className="mt-4 rounded-xl border border-dashed border-[var(--border-strong)] p-7 text-center"><p className="text-[11px] font-semibold text-[var(--text-primary)]">Nenhum treino prescrito nesta semana</p><p className="mt-1 text-[9px] text-[var(--text-muted)]">Quando houver dias e treinos associados na periodização, a realização aparecerá aqui.</p></div>}
                {sessoesForaAgenda.length ? <div className="mt-4"><p className="mb-2 text-[9px] font-bold uppercase tracking-[.12em] text-[var(--text-muted)]">Sessões realizadas fora dos dias prescritos</p><div className="space-y-2">{sessoesForaAgenda.map(item => <article key={`${item.data}|${item.treinoId}`} className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[10px] font-semibold text-[var(--text-primary)]">{new Date(`${item.data}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "short" })} · {item.treino?.nome ?? "Treino fora da periodização"}</p><p className="mt-1 text-[9px] text-[var(--text-muted)]">{item.registrada ? "Execução registrada" : "Execução não informada"} · fora do dia previsto</p></div><p className="text-[10px] font-semibold text-[var(--text-primary)]">{item.feitas} séries realizadas</p></div>{item.semRegistro && item.prescricaoSnapshot?.length ? <p className="mt-2 text-[8px] text-[var(--text-muted)]">Prescrição salva: {item.prescricaoSnapshot.reduce((total, exercicio) => total + exercicio.seriesPrescritas, 0)} séries.</p> : null}</article>)}</div></div> : null}
            </section>
        </div>
    );
}
