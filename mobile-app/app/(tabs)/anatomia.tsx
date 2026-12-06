import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { Activity, CalendarCheck2, ChevronLeft, ChevronRight, Dumbbell, Info, Target } from "lucide-react-native";
import { AppScreen, Eyebrow, MotionPressable, ProgressTrack, SectionTitle, Tag } from "@/components/ui";
import { useStudentData } from "@/context/StudentDataContext";
import type { WorkoutPlan } from "@/data/workouts";
import { Anatomy3DViewer } from "@/components/Anatomy3DViewer";
import type { AnatomySex } from "open-anatomy-3d";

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
const resolveAnatomyMuscleId = (label: string) => muscleFor(label)?.id ?? null;
function monthKey(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`; }
function formatMonth(date: Date) { return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(date); }

type PlannedSession = { date: string; workout: WorkoutPlan; completed: boolean };

export default function AnatomyScreen() {
  const { data } = useStudentData();
  const [selectedId, setSelectedId] = useState("peitoral");
  const [sex, setSex] = useState<AnatomySex>("male");
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const selected = MUSCLES.find((muscle) => muscle.id === selectedId) ?? MUSCLES[0];

  const sessions = useMemo<PlannedSession[]>(() => {
    const completed = new Set(data.executions.map((execution) => `${execution.treinoId}:${execution.data.slice(0, 10)}`));
    const planned: PlannedSession[] = [];
    data.schedule.forEach((day) => day.workouts.forEach((workout) => {
      if (workout.kind !== "strength") return;
      planned.push({ date: day.date, workout, completed: completed.has(`${workout.id}:${day.date}`) });
    }));
    return planned;
  }, [data.executions, data.schedule]);

  const monthlySessions = sessions.filter((item) => item.date.startsWith(monthKey(month)));
  const selectedSessions = monthlySessions.filter(({ workout }) => workout.exercises.some((exercise) => muscleFor(exercise.muscle) ?.id === selectedId || muscleFor(exercise.name)?.id === selectedId));

  const focus = MUSCLES.map((muscle) => {
    let prescribedSets = 0;
    let exerciseCount = 0;
    monthlySessions.forEach(({ workout }) => workout.exercises.forEach((exercise) => {
      if (muscleFor(exercise.muscle)?.id === muscle.id || muscleFor(exercise.name)?.id === muscle.id) {
        prescribedSets += Math.max(0, exercise.sets || 0);
        exerciseCount += 1;
      }
    }));
    return { ...muscle, prescribedSets, exerciseCount };
  });
  const totalSets = focus.reduce((sum, muscle) => sum + muscle.prescribedSets, 0);
  const selectedFocus = focus.find((muscle) => muscle.id === selectedId)!;
  const share = totalSets > 0 ? selectedFocus.prescribedSets / totalSets * 100 : 0;
  const average = focus.filter((muscle) => muscle.prescribedSets > 0).reduce((sum, muscle) => sum + muscle.prescribedSets, 0) / Math.max(1, focus.filter((muscle) => muscle.prescribedSets > 0).length);
  const focusLabel = selectedFocus.prescribedSets === 0 ? "Sem estímulo identificado" : selectedFocus.prescribedSets >= average * 1.25 ? "Foco elevado" : selectedFocus.prescribedSets <= average * 0.75 ? "Menor prioridade" : "Foco equilibrado";
  const unknownCount = monthlySessions.reduce((sum, { workout }) => sum + workout.exercises.filter((exercise) => !muscleFor(exercise.muscle) && !muscleFor(exercise.name)).length, 0);

  return (
    <AppScreen>
      <View className="pt-5">
        <Eyebrow>ANÁLISE CORPORAL</Eyebrow>
        <Text className="mt-2 text-[30px] font-extrabold tracking-[-1.2px] text-ink">Mapa muscular</Text>
        <Text className="mt-2 text-[13px] leading-5 text-muted">Explore os grupos musculares e veja como sua prescrição distribui o estímulo ao longo do mês.</Text>
      </View>

      <View className="mt-6 rounded-[26px] border border-line bg-white p-4">
        <View className="flex-row items-center justify-between">
          <View><Eyebrow>MODELO ANATÔMICO</Eyebrow><Text className="mt-1 text-[17px] font-extrabold text-ink">Selecione uma região</Text></View>
          <View className="flex-row rounded-full bg-[#F1F2EE] p-1">
            {([{ id: "male", label: "Masculino" }, { id: "female", label: "Feminino" }] as const).map((option) => <MotionPressable key={option.id} onPress={() => setSex(option.id)} className={`rounded-full px-3 py-2 ${sex === option.id ? "bg-[#17211B]" : "bg-transparent"}`}><Text className={`text-[10px] font-bold ${sex === option.id ? "text-white" : "text-muted"}`}>{option.label}</Text></MotionPressable>)}
          </View>
        </View>
        <View className="mt-4">
          <Anatomy3DViewer sex={sex} selectedMuscleId={selectedId} onMuscleSelected={setSelectedId} resolveMuscleId={resolveAnatomyMuscleId} />
        </View>
        <View className="mt-4 flex-row gap-3">
          <View className="flex-1">
            {MUSCLES.filter((muscle) => muscle.region !== "Pernas").map((muscle) => (
              <MotionPressable key={muscle.id} onPress={() => setSelectedId(muscle.id)} className={`mb-2 rounded-xl border px-3 py-3 ${selectedId === muscle.id ? "border-[#477BC8] bg-[#EAF2FF]" : "border-line bg-[#FAFAF8]"}`}>
                <Text className={`text-[12px] font-bold ${selectedId === muscle.id ? "text-[#2866B5]" : "text-ink"}`}>{muscle.name}</Text>
              </MotionPressable>
            ))}
          </View>
        </View>
        <View className="mt-2 flex-row flex-wrap gap-2">
          {MUSCLES.filter((muscle) => muscle.region === "Pernas").map((muscle) => <MotionPressable key={muscle.id} onPress={() => setSelectedId(muscle.id)} className={`rounded-full border px-3 py-2 ${selectedId === muscle.id ? "border-[#477BC8] bg-[#EAF2FF]" : "border-line bg-white"}`}><Text className={`text-[11px] font-bold ${selectedId === muscle.id ? "text-[#2866B5]" : "text-ink"}`}>{muscle.name}</Text></MotionPressable>)}
        </View>
      </View>

      <SectionTitle>Foco da prescrição</SectionTitle>
      <View className="rounded-[24px] bg-[#17211B] p-5">
        <View className="flex-row items-center justify-between"><Tag tone="lime">{selected.name}</Tag><Target color="#B6D77A" size={20} /></View>
        <View className="mt-4 flex-row items-end justify-between"><View><Text className="text-[34px] font-extrabold text-white">{selectedFocus.prescribedSets}</Text><Text className="text-[11px] text-white/60">séries prescritas no mês</Text></View><Text className="pb-1 text-[18px] font-bold text-[#B6D77A]">{share.toFixed(0)}%</Text></View>
        <View className="mt-3 h-2 overflow-hidden rounded-full bg-white/15"><View className="h-full rounded-full bg-[#8FB65C]" style={{ width: `${Math.min(100, share)}%` }} /></View>
        <Text className="mt-3 text-[12px] font-bold text-white">{focusLabel}</Text>
        <Text className="mt-1 text-[11px] leading-4 text-white/55">Comparação relativa entre os grupos musculares identificados na prescrição deste mês. Não representa uma avaliação física nem mede crescimento muscular.</Text>
      </View>

      <SectionTitle>Distribuição por grupo</SectionTitle>
      <View className="rounded-[22px] border border-line bg-white p-4">
        {focus.map((muscle) => <MotionPressable key={muscle.id} onPress={() => setSelectedId(muscle.id)} className="mb-4 last:mb-0">
          <View className="mb-2 flex-row items-center justify-between"><Text className={`text-[12px] font-bold ${muscle.id === selectedId ? "text-[#2866B5]" : "text-ink"}`}>{muscle.name}</Text><Text className="text-[11px] font-semibold text-muted">{muscle.prescribedSets} séries · {muscle.exerciseCount} exercícios</Text></View>
          <ProgressTrack value={totalSets ? muscle.prescribedSets / totalSets * 100 : 0} />
        </MotionPressable>)}
        {unknownCount > 0 ? <View className="mt-2 flex-row items-start gap-2 rounded-xl bg-[#FFF6E8] p-3"><Info color="#A36A20" size={16} /><Text className="flex-1 text-[10px] leading-4 text-[#85591F]">{unknownCount} exercício(s) não puderam ser associados a um grupo muscular. O resultado pode ficar incompleto até que o grupo seja cadastrado no catálogo.</Text></View> : null}
      </View>

      <SectionTitle action={<View className="flex-row items-center gap-1"><CalendarCheck2 size={14} color="#7C8178" /><Text className="text-[10px] font-bold uppercase text-muted">Agenda e histórico</Text></View>}>Treinos do músculo</SectionTitle>
      <View className="mb-3 flex-row items-center justify-between rounded-2xl border border-line bg-white px-3 py-2">
        <MotionPressable onPress={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))} className="p-2"><ChevronLeft color="#17211B" size={18} /></MotionPressable>
        <Text className="text-[13px] font-extrabold capitalize text-ink">{formatMonth(month)}</Text>
        <MotionPressable onPress={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))} className="p-2"><ChevronRight color="#17211B" size={18} /></MotionPressable>
      </View>
      {selectedSessions.length ? selectedSessions.map(({ date, workout, completed }, index) => {
        const exerciseNames = workout.exercises.filter((exercise) => muscleFor(exercise.muscle)?.id === selectedId || muscleFor(exercise.name)?.id === selectedId);
        const sets = exerciseNames.reduce((sum, exercise) => sum + exercise.sets, 0);
        return <View key={`${date}-${workout.id}-${index}`} className="mb-3 rounded-[20px] border border-line bg-white p-4">
          <View className="flex-row items-center justify-between"><Text className="text-[11px] font-bold text-muted">{new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(new Date(`${date}T12:00:00`))}</Text><Tag tone={completed ? "lime" : "light"}>{completed ? "Concluído" : "Prescrito"}</Tag></View>
          <View className="mt-2 flex-row items-center gap-3"><View className="h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB]"><Dumbbell color="#536747" size={18} /></View><View className="flex-1"><Text className="text-[14px] font-extrabold text-ink">{workout.name}</Text><Text className="mt-1 text-[10px] text-muted">{exerciseNames.length} exercícios · {sets} séries destinadas</Text></View></View>
          <Text className="mt-3 text-[11px] leading-5 text-muted">{exerciseNames.map((exercise) => exercise.name).join(" · ")}</Text>
        </View>;
      }) : <View className="items-center rounded-[22px] border border-dashed border-line bg-white px-5 py-8"><Activity color="#A0A49B" size={24} /><Text className="mt-3 text-[13px] font-bold text-ink">Nenhum treino encontrado</Text><Text className="mt-1 text-center text-[11px] leading-4 text-muted">Não há treinos deste grupo muscular na agenda disponível para este mês.</Text></View>}

      <SectionTitle>Evolução estimada</SectionTitle>
      <View className="mb-8 rounded-[22px] border border-dashed border-[#C8D2BD] bg-[#F7F9F3] p-5">
        <View className="flex-row items-center gap-2"><Activity color="#718A54" size={18} /><Text className="text-[13px] font-extrabold text-ink">Área preparada para análise com ML</Text></View>
        <Text className="mt-2 text-[11px] leading-5 text-muted">Futuramente, gráficos poderão estimar tendências usando histórico de cargas, repetições, volume, avaliações físicas e consistência. A distribuição atual mostra apenas o foco da prescrição — ainda não prevê hipertrofia ou resultados individuais.</Text>
      </View>
    </AppScreen>
  );
}
