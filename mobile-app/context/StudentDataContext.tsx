import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState, type AppStateStatus } from "react-native";

import { useAuth } from "@/context/AuthContext";
import { useConnectivity } from "@/context/ConnectivityContext";
import { useWorkout } from "@/context/WorkoutContext";
import {
  studentService,
  type StudentDashboardData,
  type StudentNotification,
  type StudentFeedback,
  type MissingVideoReport,
} from "@/services/studentService";

const EMPTY_DATA: StudentDashboardData = {
  workouts: [],
  schedule: [],
  periodization: null,
  evaluations: [],
  executions: [],
  volumeCycles: [],
  notifications: [],
  personals: [],
  feedbacks: [],
  feedbackPersonals: [],
  unavailableSections: [],
};

const DASHBOARD_CACHE_PREFIX = "@treino-system/dashboard:v2";
const LEGACY_DASHBOARD_CACHE_PREFIX = "@treino-system/dashboard:v1";
const DAY_NOTES_PREFIX = "@treino-system/workout-day-notes:v1";

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function weekRange(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return { start: localDateKey(start), end: localDateKey(end) };
}

function dashboardCacheKey(studentId: string) {
  return `${DASHBOARD_CACHE_PREFIX}:${studentId}:${weekRange().start}`;
}

function legacyDashboardCacheKey(studentId: string) {
  return `${LEGACY_DASHBOARD_CACHE_PREFIX}:${studentId}:${localDateKey()}`;
}

type DashboardCache = {
  weekStart: string;
  catalogVersion: string | null;
  savedAt: string;
  data: StudentDashboardData;
};

function compactDashboardData(value: StudentDashboardData): StudentDashboardData {
  const range = weekRange();
  const schedule = value.schedule.filter(item => item.date >= range.start && item.date <= range.end);
  const workoutIds = new Set(schedule.flatMap(item => item.workouts.map(workout => workout.id)));
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 30);
  const cutoffKey = localDateKey(cutoff);
  return {
    ...value,
    workouts: value.workouts.filter(workout => workoutIds.has(workout.id)),
    schedule,
    evaluations: value.evaluations.slice(-12),
    executions: value.executions.filter(item => item.data.slice(0, 10) >= cutoffKey).slice(-100),
    volumeCycles: value.volumeCycles.slice(-6),
    notifications: value.notifications.slice(0, 30),
    feedbacks: value.feedbacks.slice(0, 30),
  };
}

type StudentDataContextValue = {
  data: StudentDashboardData;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  unreadNotifications: number;
  todayWorkout: StudentDashboardData["workouts"][number] | null;
  refresh: () => Promise<void>;
  refreshChat: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  registerVolumeMonth: (cycleId: string, mesCiclo: number, seriesInformadas: number, observacao: string) => Promise<void>;
  submitFeedback: (payload: { personalId: string | null; categoria: StudentFeedback["categoria"]; nota: number; comentario: string }) => Promise<void>;
  reportMissingVideo: (payload: MissingVideoReport) => Promise<void>;
  dayNotes: Record<string, string>;
  saveDayNote: (date: string, note: string) => Promise<void>;
};

const StudentDataContext = createContext<StudentDataContextValue | null>(null);

