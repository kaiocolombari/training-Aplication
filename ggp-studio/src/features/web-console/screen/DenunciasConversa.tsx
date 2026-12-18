import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BsShieldExclamation, BsChatSquareText, BsCheckCircle, BsClockHistory } from "react-icons/bs";
import { denunciasConversaService, type DenunciaConversa as Denuncia } from "../service/denunciasConversaService";
import { LoadingState } from "../components/LoadingState";

function formatarData(value: string) {
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

export default function DenunciasConversa() {
    const client = useQueryClient();
    const [selecionada, setSelecionada] = useState<string | null>(null);
    const [parecer, setParecer] = useState("");
    const query = useQuery({ queryKey: ["admin", "denuncias-conversa"], queryFn: denunciasConversaService.listar, refetchInterval: 15_000 });
    const revisar = useMutation({
        mutationFn: ({ id, status }: { id: string; status: string }) => denunciasConversaService.revisar(id, status, parecer),
        onSuccess: async () => {
            setParecer("");
            await client.invalidateQueries({ queryKey: ["admin", "denuncias-conversa"] });
        },
    });
    const reports = query.data ?? [];
    const current = reports.find(item => item.id === selecionada) ?? reports[0] ?? null;

    return (
        <section className="space-y-5">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[var(--accent-text)]">Segurança e conduta</p><h1 className="mt-2 text-2xl font-semibold tracking-[-.04em] text-[var(--text-primary)]">Denúncias de conversas</h1><p className="mt-1 max-w-2xl text-xs leading-5 text-[var(--text-secondary)]">Área administrativa restrita. O histórico enviado pelo denunciante é preservado para análise e não fica disponível na caixa de mensagens comum.</p></div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3"><span className="block text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Pendentes</span><strong className="mt-1 block text-2xl text-[var(--text-primary)]">{reports.filter(item => item.status === "PENDENTE" || item.status === "EM_ANALISE").length}</strong></div>
            </header>
            {query.isLoading ? <div className="rounded-2xl border border-[var(--border)] p-6"><LoadingState label="Carregando denúncias..." className="text-xs" /></div> : null}
            {query.isError ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">Não foi possível carregar a fila. Verifique seu acesso administrativo e tente novamente.</div> : null}
            {!query.isLoading && !query.isError && reports.length === 0 ? <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center"><BsCheckCircle className="mx-auto text-2xl text-emerald-600"/><p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">Nenhuma denúncia recebida</p><p className="mt-1 text-xs text-[var(--text-muted)]">Novas denúncias aparecerão aqui para análise.</p></div> : null}
            {current ? (
                <div className="grid gap-4 xl:grid-cols-[minmax(260px,.72fr)_minmax(0,1.6fr)]">
                    <div className="space-y-2">
                        {reports.map(item => <button key={item.id} type="button" onClick={() => setSelecionada(item.id)} className={`w-full rounded-xl border p-4 text-left transition ${current.id === item.id ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--row-hover)]"}`}><div className="flex items-center justify-between gap-2"><span className="text-[10px] font-extrabold text-[var(--text-primary)]">{item.motivo}</span><span className="rounded-full bg-[var(--surface-secondary)] px-2 py-1 text-[8px] font-bold text-[var(--text-secondary)]">{item.status.replaceAll("_", " ")}</span></div><span className="mt-2 block text-[9px] text-[var(--text-muted)]">{formatarData(item.criadaEmUtc)}</span><span className="mt-2 block line-clamp-2 text-[10px] leading-4 text-[var(--text-secondary)]">{item.detalhes || "Sem detalhes adicionais."}</span></button>)}
                    </div>
                    <article className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><BsShieldExclamation className="text-amber-600"/><h2 className="text-sm font-bold text-[var(--text-primary)]">Registro da denúncia</h2></div><p className="mt-1 text-[9px] text-[var(--text-muted)]">{current.motivo} · enviada em {formatarData(current.criadaEmUtc)}</p></div><span className="rounded-full bg-[var(--surface-secondary)] px-3 py-1.5 text-[9px] font-bold text-[var(--text-secondary)]">{current.status.replaceAll("_", " ")}</span></div>
                        {current.detalhes ? <p className="mt-4 rounded-xl bg-[var(--surface-secondary)] p-3 text-[10px] leading-5 text-[var(--text-secondary)]">{current.detalhes}</p> : null}
                        <div className="mt-5 flex items-center gap-2"><BsChatSquareText className="text-[var(--text-muted)]"/><h3 className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">Histórico preservado ({current.historico.mensagens.length} mensagens)</h3></div>
                        <div className="mt-3 max-h-[520px] space-y-2 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3">
                            {current.historico.mensagens.map(message => <div key={message.id} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3"><div className="flex flex-wrap justify-between gap-2"><strong className="text-[9px] text-[var(--text-primary)]">{message.remetente}</strong><time className="text-[8px] text-[var(--text-muted)]">{formatarData(message.enviadaEm)}</time></div>{message.conteudo ? <p className="mt-2 whitespace-pre-wrap break-words text-[10px] leading-5 text-[var(--text-secondary)]">{message.conteudo}</p> : null}{message.anexos.map((file, index) => <p key={`${message.id}-${index}`} className="mt-2 text-[9px] text-[var(--text-muted)]">Anexo: {file.nomeOriginal} ({file.tipoConteudo})</p>)}</div>)}
                            {current.historico.mensagens.length === 0 ? <p className="p-4 text-center text-[10px] text-[var(--text-muted)]">O snapshot não contém mensagens.</p> : null}
                        </div>
                        {current.status === "PENDENTE" || current.status === "EM_ANALISE" ? <div className="mt-5 border-t border-[var(--border)] pt-4"><label className="block text-[9px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">Parecer administrativo<textarea value={parecer} onChange={event => setParecer(event.target.value)} rows={3} maxLength={2000} placeholder="Registre o que foi analisado, evidências e providências..." className="mt-2 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--input-bg)] p-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"/></label><div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={revisar.isPending || parecer.trim().length < 5} onClick={() => revisar.mutate({ id: current.id, status: "EM_ANALISE" })} className="rounded-lg border border-[var(--border)] px-3 py-2 text-[9px] font-bold text-[var(--text-secondary)] disabled:opacity-40"><BsClockHistory className="mr-1 inline"/>Em análise</button><button type="button" disabled={revisar.isPending || parecer.trim().length < 5} onClick={() => revisar.mutate({ id: current.id, status: "PROCEDENTE" })} className="rounded-lg bg-emerald-700 px-3 py-2 text-[9px] font-bold text-white disabled:opacity-40">Confirmar infração</button><button type="button" disabled={revisar.isPending || parecer.trim().length < 5} onClick={() => revisar.mutate({ id: current.id, status: "IMPROCEDENTE" })} className="rounded-lg bg-[var(--surface-secondary)] px-3 py-2 text-[9px] font-bold text-[var(--text-secondary)] disabled:opacity-40">Não confirmada</button><button type="button" disabled={revisar.isPending || parecer.trim().length < 5} onClick={() => revisar.mutate({ id: current.id, status: "ARQUIVADA" })} className="rounded-lg border border-[var(--border)] px-3 py-2 text-[9px] font-bold text-[var(--text-secondary)] disabled:opacity-40">Arquivar</button></div>{revisar.isError ? <p role="alert" className="mt-2 text-[10px] text-red-600">Não foi possível salvar a análise.</p> : null}</div> : <p className="mt-4 text-[10px] leading-5 text-[var(--text-muted)]">Parecer registrado: {current.parecerAdmin || "Sem parecer."}</p>}
                    </article>
                </div>
            ) : null}
        </section>
    );
}
