import { useMemo, useState } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";
import { CalendarDays, Check, ChevronLeft, ChevronRight, LockKeyhole, Save } from "lucide-react-native";

import type { StudentScheduleDay } from "@/services/studentService";
import type { WorkoutPlan } from "@/data/workouts";

type Props = {
  schedule: StudentScheduleDay[];
  completedWorkoutKeys: Set<string>;
  dayNotes: Record<string, string>;
  offline: boolean;
  onSaveNote: (date: string, note: string) => Promise<void>;
  onOpenWorkout: (workoutId: string, date: string) => void;
};

const weekdays = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"];
const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getMonthGrid(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Math.ceil((offset + count) / 7) * 7;
  return Array.from({ length: cells }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index - offset + 1));
}

export function WorkoutScheduleCalendar({ schedule, completedWorkoutKeys, dayNotes, offline, onSaveNote, onOpenWorkout }: Props) {
  const todayKey = dateKey(new Date());
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingNote, setSavingNote] = useState(false);
  const scheduleByDate = useMemo(() => new Map(schedule.map(day => [day.date, day])), [schedule]);
  const offlineWeekStart = new Date();
  offlineWeekStart.setDate(offlineWeekStart.getDate() - ((offlineWeekStart.getDay() + 6) % 7));
  const offlineWeekEnd = new Date(offlineWeekStart);
  offlineWeekEnd.setDate(offlineWeekEnd.getDate() + 6);
  const offlineRange = { start: dateKey(offlineWeekStart), end: dateKey(offlineWeekEnd) };
  const selectedDateForMode = offline && (selectedDate < offlineRange.start || selectedDate > offlineRange.end) ? todayKey : selectedDate;
  const currentMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const visibleMonthForMode = offline ? currentMonth : visibleMonth;
  const monthGrid = useMemo(() => getMonthGrid(visibleMonthForMode), [visibleMonthForMode]);
  const selectedDay = scheduleByDate.get(selectedDateForMode);
  const selectedNote = dayNotes[selectedDateForMode] ?? "";
  const noteDraft = noteDrafts[selectedDateForMode] ?? selectedNote;

  function changeMonth(offset: number) {
    if (offline) return;
    const next = new Date(visibleMonthForMode.getFullYear(), visibleMonthForMode.getMonth() + offset, 1);
    const prefix = dateKey(next).slice(0, 7);
    setVisibleMonth(next);
    setSelectedDate(schedule.find(day => day.date.startsWith(prefix))?.date ?? dateKey(next));
  }

  async function saveNote() {
    setSavingNote(true);
    try {
      await onSaveNote(selectedDateForMode, noteDraft);
      setNoteDrafts(current => {
        const next = { ...current };
        delete next[selectedDateForMode];
        return next;
      });
    } catch {
      Alert.alert("Não foi possível salvar a nota", "O texto continua nesta tela. Verifique o armazenamento do aparelho e tente novamente.");
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <View className="rounded-[24px] border border-line bg-white p-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EEF1E8]"><CalendarDays color="#61764D" size={17} /></View>
          <View>
            <Text className="text-[12px] font-extrabold text-ink">Calendário de treinos</Text>
            <Text className="mt-0.5 text-[9px] text-muted">Toque em um dia para ver a programação</Text>
          </View>
        </View>
        {offline ? <View className="rounded-full bg-[#F8EDE6] px-2.5 py-1"><Text className="text-[8px] font-extrabold text-[#965B45]">SEMANA ATUAL</Text></View> : null}
      </View>

      <View className="mt-4 flex-row items-center justify-between">
        <Pressable accessibilityRole="button" accessibilityLabel="Mês anterior" onPress={() => changeMonth(-1)} disabled={offline} className="h-9 w-9 items-center justify-center rounded-full bg-[#F4F3EE] disabled:opacity-30"><ChevronLeft color="#465345" size={18} /></Pressable>
        <Text className="text-[13px] font-extrabold text-ink">{monthNames[visibleMonthForMode.getMonth()]} {visibleMonthForMode.getFullYear()}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Próximo mês" onPress={() => changeMonth(1)} disabled={offline} className="h-9 w-9 items-center justify-center rounded-full bg-[#F4F3EE] disabled:opacity-30"><ChevronRight color="#465345" size={18} /></Pressable>
      </View>

      <View className="mt-3 flex-row flex-wrap">
        {weekdays.map(day => <View key={day} className="h-7 w-[14.2857%] items-center justify-center"><Text className="text-[8px] font-extrabold tracking-[0.5px] text-[#9A9D94]">{day}</Text></View>)}
        {monthGrid.map((date, index) => {
          const key = dateKey(date);
          const day = scheduleByDate.get(key);
          const isSelected = selectedDateForMode === key;
          const isToday = key === todayKey;
          const inMonth = date.getMonth() === visibleMonthForMode.getMonth();
          const availableOffline = !offline || (key >= offlineRange.start && key <= offlineRange.end);
          const hasWorkouts = Boolean(day?.workouts.length);
          const done = Boolean(day?.workouts.length) && day!.workouts.every(workout => completedWorkoutKeys.has(`${workout.id}:${key}`));
          return (
            <Pressable key={`${key}-${index}`} onPress={() => { if (availableOffline) { setSelectedDate(key); if (!offline && !inMonth) setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1)); } }} disabled={!availableOffline} className="h-11 w-[14.2857%] items-center justify-center">
              <View className={`h-8 w-8 items-center justify-center rounded-xl ${isSelected ? "bg-ink" : isToday ? "border border-[#A9BD8D] bg-[#F1F5EA]" : ""} ${!availableOffline || !inMonth ? "opacity-25" : ""}`}>
                <Text className={`text-[11px] font-bold ${isSelected ? "text-white" : isToday ? "text-[#526447]" : "text-ink"}`}>{date.getDate()}</Text>
                {hasWorkouts ? <View className={`mt-0.5 h-1 w-1 rounded-full ${isSelected ? "bg-lime" : done ? "bg-[#7D9B5E]" : "bg-[#A7B48E]"}`} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View className="mt-3 rounded-2xl bg-[#F6F5F0] p-3">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-[9px] font-bold uppercase tracking-[0.8px] text-[#81877B]">DIA SELECIONADO</Text>
            <Text className="mt-1 text-[13px] font-extrabold text-ink">{new Date(`${selectedDateForMode}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}</Text>
          </View>
          {selectedDate === todayKey ? <View className="rounded-full bg-lime px-2.5 py-1"><Text className="text-[8px] font-extrabold text-ink">HOJE</Text></View> : null}
        </View>

        {selectedDay?.workouts.length ? selectedDay.workouts.map((workout: WorkoutPlan) => {
          const done = completedWorkoutKeys.has(`${workout.id}:${selectedDate}`);
          const canStart = selectedDate === todayKey && !done;
          return (
            <Pressable key={workout.id} onPress={() => onOpenWorkout(workout.id, selectedDate)} className="mt-3 flex-row items-center gap-3 rounded-xl border border-[#E7E5DD] bg-white p-3 active:opacity-80">
              <View className={`h-9 w-9 items-center justify-center rounded-xl ${done ? "bg-[#E8EDDE]" : "bg-[#F0F1E9]"}`}>{done ? <Check color="#617B4C" size={17} /> : <CalendarDays color="#657653" size={16} />}</View>
              <View className="min-w-0 flex-1">
                <Text numberOfLines={1} className="text-[11px] font-extrabold text-ink">{workout.name}</Text>
                <Text className="mt-0.5 text-[9px] text-muted">{done ? "Sessão concluída" : canStart ? `${workout.exercises.length} exercícios · disponível hoje` : selectedDate < todayKey ? "Treino anterior · somente consulta" : "Treino futuro · somente consulta"}</Text>
              </View>
              {done ? <Text className="text-[8px] font-extrabold text-[#617B4C]">CONCLUÍDO</Text> : canStart ? <ChevronRight color="#89917F" size={17} /> : <LockKeyhole color="#A2A59C" size={14} />}
            </Pressable>
          );
        }) : (
          <Text className="py-4 text-center text-[10px] text-muted">{offline && !selectedDay ? "Este dia não está disponível no cache offline. Conecte-se para consultar a programação completa." : "Nenhum treino programado para este dia."}</Text>
        )}

        <View className="mt-3 border-t border-[#E6E4DC] pt-3">
          <View className="flex-row items-center justify-between"><Text className="text-[10px] font-extrabold text-ink">Nota pessoal do dia</Text><Text className="text-[8px] font-semibold text-[#8C9286]">Somente neste aparelho</Text></View>
          <TextInput value={noteDraft} onChangeText={value => setNoteDrafts(current => ({ ...current, [selectedDateForMode]: value }))} onBlur={() => { if (noteDraft !== selectedNote) void saveNote(); }} multiline maxLength={500} placeholder="Ex.: dormir melhor, observar desconforto, ajustar horário..." placeholderTextColor="#9A9D94" textAlignVertical="top" className="mt-2 min-h-[66px] rounded-xl bg-white px-3 py-2.5 text-[10px] leading-4 text-ink" />
          <Pressable onPress={() => void saveNote()} disabled={savingNote || noteDraft === selectedNote} className="mt-2 h-9 flex-row items-center justify-center gap-2 self-end rounded-xl bg-ink px-3 disabled:opacity-40">
            <Save color="#C8EF73" size={13} /><Text className="text-[9px] font-extrabold text-white">{savingNote ? "Salvando..." : "Salvar nota"}</Text>
          </Pressable>
        </View>
      </View>

      {offline && offlineRange ? <Text className="mt-3 text-[8px] leading-4 text-[#8D6254]">Enquanto a conexão não estiver estável, apenas os dias desta semana ficam disponíveis ({new Date(`${offlineRange.start}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} a {new Date(`${offlineRange.end}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}).</Text> : null}
    </View>
  );
}
