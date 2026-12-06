import { router } from "expo-router";
import { ArrowRight, Bell, CalendarDays, Check, ChevronRight, Clock3, Dumbbell, Flame, Play, RefreshCw, Sparkles } from "lucide-react-native";
import { ActivityIndicator, Alert, Text, View } from "react-native";

import { AppScreen, EnteringView, Eyebrow, MetricCard, MotionPressable, ProgressTrack, SectionTitle, Tag } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useConnectivity } from "@/context/ConnectivityContext";
import { useStudentData } from "@/context/StudentDataContext";
import { useWorkout } from "@/context/WorkoutContext";
import { DataUnavailableNotice } from "@/components/DataUnavailableNotice";
import { WorkoutLoadingCard } from "@/components/WorkoutLoadingCard";
import { HomeSectionsSkeleton } from "@/components/Skeletons";

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default function HomeScreen() {
  const { activeSession, completedSets, totalSets, beginWorkout, completedHistory, pendingSubmissionCount, isSyncingPendingSubmissions } = useWorkout();
  const { user } = useAuth();
  const { status: networkStatus } = useConnectivity();
  const offline = networkStatus === "offline";
  const { data, isLoading, isRefreshing, error, unreadNotifications, todayWorkout, refresh } = useStudentData();
  const agendaIndisponivel = data.unavailableSections.includes("periodizacao");
  const execucoesIndisponiveis = data.unavailableSections.includes("execucoes");
  const dashboardIndisponivel = Boolean(error) && data.workouts.length === 0 && data.schedule.length === 0 && data.evaluations.length === 0 && data.executions.length === 0;
  const hasSession = Boolean(activeSession);
  const showInitialSkeleton = isLoading && !hasSession && data.workouts.length === 0 && data.schedule.length === 0;
  const progress = totalSets ? (completedSets / totalSets) * 100 : 0;
  const dateLabel = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "long" }).format(new Date());
  const todayKey = dateKey(new Date());
  const todaySchedule = data.schedule.find(day => day.date === todayKey);
  const completedTodayIds = new Set([
    ...data.executions.filter(item => item.fim && item.data.slice(0, 10) === todayKey).map(item => item.treinoId),
    ...completedHistory.filter(item => dateKey(new Date(item.finishedAt)) === todayKey).map(item => item.workoutId),
  ]);
  const todayCompleted = Boolean(todaySchedule?.workouts.length && todaySchedule.workouts.every(workout => completedTodayIds.has(workout.id)));
  const availableTodayWorkout = todaySchedule?.workouts.find(workout => !completedTodayIds.has(workout.id)) ?? (todaySchedule?.workouts.length ? null : todayWorkout);
  const activePlan = data.workouts.find((workout) => workout.id === activeSession?.workoutId) ?? availableTodayWorkout;
  const workoutName = activeSession?.workoutName ?? availableTodayWorkout?.name ?? "Dia de recuperação";
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const weekStart = dateKey(monday);
  const sessionsThisWeek = data.executions.filter((item) => item.data >= weekStart && item.data <= todayKey && item.fim).length;
  const completedDates = new Set(data.executions.filter((item) => item.fim).map((item) => item.data.slice(0, 10)));
  let streak = 0;
  const streakDate = new Date();
  if (!completedDates.has(dateKey(streakDate))) streakDate.setDate(streakDate.getDate() - 1);
  while (completedDates.has(dateKey(streakDate)) && streak < 365) {
    streak += 1;
    streakDate.setDate(streakDate.getDate() - 1);
  }

  function openWorkout() {
    if (!activeSession && todayCompleted) {
      Alert.alert("Treino concluído", pendingSubmissionCount > 0
        ? "Parabéns pelos treinos! Seus dados estão salvos neste aparelho e serão enviados quando a conexão estiver estável. Volte amanhã para mais."
        : "Parabéns pelos treinos! Seus dados foram enviados. Volte amanhã para mais.");
      return;
    }
    if (!activeSession && (dashboardIndisponivel || (agendaIndisponivel && !availableTodayWorkout))) {
      Alert.alert(offline ? "Modo offline" : "Agenda indisponível", offline
        ? "Este treino ainda não foi baixado neste aparelho. Conecte-se à internet para carregar a programação da semana."
        : "Não foi possível consultar a periodização agora. Atualize os dados antes de iniciar um treino programado.");
      return;
    }
    if (!activeSession && availableTodayWorkout && availableTodayWorkout.exercises.length === 0) {
      Alert.alert("Treino sem exercícios", "Seu personal ainda não adicionou exercícios a esta ficha.");
      return;
    }
    if (!activeSession && availableTodayWorkout?.exercises.some((exercise) => exercise.prescriptionMissingFields?.includes("series"))) {
      Alert.alert("Prescrição incompleta", "Há exercícios sem quantidade de séries cadastrada. Peça ao seu personal para completar a ficha antes de iniciar.");
      return;
    }
    if (!activeSession && availableTodayWorkout) beginWorkout(availableTodayWorkout);
    if (activeSession || availableTodayWorkout) router.push("/execucao");
    else Alert.alert("Nenhum treino programado", "Seu personal ainda não vinculou um treino para hoje. Confira a agenda ou fale com ele.");
  }

  function openNotifications() {
    router.push("/notificacoes");
  }

  return (
    <AppScreen refreshing={isRefreshing} onRefresh={() => void refresh().catch(() => undefined)}>
      <View className="flex-row items-center justify-between pt-3">
        <View className="flex-row items-center gap-2.5">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-ink"><Dumbbell color="#C8EF73" size={18} strokeWidth={2.5} /></View>
          <View><Text className="text-[13px] font-black tracking-[1.4px] text-ink">TREINO SYSTEM</Text><Text className="text-[9px] font-semibold uppercase tracking-[1.6px] text-muted">Área do aluno</Text></View>
        </View>
        <View className="flex-row items-center gap-2">
          <MotionPressable onPress={() => void refresh().catch((cause) => Alert.alert("Não foi possível atualizar", cause instanceof Error ? cause.message : "Tente novamente."))} className="h-10 w-10 items-center justify-center rounded-full border border-line bg-white"><RefreshCw color="#29332B" size={16} /></MotionPressable>
          <MotionPressable onPress={openNotifications} className="h-10 w-10 items-center justify-center rounded-full border border-line bg-white">
            <Bell color="#29332B" size={18} />
            {unreadNotifications > 0 ? <View className="absolute right-1 top-1 h-4 min-w-4 items-center justify-center rounded-full bg-[#A85F45] px-1"><Text className="text-[8px] font-black text-white">{unreadNotifications > 9 ? "9+" : unreadNotifications}</Text></View> : null}
          </MotionPressable>
        </View>
      </View>

      <View className="mt-8">
        <Eyebrow>{dateLabel}</Eyebrow>
        <Text className="mt-2 text-[31px] font-black leading-[36px] tracking-[-1.2px] text-ink">Vamos evoluir, {user?.nome?.split(" ")[0] ?? "aluno"}.{"\n"}Um treino de cada vez.</Text>
        <Text className="mt-2 text-[13px] leading-5 text-[#777D74]">Seu planejamento e seus resultados, atualizados com seu personal.</Text>
      </View>

      {error ? <DataUnavailableNotice title="Não foi possível sincronizar seus dados" detail={`${error}${data.workouts.length ? " Seus últimos dados carregados continuam disponíveis." : " Os dados que dependem da API estão ocultos para evitar indicadores incorretos."}`} onRetry={() => void refresh().catch(() => undefined)} retrying={isRefreshing} /> : null}

      {showInitialSkeleton ? <WorkoutLoadingCard /> : <View className="mt-7 overflow-hidden rounded-[28px] bg-ink p-6">
        <View className="absolute -right-10 -top-12 h-44 w-44 rounded-full border-[28px] border-white/[0.04]" />
        <View className="flex-row items-center justify-between">
          <Tag tone="lime">{hasSession ? "TREINO EM ANDAMENTO" : todayCompleted ? "DIA CONCLUÍDO" : (agendaIndisponivel && !availableTodayWorkout) || dashboardIndisponivel ? "AGENDA INDISPONÍVEL" : availableTodayWorkout ? "TREINO DE HOJE" : "AGENDA DE HOJE"}</Tag>
          <Sparkles color="#C8EF73" size={17} />
        </View>
        <Text className="mt-5 text-[29px] font-black tracking-[-1px] text-white">{todayCompleted && !hasSession ? "Dia concluído!" : workoutName}</Text>
        <Text className="mt-1 text-[12px] leading-5 text-white/60">{hasSession ? "Continue de onde você parou" : todayCompleted ? pendingSubmissionCount > 0 || isSyncingPendingSubmissions ? "Parabéns! Sua sessão está salva e será enviada assim que a conexão estiver estável. Volte amanhã para mais." : "Parabéns pelos treinos! Seus dados foram enviados. Volte amanhã para mais." : (agendaIndisponivel && !availableTodayWorkout) || dashboardIndisponivel ? offline ? "Modo offline: o treino de hoje ainda não está disponível no cache deste aparelho." : "Não foi possível consultar o treino programado." : availableTodayWorkout?.focus ?? "Hoje também faz parte da sua evolução."}</Text>
        <View className="mt-5 flex-row items-center gap-5">
          <View className="flex-row items-center gap-1.5"><Clock3 color="#C8EF73" size={14} /><Text className="text-[11px] font-semibold text-white/80">{activePlan ? activePlan.duration > 0 ? `~${activePlan.duration} min` : "Duração não estimada" : "Sem duração"}</Text></View>
          <View className="flex-row items-center gap-1.5"><Dumbbell color="#C8EF73" size={14} /><Text className="text-[11px] font-semibold text-white/80">{hasSession ? `${completedSets}/${totalSets} séries` : (agendaIndisponivel && !availableTodayWorkout) || dashboardIndisponivel ? "Dados indisponíveis" : availableTodayWorkout ? `${availableTodayWorkout.exercises.length} exercícios` : "Descanso"}</Text></View>
        </View>
        {hasSession ? <View className="mt-5"><View className="mb-2 flex-row justify-between"><Text className="text-[10px] font-semibold text-white/60">Progresso da sessão</Text><Text className="text-[10px] font-bold text-lime">{Math.round(progress)}%</Text></View><ProgressTrack value={progress} dark /></View> : null}
        <MotionPressable onPress={openWorkout} disabled={((isLoading || (agendaIndisponivel && !availableTodayWorkout) || dashboardIndisponivel) && !hasSession) || (todayCompleted && !hasSession)} className={`mt-6 h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-lime active:opacity-80 ${((isLoading || (agendaIndisponivel && !availableTodayWorkout) || dashboardIndisponivel) && !hasSession) || (todayCompleted && !hasSession) ? "opacity-60" : ""}`}>
          {isLoading && !hasSession ? <ActivityIndicator color="#17211B" /> : <><Play color="#17211B" size={17} fill="#17211B" /><Text className="text-[13px] font-extrabold text-ink">{hasSession ? "Continuar treino" : todayCompleted ? "Treino concluído" : agendaIndisponivel && !availableTodayWorkout || dashboardIndisponivel ? "Agenda indisponível" : availableTodayWorkout ? "Começar treino" : "Ver planejamento"}</Text><ArrowRight color="#17211B" size={17} /></>}
        </MotionPressable>
      </View>}

      <SectionTitle action={<MotionPressable onPress={() => router.push("/(tabs)/treinos")} className="flex-row items-center gap-1"><Text className="text-[11px] font-bold text-[#66715F]">Ver planejamento</Text><ChevronRight color="#66715F" size={15} /></MotionPressable>}>Sua semana</SectionTitle>
      {showInitialSkeleton ? <HomeSectionsSkeleton /> : agendaIndisponivel || dashboardIndisponivel ? <DataUnavailableNotice title="Agenda temporariamente indisponível" detail="A periodização não pôde ser consultada. Seus treinos já carregados continuam preservados; tente atualizar para recuperar os dias programados." onRetry={() => void refresh().catch(() => undefined)} retrying={isRefreshing} /> : data.schedule.length > 0 ? (
        <View className="rounded-[22px] border border-line bg-white px-3 py-3">
          {data.schedule.map((item, index) => {
            const date = new Date(`${item.date}T00:00:00`);
            const isToday = item.date === todayKey;
            const isDone = completedDates.has(item.date);
            const label = item.workouts.map((workout) => workout.name).join(" + ") || "Descanso";
            return (
              <EnteringView key={item.id} delay={index * 35}>
              <View className="flex-row items-center gap-3 py-2.5">
                <View className={`h-10 w-10 items-center justify-center rounded-xl ${isToday ? "bg-ink" : isDone ? "bg-lime" : "bg-[#F2F0EA]"}`}>
                  <Text className={`text-[8px] font-bold ${isToday ? "text-lime" : "text-[#858A82]"}`}>{new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(date).replace(".", "").toUpperCase()}</Text>
                  <Text className={`text-[13px] font-black ${isToday ? "text-white" : "text-ink"}`}>{date.getDate()}</Text>
                </View>
                <View className="flex-1"><Text className="text-[11px] font-bold text-ink">{label}</Text><Text className="mt-0.5 text-[9px] text-muted">{isToday ? "Hoje" : isDone ? "Sessão registrada" : item.workouts.length ? "Conforme sua periodização" : "Dia de recuperação"}</Text></View>
                {isDone ? <Check color="#647C4B" size={17} /> : isToday ? <Tag tone="lime">HOJE</Tag> : null}
              </View>
              </EnteringView>
            );
          })}
        </View>
      ) : (
        <View className="rounded-[22px] border border-dashed border-line bg-white p-5">
          <CalendarDays color="#8A9382" size={20} />
          <Text className="mt-2 text-[11px] font-extrabold text-ink">Sua agenda ainda não foi vinculada</Text>
          <Text className="mt-1 text-[10px] leading-4 text-muted">Quando seu personal publicar a periodização, os dias de treino aparecerão aqui.</Text>
        </View>
      )}

      {!showInitialSkeleton ? <><SectionTitle>Seu ritmo</SectionTitle>
      <View className="flex-row gap-3">
        <MetricCard label="Sessões na semana" value={execucoesIndisponiveis || dashboardIndisponivel ? "—" : String(sessionsThisWeek)} caption={execucoesIndisponiveis || dashboardIndisponivel ? "Histórico indisponível" : "Treinos sincronizados"} />
        <MetricCard label="Sequência atual" value={execucoesIndisponiveis || dashboardIndisponivel ? "—" : String(streak)} unit={execucoesIndisponiveis || dashboardIndisponivel ? undefined : "dias"} caption={execucoesIndisponiveis || dashboardIndisponivel ? "Histórico indisponível" : "Dias consecutivos"} />
      </View></> : null}

      <View className="mt-4 flex-row items-center gap-3 rounded-[22px] border border-line bg-white p-4">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#F0E9DF]"><Flame color="#A85F45" size={19} /></View>
        <View className="flex-1"><Text className="text-[12px] font-bold text-ink">Sua equipe de acompanhamento</Text><Text className="mt-1 text-[10px] leading-4 text-[#858A82]">{data.unavailableSections.includes("personais") ? "Não foi possível consultar os profissionais da equipe." : data.personals.length > 0 ? `Você pode conversar com: ${data.personals.map((item) => item.outroUsuarioNome).join(", ")}.` : "Os profissionais ativos da equipe aparecerão aqui."}</Text></View>
        <CalendarDays color="#9A9E95" size={17} />
      </View>
      <View className="mb-5 mt-6 flex-row items-center justify-center gap-1"><Text className="text-[9px] font-medium text-[#A1A39D]">Dados sincronizados com</Text><Text className="text-[9px] font-extrabold tracking-wide text-[#626B5E]">TREINO SYSTEM</Text>{isRefreshing ? <ActivityIndicator size="small" color="#6B8154" /> : null}</View>
    </AppScreen>
  );
}