export function StudentDataProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: authLoading } = useAuth();
  const { isOnline } = useConnectivity();
  const { syncSessionVideos } = useWorkout();
  const [data, setData] = useState(EMPTY_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cacheReady, setCacheReady] = useState(false);
  const [cacheHasData, setCacheHasData] = useState(false);
  const [dayNotes, setDayNotes] = useState<Record<string, string>>({});
  const dayNotesRef = useRef<Record<string, string>>({});
  const dataRef = useRef(data);
  const studentIdRef = useRef<string | null>(null);
  const catalogVersionRef = useRef<string | null>(null);
  const wasOnlineRef = useRef(false);
  const refreshInFlightRef = useRef<{ studentId: string; promise: Promise<void> } | null>(null);

  const refresh = useCallback(async () => {
    if (!user?.alunoId || user.statusCadastro !== "APROVADO") {
      setData(EMPTY_DATA);
      setError(null);
      setIsLoading(false);
      return;
    }

    const currentStudentId = user.alunoId;
    const existing = refreshInFlightRef.current;
    if (existing?.studentId === currentStudentId) return existing.promise;

    const task = (async () => {
      setIsRefreshing(true);
      setError(null);
      try {
        const [result, catalogVersion] = await Promise.all([
          studentService.getDashboard(currentStudentId),
          studentService.getCatalogVersion().catch(() => null),
        ]);
        if (studentIdRef.current !== currentStudentId) return;
        const cachedData = dataRef.current;
        const resultToStore = result.unavailableSections.includes("periodizacao") && cachedData.schedule.length > 0
          ? (() => {
            const scheduleByDate = new Map(cachedData.schedule.map(day => [day.date, day]));
            result.schedule.forEach(day => scheduleByDate.set(day.date, day));
            const workoutsById = new Map(cachedData.workouts.map(workout => [workout.id, workout]));
            result.workouts.forEach(workout => workoutsById.set(workout.id, workout));
            return {
              ...result,
              schedule: [...scheduleByDate.values()].sort((a, b) => a.date.localeCompare(b.date)),
              workouts: [...workoutsById.values()],
              periodization: result.periodization ?? cachedData.periodization,
            };
          })()
          : result;
        dataRef.current = resultToStore;
        syncSessionVideos(resultToStore.workouts);
        setData(resultToStore);
        setCacheHasData(true);
        catalogVersionRef.current = catalogVersion;
        await AsyncStorage.setItem(dashboardCacheKey(currentStudentId), JSON.stringify({
          weekStart: weekRange().start,
          catalogVersion,
          savedAt: new Date().toISOString(),
          data: compactDashboardData(resultToStore),
        } satisfies DashboardCache)).catch(() => undefined);
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : "Não foi possível carregar seus dados.";
        if (studentIdRef.current === currentStudentId) setError(message);
        throw cause;
      } finally {
        if (studentIdRef.current === currentStudentId) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    })();
    refreshInFlightRef.current = { studentId: currentStudentId, promise: task };
    try {
      await task;
    } finally {
      if (refreshInFlightRef.current?.promise === task) refreshInFlightRef.current = null;
    }
  }, [user?.alunoId, user?.statusCadastro, syncSessionVideos]);

  const refreshChat = useCallback(async () => {
    if (!user?.alunoId || user.statusCadastro !== "APROVADO") return;
    const [personals, notifications] = await Promise.all([
      studentService.listPersonalConversations(),
      studentService.listChatNotifications(),
    ]);
    setData(current => ({ ...current, personals, notifications: [...notifications].sort((a, b) => b.criadaEm.localeCompare(a.criadaEm)) }));
  }, [user?.alunoId, user?.statusCadastro]);

  useEffect(() => {
    if (authLoading) return;
    if (!user || !user.alunoId || user.statusCadastro !== "APROVADO") {
      studentIdRef.current = null;
      dataRef.current = EMPTY_DATA;
      setData(EMPTY_DATA);
      setError(null);
      setIsLoading(false);
      setCacheReady(false);
      setCacheHasData(false);
      dayNotesRef.current = {};
      setDayNotes({});
      return;
    }
    const studentId = user.alunoId;
    let mounted = true;
    studentIdRef.current = studentId;
    setCacheReady(false);
    setCacheHasData(false);
    dataRef.current = EMPTY_DATA;
    dayNotesRef.current = {};
    setDayNotes({});
    setData(EMPTY_DATA);
    setError(null);
    setIsLoading(true);

    async function hydrate() {
      const key = dashboardCacheKey(studentId);
      try {
        const [saved, legacySaved, savedNotes] = await Promise.all([
          AsyncStorage.getItem(key),
          AsyncStorage.getItem(legacyDashboardCacheKey(studentId)),
          AsyncStorage.getItem(`${DAY_NOTES_PREFIX}:${studentId}`),
        ]);
        if (!mounted || studentIdRef.current !== studentId) return;
        const legacyCache = !saved && legacySaved ? JSON.parse(legacySaved) as { date?: string; catalogVersion?: string | null; savedAt?: string; data?: StudentDashboardData } : null;
        const cache = saved
          ? JSON.parse(saved) as DashboardCache
          : legacyCache?.date === localDateKey() && legacyCache.data
            ? { weekStart: weekRange().start, catalogVersion: legacyCache.catalogVersion ?? null, savedAt: legacyCache.savedAt ?? new Date().toISOString(), data: compactDashboardData(legacyCache.data) }
            : null;
        if (cache?.weekStart === weekRange().start && cache.data) {
          dataRef.current = cache.data;
          setData(cache.data);
          setCacheHasData(true);
          catalogVersionRef.current = cache.catalogVersion ?? null;
          setIsLoading(false);
          if (!saved) await AsyncStorage.setItem(key, JSON.stringify(cache)).catch(() => undefined);
        } else {
          dataRef.current = EMPTY_DATA;
          setData(EMPTY_DATA);
        }
        if (savedNotes) {
          try {
            dayNotesRef.current = JSON.parse(savedNotes) as Record<string, string>;
            setDayNotes(dayNotesRef.current);
          } catch {
            dayNotesRef.current = {};
            setDayNotes({});
          }
        } else {
          dayNotesRef.current = {};
          setDayNotes({});
        }
        setCacheReady(true);
        await refresh().catch(() => undefined);
      } catch (cause) {
        if (!mounted) return;
        setCacheReady(true);
        await refresh().catch(() => undefined);
      }
    }

    void hydrate();
    return () => { mounted = false; };
  }, [authLoading, user?.alunoId, user?.statusCadastro, refresh]);

  useEffect(() => {
    if (!cacheReady || !cacheHasData || !user?.alunoId || user.statusCadastro !== "APROVADO" || studentIdRef.current !== user.alunoId) return;
    const cache: DashboardCache = {
      weekStart: weekRange().start,
      catalogVersion: catalogVersionRef.current,
      savedAt: new Date().toISOString(),
      data: compactDashboardData(data),
    };
    AsyncStorage.setItem(dashboardCacheKey(user.alunoId), JSON.stringify(cache)).catch(() => undefined);
  }, [cacheReady, cacheHasData, data, user?.alunoId, user?.statusCadastro]);

  useEffect(() => {
    if (isOnline && !wasOnlineRef.current && cacheReady && user?.alunoId && user.statusCadastro === "APROVADO") {
      void refresh().catch(() => undefined);
    }
    wasOnlineRef.current = isOnline;
  }, [isOnline, cacheReady, user?.alunoId, user?.statusCadastro, refresh]);

  useEffect(() => {
    if (!user?.alunoId || user.statusCadastro !== "APROVADO" || !isOnline) return;
    let checking = false;
    const checkCatalog = async () => {
      if (checking || AppState.currentState !== "active") return;
      checking = true;
      try {
        const version = await studentService.getCatalogVersion();
        if (version !== catalogVersionRef.current) {
          await refresh();
        }
      } catch {
        // A indisponibilidade do endpoint de versão não afeta o cache nem a sessão ativa.
      } finally {
        checking = false;
      }
    };
    const interval = setInterval(() => { void checkCatalog(); }, 90_000);
    const subscription = AppState.addEventListener("change", (state: AppStateStatus) => {
      if (state === "active") void checkCatalog();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [user?.alunoId, user?.statusCadastro, refresh, isOnline]);

  const markNotificationRead = useCallback(async (id: string) => {
    await studentService.markNotificationRead(id);
    const readAt = new Date().toISOString();
    setData((current) => ({
      ...current,
      notifications: current.notifications.map((item) =>
        item.id === id ? { ...item, lidaEm: readAt } : item,
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    await studentService.markAllNotificationsRead();
    const readAt = new Date().toISOString();
    setData((current) => ({
      ...current,
      notifications: current.notifications.map((item: StudentNotification) => ({ ...item, lidaEm: item.lidaEm ?? readAt })),
    }));
  }, []);

  const registerVolumeMonth = useCallback(async (cycleId: string, mesCiclo: number, seriesInformadas: number, observacao: string) => {
    await studentService.registerVolumeMonth(cycleId, mesCiclo, seriesInformadas, observacao);
    await refresh();
  }, [refresh]);

  const submitFeedback = useCallback(async (payload: { personalId: string | null; categoria: StudentFeedback["categoria"]; nota: number; comentario: string }) => {
    const created = await studentService.createFeedback(payload);
    setData((current) => ({
      ...current,
      feedbacks: [created, ...current.feedbacks.filter((item) => item.id !== created.id)],
    }));
  }, []);

  const reportMissingVideo = useCallback(async (payload: MissingVideoReport) => {
    const created = await studentService.reportMissingVideo(payload);
    setData(current => ({
      ...current,
      feedbacks: [created, ...current.feedbacks.filter(item => item.id !== created.id)],
    }));
  }, []);

  const saveDayNote = useCallback(async (date: string, note: string) => {
    const next = { ...dayNotesRef.current };
    if (note.trim()) next[date] = note;
    else delete next[date];
    dayNotesRef.current = next;
    setDayNotes(next);
    if (user?.alunoId) {
      await AsyncStorage.setItem(DAY_NOTES_PREFIX + ":" + user.alunoId, JSON.stringify(next));
    }
  }, [user?.alunoId]);

  const visibleData = useMemo(() => isOnline ? data : compactDashboardData(data), [data, isOnline]);

  const todayWorkout = useMemo(() => {
    const today = new Date();
    const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    return visibleData.schedule.find((day) => day.date === key)?.workouts[0] ?? null;
  }, [visibleData.schedule]);

  const value = useMemo<StudentDataContextValue>(() => ({
    data: visibleData,
    isLoading,
    isRefreshing,
    error,
    unreadNotifications: visibleData.notifications.filter((item) => !item.lidaEm).length,
    todayWorkout,
    refresh,
    refreshChat,
    markNotificationRead,
    markAllNotificationsRead,
    registerVolumeMonth,
    submitFeedback,
    reportMissingVideo,
    dayNotes,
    saveDayNote,
  }), [visibleData, isLoading, isRefreshing, error, todayWorkout, refresh, refreshChat, markNotificationRead, markAllNotificationsRead, registerVolumeMonth, submitFeedback, reportMissingVideo, dayNotes, saveDayNote]);

  return <StudentDataContext.Provider value={value}>{children}</StudentDataContext.Provider>;
}

export function useStudentData() {
  const context = useContext(StudentDataContext);
  if (!context) throw new Error("useStudentData precisa ser usado dentro de StudentDataProvider.");
  return context;
}
