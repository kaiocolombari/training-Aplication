import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BsArrowClockwise, BsClipboard, BsClockHistory, BsEye, BsEyeSlash, BsLink45Deg, BsPeople, BsPlusLg, BsShieldCheck, BsXCircle } from "react-icons/bs";
import { useAuth } from "../context/authContext";
import { ApiError } from "../service/api";
import { conviteService, type ConviteResumo } from "../service/conviteService";
import { LoadingState } from "../components/LoadingState";

function data(value: string) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString("pt-BR");
}

function ConviteLinkRow({ item, url, loading, onReveal, onCopy }: {
    item: ConviteResumo;
    url?: string;
    loading: boolean;
    onReveal: (id: string) => void;
    onCopy: (id: string) => void;
}) {
    return <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3">
        <div className="min-w-[180px] flex-1"><p className="text-[10px] font-semibold text-[var(--text-primary)]">{item.apelido}</p><p className="mt-1 text-[9px] text-[var(--text-muted)]">{item.utilizacoes} cadastros · expira {data(item.expiraEm)}</p><input aria-label={`Link do convite ${item.apelido}`} readOnly value={url ?? "********"} className="mt-2 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[10px] text-[var(--text-secondary)]" /></div>
        <button type="button" onClick={() => onReveal(item.id)} disabled={loading || !item.linkDisponivel} title={url ? "Ocultar link" : "Revelar link"} className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] px-3 py-2 text-[10px] font-semibold text-[var(--text-secondary)] disabled:opacity-40">{url ? <BsEyeSlash size={13}/> : <BsEye size={13}/>} {url ? "Ocultar" : "Revelar"}</button>
        <button type="button" onClick={() => onCopy(item.id)} disabled={loading || !item.linkDisponivel} className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-3 py-2 text-[10px] font-bold text-white disabled:opacity-40"><BsClipboard size={13}/> Copiar</button>
        {!item.linkDisponivel && <p className="w-full text-[9px] text-[var(--text-muted)]">Link legado não recuperável. Crie um novo convite para obter um link consultável.</p>}
    </div>;
}

