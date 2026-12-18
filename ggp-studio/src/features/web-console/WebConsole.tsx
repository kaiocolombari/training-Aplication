import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { createMemoryRouter, isRouteErrorResponse, RouterProvider, useLocation, useNavigate, useRouteError } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { API_READ_FAILURE_EVENT, AUTH_SESSION_EXPIRED_EVENT, configureDesktopApiBaseUrl } from "./service/api";
import { AuthProvider } from "./context/authContext";
import { AvaliacaoProvider } from "./context/avaliacaoContext";
import { useAvaliacao } from "./context/avaliacaoContext";
import AutoSaveController from "./components/AutoSaveController";
import ForbiddenRedirector from "./components/ForbiddenRedirector";
import ProtectedLayout from "./components/ProtectedLayout";
import PublicOnlyLayout from "./components/PublicOnlyLayout";
import AvaliacaoLayout from "./components/AvaliacaoLayout";
import { DesktopConsoleProvider } from "./desktopContext";
import "./web-console.css";

const Painel = lazy(() => import("./screen/painel"));
const AcessoNegado = lazy(() => import("./screen/acessoNegado"));
const FormularioCadastro = lazy(() => import("./screen/formularioCadastro"));
const CadastroAguardando = lazy(() => import("./screen/cadastroAguardando"));
const CadastroApp = lazy(() => import("./screen/cadastroApp"));
const Avaliacoes = lazy(() => import("./screen/avaliacoes"));
const Avaliacao1 = lazy(() => import("./screen/avaliacao1"));
const Comparacao = lazy(() => import("./screen/comparacao"));
const Prescricao = lazy(() => import("./screen/prescricao"));
const Periodizacao = lazy(() => import("./screen/periodizacao"));
const Volume = lazy(() => import("./screen/volume"));
const Intensidade = lazy(() => import("./screen/intensidade"));
const Salvar = lazy(() => import("./screen/salvar"));
const Login = lazy(() => import("./screen/login"));
const RegistroConvite = lazy(() => import("./screen/registroConvite"));
const NotFound = lazy(() => import("./screen/notFound"));

function ConsoleProtectedLayout() {
  return <><ForbiddenRedirector /><ApiReadFailureRedirector /><AutoSaveController /><ProtectedLayout /></>;
}

function ApiReadFailureRedirector() {
  const navigate = useNavigate();
  const location = useLocation();
  const { alunoSelecionadoId, autoSaveLastSavedAt } = useAvaliacao();
  useEffect(() => {
    const rotasDeFicha = ["/avaliacoes", "/comparacao", "/prescricao", "/periodizacao", "/volume", "/intensidade", "/salvar"];
    const tratarFalha = (event: Event) => {
      if (!rotasDeFicha.some((rota) => location.pathname === rota || location.pathname.startsWith(`${rota}/`))) return;
      const detalhe = (event as CustomEvent<{ message?: string; endpoint?: string }>).detail;
      navigate("/", { replace: true, state: {
        apiRecoveryError: detalhe?.message || "Não foi possível carregar os dados da tela.",
        apiRecoveryEndpoint: detalhe?.endpoint || null,
        lastSavedAt: autoSaveLastSavedAt?.toISOString() ?? null,
        alunoId: alunoSelecionadoId,
      } });
    };
    window.addEventListener(API_READ_FAILURE_EVENT, tratarFalha);
    return () => window.removeEventListener(API_READ_FAILURE_EVENT, tratarFalha);
  }, [location.pathname, navigate, alunoSelecionadoId, autoSaveLastSavedAt]);
  return null;
}

function ConsoleRouteError() {
  const error = useRouteError();
  const status = isRouteErrorResponse(error) ? error.status : 500;
  return <main className="grid min-h-[70vh] place-items-center px-5 py-12"><section className="w-full max-w-lg rounded-3xl border border-zinc-200 bg-white p-8 text-center shadow-xl"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#a85f60]">GGP Studio · Gestão completa</p><h1 className="mt-3 text-2xl font-semibold text-zinc-800">{status === 404 ? "Página não encontrada" : "Não foi possível carregar esta área"}</h1><p className="mt-3 text-sm leading-6 text-zinc-500">{error instanceof Error ? error.message : "Ocorreu uma falha inesperada. Volte ao painel ou tente novamente."}</p><button type="button" onClick={() => window.location.reload()} className="mt-6 rounded-xl bg-[#a85f60] px-5 py-3 text-xs font-semibold text-white">Recarregar Studio</button></section></main>;
}

interface WebConsoleProps {
  apiBaseUrl: string;
  selectedStudentId: string | null;
  onStudentSelected: (studentId: string) => void;
  onExit: () => void;
}

export function WebConsole({ apiBaseUrl, selectedStudentId, onStudentSelected, onExit }: WebConsoleProps) {
  configureDesktopApiBaseUrl(apiBaseUrl);
  useEffect(() => {
    const expire = () => window.dispatchEvent(new Event("ggp:desktop-logout"));
    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, expire);
    return () => window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, expire);
  }, []);
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
      mutations: { retry: 0 },
    },
  }));
  const router = useMemo(() => createMemoryRouter([
    {
      element: <ConsoleProtectedLayout />,
      errorElement: <ConsoleRouteError />,
      children: [
        { index: true, element: <Painel /> },
        { path: "acesso-negado", element: <AcessoNegado /> },
        { path: "cadastro/formulario", element: <FormularioCadastro /> },
        { path: "cadastro/aguardando", element: <CadastroAguardando /> },
        { path: "cadastro/app", element: <CadastroApp /> },
        { path: "*", element: <NotFound /> },
        {
          element: <AvaliacaoLayout />,
          children: [
            { path: "avaliacoes", element: <Avaliacoes /> },
            { path: "avaliacoes/:avaliacaoId", element: <Avaliacao1 /> },
            { path: "comparacao", element: <Comparacao /> },
            { path: "prescricao", element: <Prescricao /> },
            { path: "periodizacao", element: <Periodizacao /> },
            { path: "volume", element: <Volume /> },
            { path: "intensidade", element: <Intensidade /> },
            { path: "salvar", element: <Salvar /> },
          ],
        },
      ],
    },
    {
      element: <PublicOnlyLayout />,
      errorElement: <ConsoleRouteError />,
      children: [
        { path: "register", element: <Login /> },
        { path: "convite/:token", element: <RegistroConvite /> },
      ],
    },
  ], { initialEntries: ["/"] }), []);
  const contextValue = useMemo(() => ({
    selectedStudentId,
    onStudentSelected,
    onExit,
  }), [selectedStudentId, onStudentSelected, onExit]);

  return (
    <div className="web-console-root">
      <DesktopConsoleProvider value={contextValue}>
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <AvaliacaoProvider>
              <Suspense fallback={<div className="ui-loading-state">Carregando módulo do sistema…</div>}>
                <RouterProvider router={router} />
              </Suspense>
            </AvaliacaoProvider>
          </AuthProvider>
        </QueryClientProvider>
      </DesktopConsoleProvider>
      <button type="button" className="web-console-exit" onClick={onExit}>
        <ArrowLeft size={14} /> Voltar ao GGP Studio
      </button>
    </div>
  );
}

export default WebConsole;
