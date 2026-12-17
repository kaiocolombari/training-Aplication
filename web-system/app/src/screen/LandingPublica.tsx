import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Link } from "react-router";
import {
  BsActivity,
  BsArrowDown,
  BsArrowRight,
  BsArrowUpRight,
  BsCheck2,
  BsChevronRight,
  BsClipboard2Pulse,
  BsGraphUpArrow,
  BsPhone,
  BsShieldCheck,
  BsStars,
  BsThreeDots,
  BsPeople,
} from "react-icons/bs";
import { MUSCLE_GROUPS } from "../service/muscleGroups";

const MuscleViewer3D = lazy(() => import("../components/MuscleViewer3D"));
const whatsappUrl = import.meta.env.VITE_WHATSAPP_CONTACT_URL?.trim();

const previewContent = {
  planejamento: {
    eyebrow: "PRESCRIÇÃO E PERIODIZAÇÃO",
    title: "Um plano com intenção.",
    description:
      "Treinos, exercícios, séries, repetições, cargas e organização da periodização em um só lugar.",
    points: [
      "Fichas organizadas",
      "Volume e intensidade",
      "Histórico de alterações",
    ],
  },
  execucao: {
    eyebrow: "ROTINA NO APLICATIVO",
    title: "Cada sessão deixa um registro.",
    description:
      "O aluno consulta o treino, acompanha as orientações e registra a execução pelo aplicativo mobile.",
    points: [
      "Demonstrações de exercícios",
      "Séries e descanso",
      "Treino salvo para continuar",
    ],
  },
  evolucao: {
    eyebrow: "AVALIAÇÃO E ACOMPANHAMENTO",
    title: "O processo não termina na ficha.",
    description:
      "Avaliações físicas, histórico, feedbacks e registros ajudam a equipe a acompanhar o caminho percorrido.",
    points: [
      "Avaliações físicas",
      "Comparação de histórico",
      "Comunicação com a equipe",
    ],
  },
} as const;

type PreviewKey = keyof typeof previewContent;