export default function ConvitesEquipe() {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const admin = user?.tipo === "ADMIN";
    const [apelido, setApelido] = useState("");
    const [nomePersonal, setNomePersonal] = useState("");
    const [linkCriado, setLinkCriado] = useState("");
    const [erro, setErro] = useState("");
    const [sucesso, setSucesso] = useState("");
    const [pagina, setPagina] = useState<"ativos" | "historico">("ativos");
    const [linksRevelados, setLinksRevelados] = useState<Record<string, string>>({});
    const [carregandoLinkId, setCarregandoLinkId] = useState<string | null>(null);

    const meus = useQuery({ queryKey: ["convites", "meus"], queryFn: conviteService.meus, enabled: Boolean(user) });
    const historico = useQuery({ queryKey: ["convites", "historico"], queryFn: conviteService.historico, enabled: Boolean(user) });
    const criar = useMutation({
        mutationFn: () => conviteService.criar(apelido.trim(), admin && !user?.personalId ? nomePersonal.trim() : undefined),
        onSuccess: async convite => {
            const url = `${window.location.origin}/convite/${convite.token}`;
            setLinkCriado(url);
            setErro("");
            setSucesso("Link criado. Copie e envie diretamente à pessoa convidada.");
            setApelido("");
            setNomePersonal("");
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["convites", "meus"] }),
                queryClient.invalidateQueries({ queryKey: ["convites", "historico"] }),
                queryClient.invalidateQueries({ queryKey: ["personais"] }),
                queryClient.invalidateQueries({ queryKey: ["auth", "me"] }),
            ]);
        },
        onError: error => setErro(error instanceof ApiError ? error.message : "Não foi possível criar o convite."),
    });
    const revogar = useMutation({
        mutationFn: conviteService.revogar,
        onSuccess: async () => {
            setSucesso("Convite revogado. O link não poderá ser utilizado em novos cadastros.");
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["convites", "meus"] }),
                queryClient.invalidateQueries({ queryKey: ["convites", "historico"] }),
            ]);
        },
        onError: error => setErro(error instanceof ApiError ? error.message : "Não foi possível revogar o convite."),
    });
    const personaisVisiveis = historico.data ?? [];
    const linksAtivos = (meus.data ?? []).filter(item => item.ativo);
    const renderLinkConvite = (item: ConviteResumo) => <ConviteLinkRow
        key={item.id}
        item={item}
        url={linksRevelados[item.id]}
        loading={carregandoLinkId === item.id}
        onReveal={id => void revelarConvite(id)}
        onCopy={id => void copiarConvite(id)}
    />;

    async function copiar(value: string) {
        try {
            await navigator.clipboard.writeText(value);
            setSucesso("Link copiado para a área de transferência.");
            setErro("");
        } catch {
            setErro("Não foi possível copiar automaticamente. Selecione o link e copie manualmente.");
        }
    }

    async function obterUrlConvite(id: string) {
        const existente = linksRevelados[id];
        if (existente) return existente;
        const { token } = await conviteService.link(id);
        return `${window.location.origin}/convite/${token}`;
    }

    async function revelarConvite(id: string) {
        if (linksRevelados[id]) {
            setLinksRevelados(current => { const next = { ...current }; delete next[id]; return next; });
            return;
        }
        setCarregandoLinkId(id);
        try {
            const url = await obterUrlConvite(id);
            setLinksRevelados(current => ({ ...current, [id]: url }));
            setErro("");
        } catch (cause) {
            setErro(cause instanceof ApiError ? cause.message : "Não foi possível recuperar este link de convite.");
        } finally {
            setCarregandoLinkId(null);
        }
    }

    async function copiarConvite(id: string) {
        setCarregandoLinkId(id);
        try {
            await copiar(await obterUrlConvite(id));
        } catch (cause) {
            setErro(cause instanceof ApiError ? cause.message : "Não foi possível recuperar este link de convite.");
        } finally {
            setCarregandoLinkId(null);
        }
    }

    return (
        <section className="w-full max-w-[1200px] space-y-6">
            <header className="border-b border-[var(--border)] pb-6">
                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[var(--accent-text)]">Workspace / Entrada de alunos</p>
                <h1 className="mt-2 text-[30px] font-semibold tracking-[-.045em] text-[var(--text-primary)]">{admin ? "Convites da equipe" : "Meus links de convite"}</h1>
                <p className="mt-2 max-w-2xl text-[13px] leading-6 text-[var(--text-secondary)]">Gerencie os links que ainda podem ser utilizados e consulte separadamente o histórico resumido de convites por profissional.</p>
            </header>

            {erro && <p role="alert" className="rounded-xl border border-[var(--danger)]/20 bg-[var(--danger-soft)] p-3 text-xs text-[var(--danger)]">{erro}</p>}
            {sucesso && <p role="status" className="rounded-xl border border-[var(--accent)]/20 bg-[var(--accent-soft)] p-3 text-xs text-[var(--accent-text)]">{sucesso}</p>}

            <nav aria-label="Páginas de convites" className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-3">
                <button type="button" onClick={() => setPagina("ativos")} aria-current={pagina === "ativos" ? "page" : undefined} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[11px] font-bold transition ${pagina === "ativos" ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--row-hover)]"}`}>
                    <BsLink45Deg size={14}/> Links ativos
                </button>
                <button type="button" onClick={() => setPagina("historico")} aria-current={pagina === "historico" ? "page" : undefined} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[11px] font-bold transition ${pagina === "historico" ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--row-hover)]"}`}>
                    <BsClockHistory size={14}/> Histórico
                </button>
            </nav>

            {pagina === "ativos" ? <>
                <form onSubmit={event => { event.preventDefault(); criar.mutate(); }} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
                    <div className="flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]"><BsLink45Deg size={18}/></span><div className="flex-1"><h2 className="text-sm font-bold text-[var(--text-primary)]">{admin ? "Seu link como personal" : "Criar novo link"}</h2><p className="mt-1 text-[11px] leading-5 text-[var(--text-secondary)]">O convite registra seu perfil como origem do cadastro. Cada link é aleatório, pode ser revogado e expira em 30 dias.</p></div></div>
                    {admin && !user?.personalId && <label className="mt-5 block"><span className="mb-2 block text-[10px] font-semibold text-[var(--text-secondary)]">Nome profissional que aparecerá no convite</span><input required maxLength={160} value={nomePersonal} onChange={event => setNomePersonal(event.target.value)} placeholder="Seu nome e sobrenome" className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--input-bg)] px-4 py-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"/></label>}
                    <div className="mt-5 flex flex-col gap-3 sm:flex-row"><input maxLength={80} value={apelido} onChange={event => setApelido(event.target.value)} placeholder="Ex.: Indicação novembro, campanha academia..." className="min-w-0 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--input-bg)] px-4 py-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"/><button type="submit" disabled={criar.isPending || (admin && !user?.personalId && !nomePersonal.trim())} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-xs font-bold text-white disabled:opacity-50"><BsPlusLg size={15}/>{criar.isPending ? "Gerando..." : "Gerar convite"}</button></div>
                    {linkCriado && <div className="mt-4 rounded-xl border border-[var(--accent)]/20 bg-[var(--accent-soft)] p-4"><p className="text-[10px] font-bold text-[var(--accent-text)]">Link criado · copie agora, ele não será exibido novamente após sair desta tela.</p><div className="mt-3 flex flex-col gap-2 sm:flex-row"><input readOnly value={linkCriado} className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[11px] text-[var(--text-primary)]"/><button type="button" onClick={() => void copiar(linkCriado)} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-[11px] font-bold text-white"><BsClipboard size={14}/> Copiar link</button></div></div>}
                </form>

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                    <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4"><div><h2 className="text-sm font-bold text-[var(--text-primary)]">Links que ainda funcionam</h2><p className="mt-1 text-[10px] text-[var(--text-muted)]">Links revogados ou expirados não aparecem nesta lista.</p></div><button type="button" onClick={() => void meus.refetch()} aria-label="Atualizar links ativos" className="rounded-lg border border-[var(--border)] p-2 text-[var(--text-secondary)]"><BsArrowClockwise size={14}/></button></div>
                    {meus.isLoading ? <div className="p-6"><LoadingState label="Carregando links ativos..." className="text-xs" /></div> : meus.isError ? <p className="p-6 text-xs text-[var(--danger)]">Não foi possível carregar os links ativos.</p> : linksAtivos.length === 0 ? <p className="p-8 text-center text-xs text-[var(--text-muted)]">Nenhum link ativo no momento. Crie um novo convite acima.</p> : <div className="space-y-3 p-4">{linksAtivos.map(item => <div key={item.id} className="space-y-2 rounded-xl border border-[var(--border)] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[9px] font-bold text-emerald-600">Ativo</span><button type="button" onClick={() => revogar.mutate(item.id)} disabled={revogar.isPending} className="inline-flex items-center gap-2 rounded-lg border border-[var(--danger)]/20 px-3 py-2 text-[10px] font-bold text-[var(--danger)]"><BsXCircle size={13}/> Revogar</button></div>{renderLinkConvite(item)}</div>)}</div>}
                </div>
            </> : <>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                    <p className="text-xs font-bold text-[var(--text-primary)]">Histórico de convites</p>
                    <p className="mt-1 text-[10px] text-[var(--text-muted)]">Somente o profissional responsável e a quantidade de pessoas que ele convidou. Links antigos e dados individuais não são exibidos aqui.</p>
                </div>
                {historico.isLoading ? <div className="rounded-xl border border-[var(--border)] p-6"><LoadingState label="Carregando histórico..." className="text-xs" /></div> : historico.isError ? <p role="alert" className="rounded-xl border border-[var(--danger)]/20 bg-[var(--danger-soft)] p-4 text-xs text-[var(--danger)]">Não foi possível carregar o histórico de convites.</p> : personaisVisiveis.length === 0 ? <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--text-muted)]">Nenhum histórico de convite encontrado.</p> : <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{personaisVisiveis.map(personal => <article key={personal.personalId} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"><div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]"><BsPeople size={18}/></span><h2 className="truncate text-sm font-bold text-[var(--text-primary)]">{personal.personalNome}</h2></div><div className="mt-5 flex items-end justify-between border-t border-[var(--border)] pt-4"><div><p className="text-[9px] font-semibold uppercase tracking-[.12em] text-[var(--text-muted)]">Pessoas convidadas</p><p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--text-primary)]">{personal.pessoasConvidadas}</p></div><BsClockHistory className="mb-1 text-xl text-[var(--text-muted)]"/></div></article>)}</div>}
                <p className="flex items-center gap-2 text-[10px] text-[var(--text-muted)]"><BsShieldCheck size={14}/> A origem do convite é um dado de auditoria. Ela não limita o acesso de nenhum profissional da equipe.</p>
            </>}
        </section>
    );
}
