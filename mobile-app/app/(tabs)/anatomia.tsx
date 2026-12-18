import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { Activity, CalendarCheck2, ChevronLeft, ChevronRight, Dumbbell, Info, Target } from "lucide-react-native";
import { AppScreen, Eyebrow, MotionPressable, ProgressTrack, SectionTitle, Tag } from "@/components/ui";
import { useStudentData } from "@/context/StudentDataContext";
import type { WorkoutPlan } from "@/data/workouts";
import { muscleContributionsForExercise } from "@/data/muscleMeshGroups";
import { Anatomy3DViewer } from "@/components/Anatomy3DViewer";

type Muscle = { id: string; name: string; aliases: string[]; region: string };
const MUSCLES: Muscle[] = [
  { id: "peitoral", name: "Peitoral", aliases: ["peito", "peitoral maior", "pectoralis", "chest"], region: "Tronco" },
  { id: "dorsal", name: "Costas", aliases: ["dorsal", "latissimo", "latíssimo", "latissimus", "trapézio", "trapezio", "trapezius", "romboides", "rhomboid", "costas"], region: "Tronco" },
  { id: "ombros", name: "Ombros", aliases: ["ombro", "deltoide", "deltoides", "deltoid"], region: "Tronco" },
  { id: "biceps", name: "Bíceps", aliases: ["biceps", "bíceps", "braquial", "brachii"], region: "Braços" },
  { id: "triceps", name: "Tríceps", aliases: ["triceps", "tríceps"], region: "Braços" },
  { id: "antebraco", name: "Antebraço", aliases: ["antebraço", "antebraco", "forearm", "punho"], region: "Braços" },
  { id: "abdomen", name: "Abdômen", aliases: ["abdomen", "abdômen", "core", "rectus abdominis", "obliquo", "oblíquo"], region: "Tronco" },
  { id: "gluteos", name: "Glúteos", aliases: ["gluteo", "glúteo", "gluteos", "glúteos", "gluteus"], region: "Pernas" },
  { id: "quadriceps", name: "Quadríceps", aliases: ["quadriceps", "quadríceps", "coxa anterior"], region: "Pernas" },
  { id: "posterior", name: "Posterior de coxa", aliases: ["posterior", "isquiotibiais", "hamstring", "femoral", "posterior de coxa"], region: "Pernas" },
  { id: "panturrilha", name: "Panturrilhas", aliases: ["panturrilha", "panturrilhas", "gastrocnemius", "gastrocnemio", "sóleo", "soleus", "soleo"], region: "Pernas" },
];

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function muscleFor(value: string) {
  const normalized = normalize(value);
  return MUSCLES.find((muscle) => muscle.aliases.some((alias) => normalized.includes(normalize(alias)))) ?? null;
}
function monthKey(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`; }
function formatMonth(date: Date) { return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(date); }
function repetitionsCount(value: unknown): number | null {
  const text = String(value ?? "").trim();
  const range = text.match(/(\d+)\s*[-–]\s*(\d+)/);
  if (range) return (Number(range[1]) + Number(range[2])) / 2;
  const match = text.match(/\d+/);
  return match ? Number(match[0]) : null;
}

const TENDON_LINKS: Record<string, Array<{ id: string; factor: number }>> = {
  "calcaneal tendon": [{ id: "panturrilha", factor: 1 }],
  "iliotibial tract": [{ id: "gluteos", factor: .65 }],
  "posterior layer of thoracolumbar fascia": [{ id: "dorsal", factor: .55 }],
  "linea alba": [{ id: "abdomen", factor: .5 }],
};
const TENDON_NAMES = ["Left calcaneal tendon", "Right calcaneal tendon", "Left iliotibial tract", "Right iliotibial tract", "Left posterior layer of thoracolumbar fascia", "Right posterior layer of thoracolumbar fascia", "Linea alba"];
const tendonKey = (name: string) => Object.keys(TENDON_LINKS).find(key => name.toLowerCase().includes(key)) ?? "";

type PlannedSession = { date: string; workout: WorkoutPlan; completed: boolean };

export default function AnatomyScreen() {
  const { data } = useStudentData();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedMeshName, setSelectedMeshName] = useState<string | null>(null);
  const [mapMode, setMapMode] = useState<"selection" | "exercise-volume" | "set-volume" | "coverage">("selection");
  const [anatomyType, setAnatomyType] = useState<"muscles" | "tendons">("muscles");
  const [selectedTendonName, setSelectedTendonName] = useState<string | null>(null);
  const [showSynergists, setShowSynergists] = useState(false);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const selected = MUSCLES.find((muscle) => muscle.id === selectedId) ?? null;

  const sessions = useMemo<PlannedSession[]>(() => {
    const completed = new Set(data.executions.map((execution) => `${execution.treinoId}:${execution.data.slice(0, 10)}`));
    const planned: PlannedSession[] = [];
    data.schedule.forEach((day) => day.workouts.forEach((workout) => {
      if (workout.kind !== "strength") return;
      planned.push({ date: day.date, workout, completed: completed.has(`${workout.id}:${day.date}`) });
    }));
    return planned;
  }, [data.executions, data.schedule]);

  const monthlySessions = useMemo(() => sessions.filter((item) => item.date.startsWith(monthKey(month))), [sessions, month]);
  const contributionsFor = (exercise: WorkoutPlan["exercises"][number]) => muscleContributionsForExercise(exercise.name, muscleFor(exercise.muscle)?.id ?? muscleFor(exercise.name)?.id ?? null);
  const volumeByTendon = useMemo(() => Object.fromEntries(TENDON_NAMES.map(name => {
    const links = TENDON_LINKS[tendonKey(name)] ?? [];
    const exposure = monthlySessions.reduce((total, { workout }) => total + workout.exercises.reduce((subtotal, exercise) => {
      const contributions = contributionsFor(exercise);
      const reps = repetitionsCount(exercise.reps) ?? 1;
      return subtotal + links.reduce((sum, link) => sum + (contributions.find(item => item.id === link.id)?.factor ?? 0) * link.factor * Math.max(0, exercise.sets || 0) * reps, 0);
    }, 0), 0);
    return [name, exposure];
  })), [monthlySessions, showSynergists]);
  const activeTendonName = selectedTendonName ?? "Right calcaneal tendon";
  const activeTendonLinks = TENDON_LINKS[tendonKey(activeTendonName)] ?? [];
  const tendonExercises = useMemo(() => monthlySessions.flatMap(({ date, workout, completed }) => workout.exercises.flatMap((exercise) => {
    const contributions = contributionsFor(exercise);
    const stimulus = activeTendonLinks.reduce((sum, link) => sum + (contributions.find(item => item.id === link.id)?.factor ?? 0) * link.factor, 0);
    return stimulus > 0 ? [{ date, workout, completed, exercise, stimulus }] : [];
  })), [monthlySessions, showSynergists, selectedTendonName]);
  const tendonSets = tendonExercises.reduce((sum, item) => sum + Math.max(0, item.exercise.sets || 0) * item.stimulus, 0);
  const tendonRepetitions = tendonExercises.reduce((sum, item) => sum + Math.max(0, item.exercise.sets || 0) * (repetitionsCount(item.exercise.reps) ?? 1) * item.stimulus, 0);
  const tendonWorkoutCount = new Set(tendonExercises.map(item => item.workout.id)).size;
  const selectedSessions = selectedId
    ? monthlySessions.filter(({ workout }) => workout.exercises.some((exercise) => contributionsFor(exercise).some(contribution => contribution.id === selectedId && (showSynergists || contribution.factor >= 1))))
    : monthlySessions;

  const focus = useMemo(() => MUSCLES.map((muscle) => {
    let prescribedSets = 0;
    let exerciseCount = 0;
    monthlySessions.forEach(({ workout }) => workout.exercises.forEach((exercise) => {
      const contribution = contributionsFor(exercise).find(item => item.id === muscle.id && (showSynergists || item.factor >= 1));
      if (contribution) {
        prescribedSets += Math.max(0, exercise.sets || 0) * contribution.factor;
        exerciseCount += contribution.factor;
      }
    }));
    return { ...muscle, prescribedSets, exerciseCount };
  }), [monthlySessions, showSynergists]);
  const volumeByMuscle = useMemo(() => Object.fromEntries(focus.map(muscle => [muscle.id, mapMode === "set-volume" ? muscle.prescribedSets : muscle.exerciseCount])), [focus, mapMode]);
  const totalSets = focus.reduce((sum, muscle) => sum + muscle.prescribedSets, 0);
  const selectedFocus = selectedId ? focus.find((muscle) => muscle.id === selectedId) ?? null : null;
  const share = selectedFocus && totalSets > 0 ? selectedFocus.prescribedSets / totalSets * 100 : 0;
  const average = focus.filter((muscle) => muscle.prescribedSets > 0).reduce((sum, muscle) => sum + muscle.prescribedSets, 0) / Math.max(1, focus.filter((muscle) => muscle.prescribedSets > 0).length);
  const focusLabel = !selectedFocus ? "Visão geral da distribuição muscular" : selectedFocus.prescribedSets === 0 ? "Sem estímulo identificado" : selectedFocus.prescribedSets >= average * 1.25 ? "Foco elevado" : selectedFocus.prescribedSets <= average * 0.75 ? "Menor prioridade" : "Foco equilibrado";
  const coveredMuscleIds = useMemo(() => focus.filter((muscle) => muscle.exerciseCount > 0).map((muscle) => muscle.id), [focus]);
  const unknownCount = monthlySessions.reduce((sum, { workout }) => sum + workout.exercises.filter((exercise) => contributionsFor(exercise).length === 0).length, 0);

  return (
    <AppScreen>
      <View className="pt-5">
        <Eyebrow>ANÁLISE CORPORAL</Eyebrow>
        <Text className="mt-2 text-[30px] font-extrabold tracking-[-1.2px] text-ink">Mapa anatômico</Text>
        <Text className="mt-2 text-[13px] leading-5 text-muted">Explore músculos, tendões e regiões aponeuróticas e veja como sua prescrição se relaciona com essas estruturas.</Text>
      </View>

      <View className="mt-6 rounded-[26px] border border-line bg-white p-4">
        <View className="flex-row items-center justify-between gap-2">
        <View><Eyebrow>MODELO ANATÔMICO MASCULINO</Eyebrow><Text className="mt-1 text-[17px] font-extrabold text-ink">Selecione uma região</Text></View>
          <MotionPressable onPress={() => { setSelectedId(null); setSelectedMeshName(null); }} className={`rounded-full border px-3 py-2 ${selectedId === null ? "border-[#477BC8] bg-[#EAF2FF]" : "border-line bg-[#FAFAF8]"}`}><Text className={`text-[10px] font-bold ${selectedId === null ? "text-[#2866B5]" : "text-muted"}`}>Ver todos</Text></MotionPressable>
        </View>
        <View className="mt-4 flex-row flex-wrap gap-2">
          <MotionPressable onPress={() => { setAnatomyType("muscles"); setSelectedId(null); setSelectedMeshName(null); }} className={`rounded-full border px-3 py-2 ${anatomyType === "muscles" ? "border-[#477BC8] bg-[#EAF2FF]" : "border-line bg-[#FAFAF8]"}`}><Text className={`text-[10px] font-bold ${anatomyType === "muscles" ? "text-[#2866B5]" : "text-muted"}`}>Músculos</Text></MotionPressable>
          <MotionPressable onPress={() => { setAnatomyType("tendons"); setSelectedId(null); setSelectedMeshName(null); setShowSynergists(false); }} className={`rounded-full border px-3 py-2 ${anatomyType === "tendons" ? "border-[#477BC8] bg-[#EAF2FF]" : "border-line bg-[#FAFAF8]"}`}><Text className={`text-[10px] font-bold ${anatomyType === "tendons" ? "text-[#2866B5]" : "text-muted"}`}>Tendões / aponeuroses</Text></MotionPressable>
        </View>
        {anatomyType === "muscles" && <View className="mt-4 flex-row flex-wrap gap-2">
          {([
            ["selection", "Interativo"], ["exercise-volume", "Exercícios"], ["set-volume", "Séries"], ["coverage", "Cobertura"],
          ] as const).map(([value, label]) => <MotionPressable key={value} onPress={() => setMapMode(value)} className={`rounded-full border px-3 py-2 ${mapMode === value ? "border-[#477BC8] bg-[#EAF2FF]" : "border-line bg-[#FAFAF8]"}`}><Text className={`text-[10px] font-bold ${mapMode === value ? "text-[#2866B5]" : "text-muted"}`}>{label}</Text></MotionPressable>)}
        </View>}
        <View className="mt-4">
          <Anatomy3DViewer selectedMuscleId={selectedId} onMuscleSelected={setSelectedId} selectedMeshName={selectedMeshName} onMeshSelected={setSelectedMeshName} coveredMuscleIds={coveredMuscleIds} volumeByMuscle={volumeByMuscle} mode={mapMode} anatomyType={anatomyType} selectedTendonName={selectedTendonName} onTendonSelected={setSelectedTendonName} volumeByTendon={volumeByTendon} showSynergists={showSynergists} onToggleSynergists={() => setShowSynergists(value => !value)} />
        </View>
        {anatomyType === "muscles" && <View className="mt-3 flex-row flex-wrap gap-3">
          {mapMode === "exercise-volume" || mapMode === "set-volume" ? <><Text className="text-[9px] text-muted">Menor</Text><View className="flex-row items-center gap-1"><View className="h-2.5 w-5 rounded-full bg-[#D9DEE6]" /><View className="h-2.5 w-5 rounded-full bg-[#EFA9A1]" /><View className="h-2.5 w-5 rounded-full bg-[#B51224]" /></View><Text className="text-[9px] text-muted">Maior volume</Text></> : <><View className="flex-row items-center gap-1.5"><View className="h-2.5 w-2.5 rounded-full bg-[#BBF7D0]" /><Text className="text-[9px] text-muted">Com exercícios prescritos</Text></View><View className="flex-row items-center gap-1.5"><View className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" /><Text className="text-[9px] text-muted">Selecionado</Text></View></>}
        </View>}
        {anatomyType === "tendons" && <View className="mt-3 flex-row flex-wrap items-center gap-2"><Text className="text-[9px] text-muted">Menor exposição</Text><View className="flex-row items-center gap-1"><View className="h-2.5 w-5 rounded-full bg-[#D9DEE6]" /><View className="h-2.5 w-5 rounded-full bg-[#EFA9A1]" /><View className="h-2.5 w-5 rounded-full bg-[#B51224]" /></View><Text className="text-[9px] text-muted">Maior</Text><View className="ml-1 h-2.5 w-2.5 rounded-full bg-[#2563EB]" /><Text className="text-[9px] text-muted">Selecionado</Text></View>}
        {anatomyType === "muscles" && <View className="mt-4 flex-row gap-3">
          <View className="flex-1">
            {MUSCLES.filter((muscle) => muscle.region !== "Pernas").map((muscle) => (
              <MotionPressable key={muscle.id} onPress={() => (setSelectedId((current) => current === muscle.id ? null : muscle.id), setSelectedMeshName(null))} className={`mb-2 rounded-xl border px-3 py-3 ${selectedId === muscle.id ? "border-[#477BC8] bg-[#EAF2FF]" : "border-line bg-[#FAFAF8]"}`}>
                <Text className={`text-[12px] font-bold ${selectedId === muscle.id ? "text-[#2866B5]" : "text-ink"}`}>{muscle.name}</Text>
              </MotionPressable>
            ))}
          </View>
        </View>}
        {anatomyType === "muscles" && <View className="mt-2 flex-row flex-wrap gap-2">
          {MUSCLES.filter((muscle) => muscle.region === "Pernas").map((muscle) => <MotionPressable key={muscle.id} onPress={() => (setSelectedId((current) => current === muscle.id ? null : muscle.id), setSelectedMeshName(null))} className={`rounded-full border px-3 py-2 ${selectedId === muscle.id ? "border-[#477BC8] bg-[#EAF2FF]" : "border-line bg-white"}`}><Text className={`text-[11px] font-bold ${selectedId === muscle.id ? "text-[#2866B5]" : "text-ink"}`}>{muscle.name}</Text></MotionPressable>)}
        </View>}
      </View>

      {anatomyType === "muscles" ? <>
      <SectionTitle>Foco da prescrição</SectionTitle>
      <View className="rounded-[24px] bg-[#17211B] p-5">
        <View className="flex-row items-center justify-between"><Tag tone="lime">{selected?.name ?? "Todos os grupos"}</Tag><Target color="#B6D77A" size={20} /></View>
        <View className="mt-4 flex-row items-end justify-between"><View><Text className="text-[34px] font-extrabold text-white">{(selectedFocus?.prescribedSets ?? totalSets).toFixed(showSynergists ? 1 : 0)}</Text><Text className="text-[11px] text-white/60">{showSynergists ? "séries equivalentes estimadas" : selectedFocus ? "séries prescritas no mês" : "séries prescritas no mês · total"}</Text></View>{selectedFocus ? <Text className="pb-1 text-[18px] font-bold text-[#B6D77A]">{share.toFixed(0)}%</Text> : null}</View>
        <View className="mt-3 h-2 overflow-hidden rounded-full bg-white/15"><View className="h-full rounded-full bg-[#8FB65C]" style={{ width: `${selectedFocus ? Math.min(100, share) : 100}%` }} /></View>
        <Text className="mt-3 text-[12px] font-bold text-white">{focusLabel}</Text>
        <Text className="mt-1 text-[11px] leading-4 text-white/55">Comparação relativa entre os grupos musculares identificados na prescrição deste mês. Não representa uma avaliação física nem mede crescimento muscular.</Text>
      </View>

      <SectionTitle>Distribuição por grupo</SectionTitle>
      <View className="rounded-[22px] border border-line bg-white p-4">
        {focus.map((muscle) => <MotionPressable key={muscle.id} onPress={() => (setSelectedId((current) => current === muscle.id ? null : muscle.id), setSelectedMeshName(null))} className="mb-4 last:mb-0">
          <View className="mb-2 flex-row items-center justify-between"><Text className={`text-[12px] font-bold ${muscle.id === selectedId ? "text-[#2866B5]" : "text-ink"}`}>{muscle.name}</Text><Text className="text-[11px] font-semibold text-muted">{muscle.prescribedSets.toFixed(showSynergists ? 1 : 0)} séries {showSynergists ? "eq." : ""} · {showSynergists ? `${muscle.exerciseCount.toFixed(1)} estímulo eq.` : `${muscle.exerciseCount} exercícios`}</Text></View>
          <ProgressTrack value={totalSets ? muscle.prescribedSets / totalSets * 100 : 0} />
        </MotionPressable>)}
        {unknownCount > 0 ? <View className="mt-2 flex-row items-start gap-2 rounded-xl bg-[#FFF6E8] p-3"><Info color="#A36A20" size={16} /><Text className="flex-1 text-[10px] leading-4 text-[#85591F]">{unknownCount} exercício(s) não puderam ser associados a um grupo muscular. O resultado pode ficar incompleto até que o grupo seja cadastrado no catálogo.</Text></View> : null}
      </View>

      <SectionTitle action={<View className="flex-row items-center gap-1"><CalendarCheck2 size={14} color="#7C8178" /><Text className="text-[10px] font-bold uppercase text-muted">Agenda e histórico</Text></View>}>Exercícios e treinos</SectionTitle>
      <View className="mb-3 flex-row items-center justify-between rounded-2xl border border-line bg-white px-3 py-2">
        <MotionPressable onPress={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))} className="p-2"><ChevronLeft color="#17211B" size={18} /></MotionPressable>
        <Text className="text-[13px] font-extrabold capitalize text-ink">{formatMonth(month)}</Text>
        <MotionPressable onPress={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))} className="p-2"><ChevronRight color="#17211B" size={18} /></MotionPressable>
      </View>
      {selectedSessions.length ? selectedSessions.map(({ date, workout, completed }, index) => {
        const exerciseNames = workout.exercises.flatMap((exercise) => {
          const contributions = contributionsFor(exercise).filter(contribution => showSynergists || contribution.factor >= 1);
          const contribution = selectedId ? contributions.find(item => item.id === selectedId) : contributions.find(item => item.factor >= 1);
          return contribution ? [{ ...exercise, stimulus: contribution.factor }] : [];
        });
        const sets = exerciseNames.reduce((sum, exercise) => sum + exercise.sets, 0);
        return <View key={`${date}-${workout.id}-${index}`} className="mb-3 rounded-[20px] border border-line bg-white p-4">
          <View className="flex-row items-center justify-between"><Text className="text-[11px] font-bold text-muted">{new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(new Date(`${date}T12:00:00`))}</Text><Tag tone={completed ? "lime" : "light"}>{completed ? "Concluído" : "Prescrito"}</Tag></View>
          <View className="mt-2 flex-row items-center gap-3"><View className="h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB]"><Dumbbell color="#536747" size={18} /></View><View className="flex-1"><Text className="text-[14px] font-extrabold text-ink">{workout.name}</Text><Text className="mt-1 text-[10px] text-muted">{exerciseNames.length} exercícios · {sets} séries destinadas</Text></View></View>
          <View className="mt-3 gap-2">{exerciseNames.map((exercise) => <View key={exercise.id} className="flex-row items-center justify-between gap-3 rounded-xl bg-[#F7F8F5] px-3 py-2"><View className="min-w-0 flex-1"><Text className="text-[11px] font-bold text-ink">{exercise.name}</Text><Text className="mt-0.5 text-[9px] text-muted">{exercise.muscle}{exercise.stimulus < 1 ? ` · Estímulo secundário ${Math.round(exercise.stimulus * 100)}%` : " · Focal"}</Text></View><Text className="text-right text-[9px] font-semibold text-muted">{exercise.sets} × {exercise.reps}{exercise.rest ? ` · ${exercise.rest}` : ""}</Text></View>)}</View>
        </View>;
      }) : <View className="items-center rounded-[22px] border border-dashed border-line bg-white px-5 py-8"><Activity color="#A0A49B" size={24} /><Text className="mt-3 text-[13px] font-bold text-ink">Nenhum treino encontrado</Text><Text className="mt-1 text-center text-[11px] leading-4 text-muted">Não há treinos deste grupo muscular na agenda disponível para este mês.</Text></View>}
      </> : <>
        <SectionTitle>Exposição tendínea estimada</SectionTitle>
        <View className="rounded-[22px] border border-[#D9C6A3] bg-[#F7F0E4] p-4">
          <Eyebrow>{selectedTendonName ?? "TENDÃO CALCÂNEO · VISÃO GERAL"}</Eyebrow>
          <View className="mt-3 flex-row gap-2">
            <View className="flex-1 rounded-xl bg-white/75 p-3"><Text className="text-[9px] text-[#806B4B]">Exercícios associados</Text><Text className="mt-1 text-[24px] font-extrabold text-[#57452B]">{tendonExercises.length}</Text></View>
            <View className="flex-1 rounded-xl bg-white/75 p-3"><Text className="text-[9px] text-[#806B4B]">Séries eq. · reps eq.</Text><Text className="mt-1 text-[24px] font-extrabold text-[#57452B]">{tendonSets.toFixed(1)} · {tendonRepetitions.toFixed(0)}</Text></View>
            <View className="flex-1 rounded-xl bg-white/75 p-3"><Text className="text-[9px] text-[#806B4B]">Treinos</Text><Text className="mt-1 text-[24px] font-extrabold text-[#57452B]">{tendonWorkoutCount}</Text></View>
          </View>
          <Text className="mt-3 text-[10px] leading-5 text-[#806B4B]">Toque em uma estrutura no modelo para filtrar os exercícios. A cor vai do cinza-azulado ao coral e vermelho conforme a exposição estimada por séries × repetições × associação muscular. Isso não mede tensão mecânica, carga real ou risco de lesão; associações das fáscias são aproximadas.</Text>
        </View>
        <SectionTitle>Exercícios relacionados</SectionTitle>
        {tendonExercises.length ? tendonExercises.map(({ date, workout, completed, exercise, stimulus }, index) => <View key={`${date}-${workout.id}-${exercise.id}-${index}`} className="mb-2 flex-row items-center justify-between gap-3 rounded-xl border border-line bg-white p-3"><View className="min-w-0 flex-1"><Text className="text-[11px] font-bold text-ink">{exercise.name}</Text><Text className="mt-1 text-[9px] text-muted">{workout.name} · {new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(new Date(`${date}T12:00:00`))} · associação {Math.round(stimulus * 100)}% · {completed ? "Concluído" : "Prescrito"}</Text></View><Text className="text-[10px] font-semibold text-muted">{exercise.sets} × {exercise.reps}</Text></View>) : <View className="rounded-[20px] border border-dashed border-line bg-white px-5 py-8"><Text className="text-center text-[12px] font-bold text-ink">Nenhum exercício associado</Text><Text className="mt-1 text-center text-[10px] leading-4 text-muted">Não foram encontrados exercícios associados aos grupos musculares relacionados a esta estrutura neste mês.</Text></View>}
      </>}

      <SectionTitle>Evolução estimada</SectionTitle>
      <View className="mb-8 rounded-[22px] border border-dashed border-[#C8D2BD] bg-[#F7F9F3] p-5">
        <View className="flex-row items-center gap-2"><Activity color="#718A54" size={18} /><Text className="text-[13px] font-extrabold text-ink">Área preparada para análise com ML</Text></View>
        <Text className="mt-2 text-[11px] leading-5 text-muted">Futuramente, gráficos poderão estimar tendências usando histórico de cargas, repetições, volume, avaliações físicas e consistência. A distribuição atual mostra apenas o foco da prescrição — ainda não prevê hipertrofia ou resultados individuais.</Text>
      </View>
    </AppScreen>
  );
}