export default function LandingPublica() {
  const [preview, setPreview] = useState<PreviewKey>("planejamento");
  const [selectedMuscleId, setSelectedMuscleId] = useState<string | null>("esterocostal");
  const [anatomyMode, setAnatomyMode] = useState<"selection" | "exercise-volume" | "set-volume" | "coverage">("selection");
  const [showAnatomy, setShowAnatomy] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const anatomyRef = useRef<HTMLElement>(null);
  const activePreview = previewContent[preview];
  const selectedMuscle = MUSCLE_GROUPS.find(
    (muscle) => muscle.id === selectedMuscleId,
  );
  const anatomyDemoExercises: Record<string, number> = { esterocostal: 3, clavicular: 2, costasUpper: 2, costasLower: 2, deltoideAnterior: 1, deltoideLateral: 2, deltoidePosterior: 1, biceps: 1, triceps: 1, antebraco: 1, abdomen: 1, gluteoMaximo: 2, gluteoMedio: 1, gluteoMinimo: 1, vastos: 2, retoFemoral: 1, posteriores: 1, adutores: 1, panturrilhas: 1, lombar: 1 };
  const anatomyDemoSets: Record<string, number> = { esterocostal: 9, clavicular: 6, costasUpper: 6, costasLower: 6, deltoideAnterior: 3, deltoideLateral: 6, deltoidePosterior: 3, biceps: 3, triceps: 3, antebraco: 3, abdomen: 3, gluteoMaximo: 6, gluteoMedio: 3, gluteoMinimo: 3, vastos: 6, retoFemoral: 3, posteriores: 3, adutores: 3, panturrilhas: 3, lombar: 3 };
  const anatomyDemoVolume = anatomyMode === "set-volume" ? anatomyDemoSets : anatomyDemoExercises;
  const anatomyCovered = Object.keys(anatomyDemoExercises).filter((id) => anatomyDemoExercises[id] > 0);

  const handleMuscleSelected = useCallback((muscleId: string | null) => {
    setSelectedMuscleId(muscleId);
  }, []);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const targets = document.querySelectorAll<HTMLElement>(".landing-reveal");
    if (reduceMotion || !("IntersectionObserver" in window)) {
      targets.forEach((target) => target.classList.add("is-visible"));
      return;
    }

    document.body.classList.add("landing-motion-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -32px 0px" },
    );
    targets.forEach((target) => observer.observe(target));
    return () => {
      observer.disconnect();
      document.body.classList.remove("landing-motion-ready");
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    const updateProgress = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scrollable =
          document.documentElement.scrollHeight - window.innerHeight;
        setScrollProgress(scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0);
      });
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  useEffect(() => {
    const element = anatomyRef.current;
    if (!element || showAnatomy || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShowAnatomy(true);
        observer.disconnect();
      },
      { rootMargin: "240px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [showAnatomy]);

  return (
    <main className="landing-publica relative isolate min-h-screen overflow-hidden bg-[#101713] text-[#f7f7f0] selection:bg-[#c8ef73] selection:text-[#17211b]">
      <div
        className="landing-scroll-progress"
        style={{ width: `${scrollProgress}%` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="landing-grid absolute inset-0 opacity-[.16]" />
        <div className="landing-glow landing-glow--top absolute -right-48 -top-48 h-[620px] w-[620px] rounded-full" />
        <div className="landing-glow landing-glow--bottom absolute -bottom-72 -left-56 h-[620px] w-[620px] rounded-full" />
      </div>

      <header className="landing-header sticky top-0 z-40 border-b border-white/[.07] bg-[#101713]/80 backdrop-blur-2xl">
        <div className="mx-auto flex h-[76px] w-full max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-14">
          <a
            href="#inicio"
            className="group flex items-center gap-3"
            aria-label="Treino System, início"
          >
            <span className="grid h-10 w-10 place-items-center rounded-[13px] bg-[#c8ef73] text-[#17211b] shadow-[0_8px_28px_rgba(200,239,115,.16)] transition duration-300 group-hover:rotate-[-8deg] group-hover:scale-105">
              <BsActivity size={21} />
            </span>
            <span className="text-[12px] font-black tracking-[.19em] sm:text-[13px]">
              TREINO <span className="text-[#c8ef73]">SYSTEM</span>
            </span>
          </a>

          <nav
            className="hidden items-center gap-8 text-[11px] font-semibold text-white/55 md:flex"
            aria-label="Navegação principal"
          >
            <a href="#metodo" className="transition hover:text-white">
              O método
            </a>
            <a href="#experiencia" className="transition hover:text-white">
              A plataforma
            </a>
            <a href="#anatomia" className="transition hover:text-white">
              Anatomia 3D
            </a>
            <a href="#acesso" className="transition hover:text-white">
              Como entrar
            </a>
          </nav>

          <Link
            to="/register"
            className="group inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2.5 text-[10px] font-extrabold text-white transition hover:border-[#c8ef73]/50 hover:bg-white/[.06] sm:px-5 sm:text-[11px]"
          >
            Já tenho acesso{" "}
            <BsArrowUpRight
              className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              size={13}
            />
          </Link>
        </div>
      </header>

      <section
        id="inicio"
        className="relative mx-auto grid min-h-[calc(100svh-76px)] w-full max-w-[1440px] items-center gap-8 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[.92fr_1.08fr] lg:gap-4 lg:px-14 lg:pb-24 lg:pt-12"
      >
        <div className="relative z-10 max-w-[660px] py-8 lg:py-12">
          <div className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-[#c8ef73]/20 bg-[#c8ef73]/[.07] px-3.5 py-2 text-[9px] font-extrabold uppercase tracking-[.2em] text-[#d6f59a] sm:text-[10px]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#c8ef73] opacity-40" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#c8ef73]" />
            </span>
            Treinamento com acompanhamento em equipe
          </div>

          <h1 className="max-w-[760px] text-[clamp(3.2rem,7.3vw,7.2rem)] font-black leading-[.91] tracking-[-.078em] text-[#f4f4ec]">
            Evolução não acontece{" "}
            <span className="landing-headline-accent relative inline-block text-[#c8ef73]">
              por acaso.
            </span>
          </h1>
          <p className="mt-8 max-w-[510px] text-[14px] leading-[1.9] text-white/55 sm:text-[15px]">
            Planejamento de treino, avaliações físicas e acompanhamento
            profissional conectados em uma só experiência — do planejamento à
            execução.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex min-h-[54px] items-center justify-center gap-3 rounded-full bg-[#c8ef73] px-7 text-[11px] font-black text-[#17211b] shadow-[0_12px_38px_rgba(200,239,115,.16)] transition duration-300 hover:-translate-y-1 hover:bg-[#d8f69c]"
              >
                Quero conhecer a equipe{" "}
                <BsArrowUpRight
                  size={15}
                  className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </a>
            ) : (
              <a
                href="#acesso"
                className="group inline-flex min-h-[54px] items-center justify-center gap-3 rounded-full bg-[#c8ef73] px-7 text-[11px] font-black text-[#17211b] shadow-[0_12px_38px_rgba(200,239,115,.16)] transition duration-300 hover:-translate-y-1 hover:bg-[#d8f69c]"
              >
                Descubra como fazer parte{" "}
                <BsArrowDown
                  size={15}
                  className="transition group-hover:translate-y-1"
                />
              </a>
            )}
            <a
              href="#experiencia"
              className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-full border border-white/15 px-6 text-[11px] font-bold text-white/75 transition hover:border-white/35 hover:bg-white/[.04]"
            >
              Explorar a plataforma <BsArrowRight size={14} />
            </a>
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/10 pt-6 text-[9px] font-semibold tracking-wide text-white/40 sm:text-[10px]">
            <span className="flex items-center gap-2">
              <BsShieldCheck className="text-[#c8ef73]" size={14} /> Acesso por
              convite
            </span>
            <span className="flex items-center gap-2">
              <BsPeople className="text-[#c8ef73]" size={14} /> Profissionais em
              equipe
            </span>
            <span className="flex items-center gap-2">
              <BsPhone className="text-[#c8ef73]" size={14} /> Aplicativo para o
              aluno
            </span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[720px] lg:ml-auto">
          <div
            aria-hidden="true"
            className="landing-orbit-scene absolute inset-[-10%]"
          >
            <span className="landing-orbit landing-orbit--one" />
            <span className="landing-orbit landing-orbit--two" />
            <span className="landing-orbit landing-orbit--three" />
            <span className="landing-orbit-core" />
          </div>
          <div className="landing-hero-stage relative mx-auto aspect-[1/1.03] w-full max-w-[650px]">
            <div className="landing-stage-label absolute left-[2%] top-[10%] z-20 hidden rounded-xl border border-white/10 bg-[#17211b]/85 px-4 py-3 shadow-xl backdrop-blur-xl sm:block">
              <p className="text-[8px] font-bold uppercase tracking-[.18em] text-white/35">
                Visão integrada
              </p>
              <p className="mt-1 text-[11px] font-extrabold text-white">
                Treino + acompanhamento
              </p>
            </div>
            <div className="landing-hero-device absolute left-[8%] top-[7%] h-[86%] w-[84%] overflow-hidden rounded-[30px] border border-white/15 bg-gradient-to-br from-[#28372c] via-[#1b2820] to-[#111a15] p-2.5 shadow-[0_35px_100px_rgba(0,0,0,.55)] sm:left-[12%] sm:top-[12%] sm:h-[76%] sm:w-[78%] sm:rounded-[42px] sm:p-4">
              <div className="relative h-full overflow-hidden rounded-[25px] border border-white/[.08] bg-[#111a15] sm:rounded-[32px]">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(200,239,115,.13),transparent_54%),linear-gradient(145deg,rgba(255,255,255,.035),transparent_55%)]" />
                <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between border-b border-white/[.08] px-4 py-4 sm:px-6 sm:py-5">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#c8ef73] text-[#17211b]">
                      <BsActivity size={14} />
                    </span>
                    <span className="text-[8px] font-black tracking-[.15em] text-white/75 sm:text-[9px]">
                      TREINO SYSTEM
                    </span>
                  </div>
                  <span className="rounded-full border border-[#c8ef73]/20 bg-[#c8ef73]/[.08] px-2.5 py-1 text-[7px] font-extrabold tracking-[.12em] text-[#c8ef73]">
                    ACOMPANHAMENTO
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 top-[64px] overflow-hidden px-3 py-3 sm:top-[76px] sm:px-6 sm:py-7">
                  <div className="landing-dashboard-preview relative h-full">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[7px] font-bold uppercase tracking-[.18em] text-white/35 sm:text-[8px]">Painel do aluno</p>
                        <h3 className="mt-1 text-[12px] font-black tracking-[-.045em] text-white sm:text-[20px]">Seu treino, com direção.</h3>
                      </div>
                      <span className="rounded-full border border-[#c8ef73]/20 bg-[#c8ef73]/[.08] px-2 py-1 text-[6px] font-black tracking-[.12em] text-[#c8ef73] sm:text-[7px]">DEMONSTRAÇÃO</span>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-1.5 sm:mt-7 sm:gap-3">
                      {[["01", "Planejamento", "text-[#c8ef73]"], ["02", "Execução", "text-[#8ed8d0]"], ["03", "Evolução", "text-[#e5a28d]"]] .map(([number, label, color]) => (
                        <div key={number} className="rounded-xl border border-white/[.09] bg-white/[.045] p-1.5 sm:rounded-2xl sm:p-3.5">
                          <span className={`text-[11px] font-black sm:text-[17px] ${color}`}>{number}</span>
                          <p className="mt-0.5 text-[6px] font-bold text-white/65 sm:mt-1 sm:text-[8px]">{label}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-1.5 grid gap-3 sm:mt-4 sm:grid-cols-[1.1fr_.9fr]">
                      <div className="rounded-2xl border border-white/[.09] bg-[#1c2921]/90 p-2 sm:p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-[7px] font-extrabold uppercase tracking-[.13em] text-white/45 sm:text-[8px]">Ritmo da semana</p>
                          <BsGraphUpArrow className="text-[#c8ef73]" size={12} />
                        </div>
                        <div className="mt-1.5 flex h-[42px] items-end justify-between gap-2 sm:mt-4 sm:h-[112px]">
                          {[42, 66, 52, 88, 61, 76, 35].map((height, index) => <div key={index} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><span className="w-full rounded-t-md bg-gradient-to-t from-[#718b4e] to-[#c8ef73]" style={{ height: `${height}%`, opacity: index === 3 ? 1 : .45 }} /><span className="text-[6px] font-bold text-white/30">{"S T Q Q S S D".split(" ")[index]}</span></div>)}
                        </div>
                      </div>
                      <div className="hidden rounded-2xl border border-white/[.09] bg-[#1c2921]/90 p-3 sm:block sm:p-4">
                        <p className="text-[7px] font-extrabold uppercase tracking-[.13em] text-white/45 sm:text-[8px]">Próxima sessão</p>
                        <div className="mt-4 flex items-center gap-2.5">
                          <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#c8ef73]/12 text-[#c8ef73]"><BsActivity size={15} /></span>
                          <div><p className="text-[8px] font-extrabold text-white sm:text-[9px]">Treino A</p><p className="mt-0.5 text-[6px] text-white/40 sm:text-[7px]">Prescrição organizada</p></div>
                        </div>
                        <div className="mt-4 space-y-2.5">
                          {["Exercícios", "Séries e descanso", "Orientações"].map((item, index) => <div key={item} className="flex items-center gap-2 text-[7px] text-white/55"><span className="h-1.5 w-1.5 rounded-full bg-[#c8ef73]" />{item}<span className="ml-auto text-[6px] text-white/25">0{index + 1}</span></div>)}
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 hidden items-center gap-2 rounded-xl border border-[#c8ef73]/15 bg-[#c8ef73]/[.06] px-2.5 py-2 sm:mt-4 sm:flex sm:px-4 sm:py-2.5">
                      <BsCheck2 className="shrink-0 text-[#c8ef73]" size={13} />
                      <p className="text-[7px] font-semibold leading-4 text-white/65 sm:text-[8px]">Planejamento, execução e acompanhamento em um só fluxo.</p>
                    </div>
                  </div>
                </div>
                <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between rounded-2xl border border-white/10 bg-[#101713]/75 px-4 py-3 backdrop-blur-xl sm:bottom-6 sm:left-6 sm:right-6 sm:px-5">
                  <div>
                    <p className="text-[7px] font-bold uppercase tracking-[.18em] text-white/35">
                      Uma visão do processo
                    </p>
                    <p className="mt-1 text-[10px] font-extrabold text-white sm:text-[12px]">
                      Do movimento à evolução
                    </p>
                  </div>
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-[#c8ef73] text-[#17211b]">
                    <BsArrowUpRight size={16} />
                  </span>
                </div>
              </div>
            </div>
            <div className="landing-float-card landing-float-card--top absolute right-0 top-[8%] z-20 hidden rounded-2xl border border-white/10 bg-[#202c23]/90 p-4 shadow-2xl backdrop-blur-xl sm:block">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#c8ef73]/15 text-[#c8ef73]">
                  <BsClipboard2Pulse size={14} />
                </span>
                <span className="text-[8px] font-bold uppercase tracking-wider text-white/45">
                  Planejamento
                </span>
              </div>
              <p className="mt-3 text-[12px] font-extrabold">
                Prescrição organizada
              </p>
              <p className="mt-1 text-[8px] text-white/40">
                Treinos e periodização
              </p>
            </div>
            <div className="landing-float-card landing-float-card--bottom absolute bottom-[8%] left-0 z-20 hidden rounded-2xl border border-white/10 bg-[#202c23]/90 p-4 shadow-2xl backdrop-blur-xl sm:block">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#a85f60]/20 text-[#e7b7b8]">
                  <BsPeople size={14} />
                </span>
                <span className="text-[8px] font-bold uppercase tracking-wider text-white/45">
                  Equipe
                </span>
              </div>
              <p className="mt-3 text-[12px] font-extrabold">
                Acompanhamento conjunto
              </p>
              <p className="mt-1 text-[8px] text-white/40">
                Informações conectadas
              </p>
            </div>
          </div>
          <p className="relative z-10 mt-1 text-center text-[8px] font-semibold uppercase tracking-[.22em] text-white/25">
            Ciência do movimento · planejamento · acompanhamento
          </p>
        </div>

        <a
          href="#metodo"
          className="absolute bottom-7 left-1/2 hidden -translate-x-1/2 items-center gap-3 text-[8px] font-bold uppercase tracking-[.2em] text-white/30 transition hover:text-[#c8ef73] lg:flex"
        >
          Role para descobrir{" "}
          <BsArrowDown className="animate-bounce" size={13} />
        </a>
      </section>

      <section
        id="metodo"
        className="relative border-y border-white/[.07] bg-[#f2f0e8] py-24 text-[#18211a] sm:py-32"
      >
        <div className="mx-auto grid w-full max-w-[1440px] gap-12 px-5 sm:px-8 lg:grid-cols-[.72fr_1.28fr] lg:gap-24 lg:px-14">
          <div className="landing-reveal lg:sticky lg:top-32 lg:self-start">
            <p className="flex items-center gap-3 text-[9px] font-black uppercase tracking-[.22em] text-[#75815e]">
              <span className="h-px w-8 bg-[#91a85c]" /> O método
            </p>
            <h2 className="mt-6 max-w-[520px] text-[clamp(2.7rem,5.2vw,5.4rem)] font-black leading-[.94] tracking-[-.07em]">
              Não é só sobre <span className="text-[#829b50]">treinar.</span>
            </h2>
            <p className="mt-7 max-w-[390px] text-[13px] leading-7 text-[#687064]">
              É conectar o que foi planejado, o que foi executado e o que
              precisa ser acompanhado. Sem informação perdida pelo caminho.
            </p>
            <a
              href="#experiencia"
              className="mt-8 inline-flex items-center gap-3 text-[10px] font-black uppercase tracking-[.12em] text-[#536542] transition hover:gap-5"
            >
              Conheça a experiência <BsArrowRight size={15} />
            </a>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <article className="landing-reveal landing-method-card group min-h-[270px] rounded-[26px] bg-[#18231b] p-7 text-white sm:col-span-2 sm:min-h-[310px] sm:p-9">
              <div className="flex items-start justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#c8ef73] text-[#17211b]">
                  <BsClipboard2Pulse size={20} />
                </span>
                <span className="text-[9px] font-black tracking-[.18em] text-white/30">
                  01 / PLANEJAMENTO
                </span>
              </div>
              <div className="mt-14 grid gap-8 sm:grid-cols-[1fr_.8fr] sm:items-end">
                <div>
                  <h3 className="max-w-[450px] text-3xl font-black tracking-[-.05em] sm:text-[42px]">
                    Treino com estrutura. Não no improviso.
                  </h3>
                  <p className="mt-4 max-w-[460px] text-[11px] leading-6 text-white/50">
                    Prescrições organizadas por exercícios, séries, repetições,
                    cargas e periodização para dar direção ao trabalho.
                  </p>
                </div>
                <div className="landing-plan-visual rounded-2xl border border-white/10 bg-white/[.045] p-4 transition duration-500 group-hover:-translate-y-1 group-hover:border-[#c8ef73]/30">
                  <div className="flex items-center justify-between">
                    <span className="text-[8px] font-bold uppercase tracking-wider text-white/35">
                      Estrutura do treino
                    </span>
                    <BsThreeDots className="text-white/40" />
                  </div>
                  {[
                    ["A", "Exercícios", "w-[84%]"],
                    ["B", "Séries e repetições", "w-[66%]"],
                    ["C", "Periodização", "w-[76%]"],
                  ].map(([letter, label, width]) => (
                    <div key={letter} className="mt-4 flex items-center gap-3">
                      <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#c8ef73]/10 text-[9px] font-black text-[#c8ef73]">
                        {letter}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[9px] font-bold text-white/70">
                          {label}
                        </p>
                        <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full bg-[#c8ef73]/75 ${width}`}
                          />
                        </div>
                      </div>
                      <BsCheck2 className="text-[#c8ef73]" />
                    </div>
                  ))}
                </div>
              </div>
            </article>

            <article className="landing-reveal landing-method-card group rounded-[26px] border border-[#dcded4] bg-white p-7 transition duration-500 hover:-translate-y-1 hover:shadow-[0_24px_60px_rgba(31,43,29,.08)] sm:min-h-[280px] sm:p-8">
              <div className="flex items-start justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#edf2e4] text-[#718a4b]">
                  <BsPhone size={20} />
                </span>
                <span className="text-[9px] font-black tracking-[.18em] text-[#a4aa9e]">
                  02 / EXECUÇÃO
                </span>
              </div>
              <h3 className="mt-12 text-[25px] font-black leading-[1.05] tracking-[-.05em]">
                O treino acompanha você.
              </h3>
              <p className="mt-4 text-[11px] leading-6 text-[#788073]">
                No aplicativo mobile, consulte exercícios, orientações, séries e
                descanso. Registre a sessão e continue quando precisar.
              </p>
              <div className="mt-7 flex items-center gap-2 text-[9px] font-extrabold text-[#718a4b]">
                <BsCheck2 size={14} /> Execução no app do aluno
              </div>
            </article>

            <article className="landing-reveal landing-method-card group rounded-[26px] border border-[#dcded4] bg-white p-7 transition duration-500 hover:-translate-y-1 hover:shadow-[0_24px_60px_rgba(31,43,29,.08)] sm:min-h-[280px] sm:p-8">
              <div className="flex items-start justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#f5e9e6] text-[#a85f60]">
                  <BsGraphUpArrow size={20} />
                </span>
                <span className="text-[9px] font-black tracking-[.18em] text-[#a4aa9e]">
                  03 / EVOLUÇÃO
                </span>
              </div>
              <h3 className="mt-12 text-[25px] font-black leading-[1.05] tracking-[-.05em]">
                Acompanhar também é evoluir.
              </h3>
              <p className="mt-4 text-[11px] leading-6 text-[#788073]">
                Avaliações físicas, comparativos, histórico e feedbacks ajudam a
                entender o processo para além de uma sessão isolada.
              </p>
              <div className="mt-7 flex items-center gap-2 text-[9px] font-extrabold text-[#a85f60]">
                <BsCheck2 size={14} /> Registros ao longo do tempo
              </div>
            </article>
          </div>
        </div>
      </section>

      <section
        id="experiencia"
        className="relative overflow-hidden py-24 sm:py-32"
      >
        <div
          aria-hidden="true"
          className="absolute -right-48 top-1/3 h-[500px] w-[500px] rounded-full bg-[#c8ef73]/[.06] blur-[100px]"
        />
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-14">
          <div className="landing-reveal mx-auto max-w-[720px] text-center">
            <p className="flex items-center justify-center gap-3 text-[9px] font-black uppercase tracking-[.22em] text-[#c8ef73]">
              <span className="h-px w-8 bg-[#c8ef73]/60" /> Uma experiência
              conectada <span className="h-px w-8 bg-[#c8ef73]/60" />
            </p>
            <h2 className="mt-6 text-[clamp(2.6rem,5.3vw,5.2rem)] font-black leading-[.94] tracking-[-.07em]">
              Cada parte do processo{" "}
              <span className="text-[#c8ef73]">conversa.</span>
            </h2>
            <p className="mx-auto mt-6 max-w-[530px] text-[12px] leading-7 text-white/45">
              Uma plataforma para organizar o trabalho da equipe e deixar o
              aluno mais perto do próprio planejamento.
            </p>
          </div>

          <div className="landing-reveal mt-14 grid overflow-hidden rounded-[30px] border border-white/10 bg-[#19231c] lg:grid-cols-[.78fr_1.22fr]">
            <div className="flex flex-col justify-between p-6 sm:p-9 lg:p-11">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[.2em] text-[#c8ef73]">
                  Dentro da plataforma
                </p>
                <div
                  className="mt-8 space-y-2"
                  role="tablist"
                  aria-label="Áreas da plataforma"
                >
                  {(
                    [
                      ["planejamento", "Planejamento", BsClipboard2Pulse],
                      ["execucao", "Execução no app", BsPhone],
                      ["evolucao", "Avaliação e evolução", BsGraphUpArrow],
                    ] as const
                  ).map(([key, label, Icon], index) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={preview === key}
                      onClick={() => setPreview(key)}
                      className={`group flex w-full items-center gap-4 rounded-2xl border px-4 py-4 text-left transition duration-300 ${preview === key ? "border-[#c8ef73]/35 bg-[#c8ef73]/[.09] text-white" : "border-transparent text-white/45 hover:border-white/10 hover:bg-white/[.035] hover:text-white/80"}`}
                    >
                      <span
                        className={`grid h-10 w-10 place-items-center rounded-xl transition ${preview === key ? "bg-[#c8ef73] text-[#17211b]" : "bg-white/[.06] text-white/55 group-hover:bg-white/10"}`}
                      >
                        <Icon size={17} />
                      </span>
                      <span className="flex-1">
                        <span className="block text-[11px] font-extrabold">
                          {label}
                        </span>
                        <span className="mt-1 block text-[8px] font-semibold text-white/30">
                          ETAPA 0{index + 1}
                        </span>
                      </span>
                      <BsChevronRight
                        className={`transition ${preview === key ? "translate-x-0 text-[#c8ef73]" : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-60"}`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-9 border-t border-white/10 pt-5 text-[9px] leading-5 text-white/30">
                A experiência varia conforme a etapa do acompanhamento e as
                permissões de cada perfil.
              </p>
            </div>

            <div className="relative flex min-h-[420px] flex-col justify-between overflow-hidden border-t border-white/10 bg-[radial-gradient(ellipse_at_85%_15%,rgba(200,239,115,.12),transparent_45%),#111a15] p-6 sm:p-10 lg:border-l lg:border-t-0 lg:p-12">
              <div
                aria-hidden="true"
                className="landing-preview-watermark absolute -right-12 -top-14 select-none text-[180px] font-black leading-none tracking-[-.12em] text-white/[.025]"
              >
                0{Object.keys(previewContent).indexOf(preview) + 1}
              </div>
              <div className="relative z-10">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#c8ef73]/20 bg-[#c8ef73]/[.07] px-3 py-2 text-[8px] font-black tracking-[.16em] text-[#c8ef73]">
                  <BsStars size={12} /> {activePreview.eyebrow}
                </span>
                <h3 className="mt-8 max-w-[520px] text-[clamp(2rem,4vw,3.7rem)] font-black leading-[.98] tracking-[-.065em]">
                  {activePreview.title}
                </h3>
                <p className="mt-5 max-w-[460px] text-[12px] leading-7 text-white/50">
                  {activePreview.description}
                </p>
                <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                  {activePreview.points.map((point) => (
                    <li
                      key={point}
                      className="flex items-center gap-3 text-[10px] font-semibold text-white/70"
                    >
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-[#c8ef73]/10 text-[#c8ef73]">
                        <BsCheck2 size={12} />
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="relative z-10 mt-12 flex items-end justify-between border-t border-white/10 pt-5">
                <div>
                  <p className="text-[8px] font-bold uppercase tracking-[.18em] text-white/30">
                    TREINO SYSTEM
                  </p>
                  <p className="mt-1 text-[10px] font-extrabold text-white/70">
                    Informação conectada ao acompanhamento
                  </p>
                </div>
                <BsActivity className="text-[#c8ef73]/70" size={24} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="anatomia"
        ref={anatomyRef}
        className="relative overflow-hidden border-y border-white/[.07] bg-[#eae9e1] py-24 text-[#17211b] sm:py-32"
      >
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-14">
          <div className="landing-reveal grid items-end gap-7 lg:grid-cols-[1fr_.72fr]">
            <div>
              <p className="flex items-center gap-3 text-[9px] font-black uppercase tracking-[.22em] text-[#778b51]">
                <span className="h-px w-8 bg-[#91a85c]" /> Conheça seu corpo
              </p>
              <h2 className="mt-6 max-w-[700px] text-[clamp(2.8rem,5.8vw,5.8rem)] font-black leading-[.92] tracking-[-.075em]">
                O treino também tem{" "}
                <span className="text-[#829b50]">anatomia.</span>
              </h2>
            </div>
            <p className="max-w-[410px] text-[12px] leading-7 text-[#6f776b] lg:justify-self-end">
              Explore um modelo anatômico tridimensional, gire a visualização e
              selecione grupos musculares para conhecer a região trabalhada.
            </p>
          </div>

          <div className="landing-reveal mt-12 overflow-hidden rounded-[30px] border border-[#d7d9cf] bg-[#f7f7f2] shadow-[0_30px_80px_rgba(28,39,29,.08)]">
            <div className="grid lg:grid-cols-[.72fr_1.28fr]">
              <div className="flex flex-col justify-between border-b border-[#e1e3da] p-6 sm:p-8 lg:border-b-0 lg:border-r lg:p-10">
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-[9px] font-black uppercase tracking-[.18em] text-[#899182]">
                      Explore por região
                    </p>
                    <span className="rounded-full bg-[#e9eee1] px-3 py-1.5 text-[8px] font-black text-[#71834f]">
                      INTERATIVO
                    </span>
                  </div>
                  <h3 className="mt-4 text-2xl font-black tracking-[-.05em]">
                    Selecione um grupo muscular.
                  </h3>
                  <p className="mt-3 text-[10px] leading-5 text-[#81887c]">
                    Escolha na lista ou toque diretamente no modelo 3D.
                  </p>
                  <div className="mt-6 grid grid-cols-2 gap-2" aria-label="Filtros da visualização muscular">
                    {([
                      ["selection", "Interativo"],
                      ["exercise-volume", "Exercícios"],
                      ["set-volume", "Séries"],
                      ["coverage", "Cobertura"],
                    ] as const).map(([value, label]) => <button key={value} type="button" onClick={() => setAnatomyMode(value)} className={`rounded-xl px-3 py-2.5 text-[9px] font-extrabold transition ${anatomyMode === value ? "bg-[#1b2920] text-white" : "border border-[#dfe2d8] bg-white/60 text-[#778071] hover:bg-white"}`}>{label}</button>)}
                  </div>
                  <p className="mt-2 text-[8px] leading-4 text-[#8a9185]">{anatomyMode === "selection" ? "Toque em uma região para explorar o grupo muscular." : anatomyMode === "coverage" ? "Verde indica grupos com estímulo no exemplo." : "A intensidade do vermelho aumenta conforme o volume ilustrativo."}</p>
                  <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                    {MUSCLE_GROUPS.map((muscle) => (
                      <button
                        key={muscle.id}
                        type="button"
                        onClick={() => setSelectedMuscleId(current => current === muscle.id ? null : muscle.id)}
                        className={`rounded-xl border px-3 py-3 text-left text-[9px] font-bold transition ${selectedMuscleId === muscle.id ? "border-[#78964d] bg-[#eaf0df] text-[#4d6338] shadow-[inset_3px_0_0_#91ad60]" : "border-[#e4e6df] bg-white/70 text-[#727b6d] hover:border-[#b8c6a5] hover:bg-white"}`}
                      >
                        <span className="block">{muscle.name}</span>
                        <span className="mt-1 block text-[7px] font-semibold uppercase tracking-wider opacity-55">
                          {muscle.region}{anatomyMode === "exercise-volume" ? ` · ${anatomyDemoExercises[muscle.id] ?? 0} ex.` : anatomyMode === "set-volume" ? ` · ${anatomyDemoSets[muscle.id] ?? 0} séries` : ""}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-7 rounded-2xl bg-[#1b2920] p-5 text-white">
                  <p className="text-[8px] font-bold uppercase tracking-[.18em] text-white/40">
                    {selectedMuscleId ? "Região selecionada" : "Filtro atual"}
                  </p>
                  <p className="mt-2 text-xl font-black tracking-[-.04em]">
                    {selectedMuscle?.name ?? "Todos os grupos"}
                  </p>
                  <p className="mt-1 text-[9px] text-white/45">
                    {selectedMuscle ? `${selectedMuscle.region} · ${anatomyDemoExercises[selectedMuscle.id] ?? 0} exercícios ilustrativos` : "Clique em um músculo para filtrar"}
                  </p>
                  <button type="button" onClick={() => setSelectedMuscleId(null)} disabled={!selectedMuscleId} className="mt-3 rounded-full border border-white/20 px-3 py-1.5 text-[8px] font-bold text-white/75 transition hover:bg-white/10 disabled:opacity-35">Ver todos / Limpar filtro</button>
                </div>
              </div>

              <div className="relative min-h-[430px] bg-[#26352f] p-3 sm:min-h-[570px] sm:p-5">
                {showAnatomy ? (
                  <Suspense
                    fallback={
                      <div className="grid h-[430px] place-items-center text-[11px] font-semibold text-white/65 sm:h-[530px]">
                        Preparando o modelo anatômico 3D…
                      </div>
                    }
                  >
                    <MuscleViewer3D
                      selectedMuscleId={selectedMuscleId}
                      onMuscleSelected={handleMuscleSelected}
                      coveredMuscleIds={anatomyCovered}
                      volumeByMuscle={anatomyDemoVolume}
                      mode={anatomyMode}
                      heightClassName="h-[430px] sm:h-[530px]"
                    />
                  </Suspense>
                ) : (
                  <div className="grid h-[430px] place-items-center text-white/70 sm:h-[530px]">
                    <div className="text-center">
                      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white/10 text-white shadow-lg">
                        <BsActivity size={24} />
                      </span>
                      <p className="mt-4 text-[11px] font-extrabold text-white/85">
                        O modelo 3D será carregado nesta área
                      </p>
                      <p className="mt-1 text-[9px] text-white/45">
                        Role até aqui para iniciar a visualização
                      </p>
                    </div>
                  </div>
                )}
                <span className="pointer-events-none absolute right-7 top-7 rounded-full border border-white/15 bg-black/20 px-3 py-2 text-[8px] font-black uppercase tracking-[.15em] text-white/75 shadow-sm">
                  3D · Anatomia muscular
                </span>
              </div>
            </div>
          </div>
          <p className="mt-4 text-center text-[8px] leading-5 text-[#8a9185]">
            Demonstração visual ilustrativa, sem vínculo com prescrições de alunos reais. A prescrição de exercícios é definida pela equipe responsável.
          </p>
        </div>
      </section>

      <section id="acesso" className="relative overflow-hidden py-24 sm:py-32">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_100%,rgba(200,239,115,.12),transparent_55%)]"
        />
        <div className="relative mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-14">
          <div className="landing-reveal overflow-hidden rounded-[34px] border border-white/10 bg-[#1a261d] p-7 sm:p-12 lg:p-16">
            <div className="grid gap-12 lg:grid-cols-[1fr_.72fr] lg:items-end">
              <div>
                <p className="flex items-center gap-3 text-[9px] font-black uppercase tracking-[.22em] text-[#c8ef73]">
                  <span className="h-px w-8 bg-[#c8ef73]/60" /> Seu próximo
                  passo
                </p>
                <h2 className="mt-6 max-w-[700px] text-[clamp(2.8rem,5.8vw,5.7rem)] font-black leading-[.92] tracking-[-.075em]">
                  Comece com um <span className="text-[#c8ef73]">convite.</span>
                </h2>
                <p className="mt-6 max-w-[510px] text-[12px] leading-7 text-white/50">
                  O acesso à plataforma é feito por convite da equipe. Depois,
                  você preenche seus dados e aguarda a análise para começar seu
                  acompanhamento.
                </p>
              </div>
              <div className="rounded-[24px] border border-white/10 bg-[#101713]/65 p-6 sm:p-7">
                <ol className="space-y-5">
                  {[
                    [
                      "01",
                      "Converse com a equipe",
                      "Conheça o acompanhamento e solicite seu convite.",
                    ],
                    [
                      "02",
                      "Faça seu cadastro",
                      "Use o link recebido para preencher seus dados.",
                    ],
                    [
                      "03",
                      "Aguarde a análise",
                      "A equipe revisa as informações e libera o acesso.",
                    ],
                  ].map(([number, title, description]) => (
                    <li key={number} className="flex gap-4">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#c8ef73]/10 text-[10px] font-black text-[#c8ef73]">
                        {number}
                      </span>
                      <div>
                        <p className="text-[11px] font-extrabold text-white">
                          {title}
                        </p>
                        <p className="mt-1 text-[9px] leading-5 text-white/40">
                          {description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className="mt-7 border-t border-white/10 pt-6">
                  {whatsappUrl ? (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex min-h-[50px] w-full items-center justify-center gap-3 rounded-full bg-[#c8ef73] px-5 text-[10px] font-black text-[#17211b] transition hover:bg-[#d8f69c]"
                    >
                      Falar com a equipe{" "}
                      <BsArrowUpRight className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                  ) : (
                    <div className="rounded-2xl border border-[#c8ef73]/20 bg-[#c8ef73]/[.06] px-4 py-4 text-center text-[9px] leading-5 text-white/60">
                      Para começar, solicite um link de convite a um profissional da equipe.
                    </div>
                  )}
                  <p className="mt-4 text-center text-[8px] leading-5 text-white/30">
                    Já recebeu seu convite? Abra o acesso da plataforma.
                  </p>
                  <Link
                    to="/register"
                    className="mt-1 flex items-center justify-center gap-2 text-[9px] font-extrabold text-white/65 transition hover:text-[#c8ef73]"
                  >
                    Entrar na minha conta <BsArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/[.08] bg-[#0d130f]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-14">
          <div className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#c8ef73] text-[#17211b]">
              <BsActivity size={16} />
            </span>
            <span className="text-[10px] font-black tracking-[.17em]">
              TREINO <span className="text-[#c8ef73]">SYSTEM</span>
            </span>
          </div>
          <p className="text-[8px] font-medium text-white/30">
            Planejamento, acompanhamento e execução em um só processo.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 text-[9px] font-bold text-white/55 transition hover:text-[#c8ef73]"
          >
            Acessar plataforma <BsArrowUpRight size={12} />
          </Link>
        </div>
      </footer>
    </main>
  );
}
