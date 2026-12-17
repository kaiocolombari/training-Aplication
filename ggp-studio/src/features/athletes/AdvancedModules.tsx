import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Dumbbell, Plus } from "lucide-react";
import { desktopApi } from "../../shared/api/desktopApi";
import type { Assessment, MuscleGroup, Periodization, SessionUser, Student, Workout } from "../../shared/domain/types";

type Row = Record<string, unknown>;
const rows = <T,>(value: unknown): T[] => Array.isArray(value) ? value as T[] : value && typeof value === "object" ? Object.values(value as Row).find(Array.isArray) as T[] ?? [] : [];
const idOf = (value: unknown) => typeof value === "string" ? value : "";
const numberOf = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : 0;
const dayNames = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

export function PeriodizationWorkbench({ student, session, plans, workouts, muscles, onRefresh }: {
  student: Student | null; session: SessionUser | null; plans: Periodization[]; workouts: Workout[]; muscles: MuscleGroup[]; onRefresh: () => void;
}) {
  const [planId, setPlanId] = useState("");
  const [weeks, setWeeks] = useState<Row[]>([]);
  const [selectedWeek, setSelectedWeek] = useState("");
  const [days, setDays] = useState<Row[]>([]);
  const [dayWorkouts, setDayWorkouts] = useState<Record<string, Row[]>>({});
  const [volumes, setVolumes] = useState<Row[]>([]);
  const [workoutChoice, setWorkoutChoice] = useState("");
  const [muscleChoice, setMuscleChoice] = useState("");
  const [directSets, setDirectSets] = useState(0);
  const [freeSets, setFreeSets] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const activePlan = plans.find((plan) => plan.id === planId) ?? plans[0];

  useEffect(() => { if (!planId && plans[0]) setPlanId(plans[0].id); }, [plans, planId]);
  const loadWeeks = async (id: string) => {
    const result = await desktopApi.get<Row[]>(`/api/periodizacoes/${id}/semanas`);
    const data = rows<Row>(result.data).sort((a, b) => numberOf(a.numero) - numberOf(b.numero));
    setWeeks(data);
    if (data.length) setSelectedWeek(idOf(data[0].id));
    else { setSelectedWeek(""); setDays([]); setVolumes([]); }
  };
  useEffect(() => { if (planId && session) void loadWeeks(planId).catch((error) => setMessage(String(error))); }, [planId, session]);
  useEffect(() => {
    if (!selectedWeek || !session) return;
    let alive = true;
    Promise.all([
      desktopApi.get<Row[]>(`/api/periodizacao-semanas/${selectedWeek}/dias`),
      desktopApi.get<Row[]>(`/api/periodizacao-semanas/${selectedWeek}/volumes`),
    ]).then(async ([dayResult, volumeResult]) => {
      if (!alive) return;
      const nextDays = rows<Row>(dayResult.data).sort((a, b) => numberOf(a.diaSemana) - numberOf(b.diaSemana));
      setDays(nextDays); setVolumes(rows<Row>(volumeResult.data));
      const linked = await Promise.all(nextDays.map(async (day) => {
        const result = await desktopApi.get<Row[]>(`/api/periodizacao-dias/${String(day.id)}/treinos`);
        return [String(day.id), rows<Row>(result.data)] as const;
      }));
      if (alive) setDayWorkouts(Object.fromEntries(linked));
    }).catch((error) => { if (alive) setMessage(String(error)); });
    return () => { alive = false; };
  }, [selectedWeek, session]);

  const createWeek = async () => {
    if (!activePlan) return;
    setBusy(true); setMessage("");
    try {
      await desktopApi.mutate("POST", `/api/periodizacoes/${activePlan.id}/semanas`, { numero: weeks.length + 1 });
      await loadWeeks(activePlan.id); setMessage("Semana adicionada ao ciclo."); onRefresh();
    } catch (error) { setMessage(String(error)); } finally { setBusy(false); }
  };
  const addDay = async (weekday: number) => {
    if (!selectedWeek || !activePlan) return;
    const base = new Date(activePlan.dataInicio ?? new Date().toISOString());
    const weekOffset = Math.max(0, numberOf(weeks.find((w) => w.id === selectedWeek)?.numero) - 1) * 7;
    const weekdayOffset = (weekday - base.getUTCDay() + 7) % 7;
    const date = new Date(base); date.setUTCDate(date.getUTCDate() + weekOffset + weekdayOffset);
    setBusy(true);
    try {
      await desktopApi.mutate("POST", `/api/periodizacao-semanas/${selectedWeek}/dias`, { data: date.toISOString(), diaSemana: weekday });
      const result = await desktopApi.get<Row[]>(`/api/periodizacao-semanas/${selectedWeek}/dias`);
      setDays(rows<Row>(result.data)); setMessage("Dia de treinamento criado.");
    } catch (error) { setMessage(String(error)); } finally { setBusy(false); }
  };
  const linkWorkout = async (dayId: string) => {
    if (!workoutChoice) return;
    setBusy(true);
    try {
      await desktopApi.mutate("POST", `/api/periodizacao-dias/${dayId}/treinos`, { treinoId: workoutChoice, ordem: (dayWorkouts[dayId]?.length ?? 0) });
      const result = await desktopApi.get<Row[]>(`/api/periodizacao-dias/${dayId}/treinos`);
      setDayWorkouts((current) => ({ ...current, [dayId]: rows<Row>(result.data) }));
      setMessage("Treino vinculado ao dia."); setWorkoutChoice("");
    } catch (error) { setMessage(String(error)); } finally { setBusy(false); }
  };
  const saveVolume = async () => {
    if (!selectedWeek || !muscleChoice) return;
    setBusy(true);
    try {
      await desktopApi.mutate("POST", `/api/periodizacao-semanas/${selectedWeek}/volumes`, { grupoMuscularId: muscleChoice, seriesDiretas: directSets, seriesLivres: freeSets });
      const result = await desktopApi.get<Row[]>(`/api/periodizacao-semanas/${selectedWeek}/volumes`);
      setVolumes(rows<Row>(result.data)); setMessage("Volume semanal registrado.");
    } catch (error) { setMessage(String(error)); } finally { setBusy(false); }
  };
  const volumeTotal = volumes.reduce((sum, item) => sum + numberOf(item.seriesDiretas) + numberOf(item.seriesLivres), 0);

  return <section className="panel periodization-workbench">
    <div className="panel-heading"><div><span className="eyebrow">MICROCYCLE DESIGN</span><h3>Periodização em semanas e sessões</h3><p>Editor hierárquico conectado aos recursos reais de periodização da API.</p></div><span className="read-only-chip"><CalendarDays size={12}/> {weeks.length} semanas</span></div>
    {!student || student.id.startsWith("demo-") || !session ? <div className="empty-state">Conecte a API e selecione um atleta real para editar o ciclo.</div> : <>
      <div className="periodization-selector"><label>Ciclo ativo<select value={activePlan?.id ?? ""} onChange={(event) => setPlanId(event.target.value)}>{plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.nome ?? "Periodização"}</option>)}</select></label><span>Atleta · {student.nomeCompleto}</span><button className="button button-secondary" onClick={createWeek} disabled={busy || !activePlan}><Plus size={14}/> Nova semana</button></div>
      {weeks.length > 0 && <div className="week-tabs">{weeks.map((week) => <button key={String(week.id)} className={selectedWeek === week.id ? "active" : ""} onClick={() => setSelectedWeek(String(week.id))}><small>SEMANA</small><strong>{String(week.numero).padStart(2,"0")}</strong></button>)}</div>}
      {selectedWeek && <div className="microcycle-grid">{dayNames.slice(1).concat(dayNames[0]).map((name, index) => {
        const weekday = (index + 1) % 7; const day = days.find((item) => numberOf(item.diaSemana) === weekday);
        const linked = day ? dayWorkouts[String(day.id)] ?? [] : [];
        return <article className={day ? "microcycle-day has-day" : "microcycle-day"} key={name}><div className="microcycle-day-head"><span>{name}</span><small>{day ? new Date(String(day.data)).toLocaleDateString("pt-BR",{day:"2-digit",month:"short"}) : "Sem sessão"}</small></div>
          {linked.map((entry) => { const workout = workouts.find((item) => item.id === entry.treinoId); return <div className="linked-workout" key={String(entry.id)}><Dumbbell size={13}/>{workout?.nome ?? "Treino vinculado"}</div>; })}
          {!day ? <button className="microcycle-add" onClick={() => void addDay(weekday)} disabled={busy}><Plus size={13}/> Criar dia</button> : <div className="microcycle-link"><select value={workoutChoice} onChange={(event) => setWorkoutChoice(event.target.value)}><option value="">Adicionar treino...</option>{workouts.filter((workout) => workout.alunoId === student.id).map((workout) => <option key={workout.id} value={workout.id}>{workout.nome}</option>)}</select><button onClick={() => void linkWorkout(String(day.id))} disabled={busy || !workoutChoice}>Vincular</button></div>}
        </article>;
      })}</div>}
      {weeks.length === 0 && <div className="empty-state">Este ciclo ainda não possui semanas. Crie a primeira para montar o microciclo.</div>}
      <div className="volume-planner"><div><span className="eyebrow">WEEKLY VOLUME TARGET</span><h4>Distribuição planejada por grupo muscular</h4><p>{volumeTotal} séries prescritas nesta semana · diretas + livres</p></div><div className="volume-add-row"><select value={muscleChoice} onChange={(event) => setMuscleChoice(event.target.value)}><option value="">Grupo muscular</option>{muscles.map((muscle) => <option key={muscle.id} value={muscle.id}>{muscle.nome}</option>)}</select><label>Diretas<input type="number" min="0" max="1000" value={directSets} onChange={(event) => setDirectSets(Number(event.target.value))}/></label><label>Livres<input type="number" min="0" max="1000" value={freeSets} onChange={(event) => setFreeSets(Number(event.target.value))}/></label><button className="button button-secondary" onClick={saveVolume} disabled={busy || !selectedWeek || !muscleChoice}>Salvar volume</button></div><div className="volume-breakdown">{volumes.map((volume) => <div key={String(volume.id)}><span>{muscles.find((m) => m.id === volume.grupoMuscularId)?.nome ?? "Grupo muscular"}</span><strong>{numberOf(volume.seriesDiretas)} diretas</strong><strong>{numberOf(volume.seriesLivres)} livres</strong><b>{numberOf(volume.seriesDiretas) + numberOf(volume.seriesLivres)}</b></div>)}</div></div>
      {message && <div className="notice-banner compact">{message}</div>}
    </>}
  </section>;
}

export function PerformanceWorkbench({ student, session, workouts, plans }: { student: Student | null; session: SessionUser | null; workouts: Workout[]; plans: Periodization[] }) {
  const [sessions, setSessions] = useState<Row[]>([]);
  const [plannedSlots, setPlannedSlots] = useState<{ treinoId: string; data: string }[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!student || student.id.startsWith("demo-") || !session) { setSessions([]); setPlannedSlots([]); return; }
    let alive = true; setLoading(true);
    const athleteWorkouts = workouts.filter((workout) => workout.alunoId === student.id);
    Promise.all(athleteWorkouts.map(async (workout) => {
      const result = await desktopApi.get<Row[]>(`/api/treinos/${workout.id}/execucoes`);
      return rows<Row>(result.data).map((item): Row => ({ ...item, treinoNome: workout.nome }));
    })).then(async (groups) => {
      if (!alive) return;
      setSessions(groups.flat().sort((a,b) => String(b.data).localeCompare(String(a.data))));
      try {
        const weekGroups = await Promise.all(plans.map(async (plan) => {
          const weekResult = await desktopApi.get<Row[]>(`/api/periodizacoes/${plan.id}/semanas`);
          return Promise.all(rows<Row>(weekResult.data).map(async (week) => {
            const dayResult = await desktopApi.get<Row[]>(`/api/periodizacao-semanas/${String(week.id)}/dias`);
            return Promise.all(rows<Row>(dayResult.data).map(async (day) => {
              const linked = await desktopApi.get<Row[]>(`/api/periodizacao-dias/${String(day.id)}/treinos`);
              return rows<Row>(linked.data).map((entry) => ({ treinoId: String(entry.treinoId), data: String(day.data).slice(0,10) }));
            }));
          }));
        }));
        if (alive) setPlannedSlots(weekGroups.flat(3));
      } catch { if (alive) setPlannedSlots([]); }
    }).catch(() => { if (alive) { setSessions([]); setPlannedSlots([]); } }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [student?.id, session?.usuarioId, workouts, plans]);
  const completed = sessions.filter((item) => Boolean(item.concluida ?? item.fim));
  const completedSets = completed.reduce((sum, item) => sum + rows<Row>(item.exercicios).reduce((total, exercise) => total + rows<Row>(exercise.series).filter((set) => Boolean(set.concluida)).length, 0), 0);
  const tonnage = completed.reduce((sum, item) => sum + rows<Row>(item.exercicios).reduce((total, exercise) => total + numberOf(exercise.tonelagem), 0), 0);
  const muscleVolume = useMemo(() => {
    const totals = new Map<string, number>();
    completed.forEach((item) => rows<Row>(item.exercicios).forEach((exercise) => {
      const group = idOf(exercise.musculo) || "Não classificado";
      const hard = typeof exercise.hardSets === "number" ? numberOf(exercise.hardSets) : rows<Row>(exercise.series).filter((set) => Boolean(set.concluida) && typeof set.rir === "number" && numberOf(set.rir) <= 3).length;
      totals.set(group, (totals.get(group) ?? 0) + hard);
    }));
    return [...totals.entries()].sort((a,b) => b[1]-a[1]);
  }, [sessions]);
  const completedSlotKeys = new Set(completed.map((item) => `${String(item.treinoId)}:${String(item.data).slice(0,10)}`));
  const matchedCompleted = plannedSlots.filter((slot) => completedSlotKeys.has(`${slot.treinoId}:${slot.data}`)).length;
  const adherence = plannedSlots.length ? Math.round(matchedCompleted / plannedSlots.length * 100) : null;
  return <><ExecutionRecorder student={student} session={session} workouts={workouts} onSaved={() => { if (student && session) { const athleteWorkouts = workouts.filter((workout) => workout.alunoId === student.id); Promise.all(athleteWorkouts.map(async (workout) => { const result = await desktopApi.get<Row[]>(`/api/treinos/${workout.id}/execucoes`); return rows<Row>(result.data).map((item): Row => ({ ...item, treinoNome: workout.nome })); })).then((groups) => setSessions(groups.flat())); } }} /><section className="panel performance-workbench"><div className="panel-heading"><div><span className="eyebrow">LOCAL PERFORMANCE ENGINE</span><h3>Volume e adesão observados</h3><p>Indicadores calculados a partir das execuções registradas no servidor, sem séries fictícias.</p></div><span className="read-only-chip">{loading ? "Calculando..." : `${sessions.length} sessões`}</span></div>
    {!student || student.id.startsWith("demo-") ? <div className="empty-state">Selecione um atleta conectado para calcular métricas reais.</div> : <><div className="performance-kpis"><div><small>Treinos concluídos</small><strong>{completed.length}</strong><span>de {sessions.length} execuções</span></div><div><small>Séries concluídas</small><strong>{completedSets}</strong><span>volume de trabalho</span></div><div><small>Tonelagem</small><strong>{tonnage.toLocaleString("pt-BR",{maximumFractionDigits:0})} kg</strong><span>carga × repetições</span></div><div><small>Adesão ao ciclo</small><strong>{adherence === null ? "N/D" : `${adherence}%`}</strong><span>{plannedSlots.length ? `${matchedCompleted} / ${plannedSlots.length} sessões planejadas` : "Sem agenda computável"}</span></div></div>
      <div className="performance-columns"><div><h4>Séries efetivas por grupo</h4>{muscleVolume.length ? muscleVolume.map(([name,value]) => <div className="volume-line" key={name}><span>{name}</span><div><i style={{width:`${Math.min(100,value/Math.max(1,muscleVolume[0][1])*100)}%`}}/></div><strong>{value}</strong></div>) : <div className="empty-state">Ainda não há séries concluídas classificáveis.</div>}</div><div><h4>Execuções recentes</h4>{sessions.slice(0,6).map((item) => <div className="context-row" key={String(item.id)}><span>{String(item.treinoNome)} · {String(item.data ?? "Data não informada")}</span><strong>{Boolean(item.concluida ?? item.fim) ? "Concluído" : "Em andamento"}</strong></div>)}</div></div><p className="muted-copy">Adesão só é exibida quando houver uma agenda semanal carregada; sem o denominador planejado, o indicador permanece N/D. Séries efetivas usam o cálculo do backend quando disponível (RIR ≤ 3).</p></>}
  </section></>;
}

function ExecutionRecorder({ student, session, workouts, onSaved }: { student: Student | null; session: SessionUser | null; workouts: Workout[]; onSaved: () => void }) {
  const [workoutId, setWorkoutId] = useState("");
  const [prescription, setPrescription] = useState<Row[]>([]);
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID());
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!workoutId || !session) { setPrescription([]); return; }
    let alive = true;
    desktopApi.get<Row[]>(`/api/treinos/${workoutId}/exercicios`).then((result) => { if (alive) { setPrescription(rows<Row>(result.data)); setCompleted({}); } }).catch((error) => { if (alive) setMessage(String(error)); });
    return () => { alive = false; };
  }, [workoutId, session?.usuarioId]);
  const save = async () => {
    if (!workoutId || !prescription.length || !session) return;
    if (!prescription.some((item) => completed[String(item.id)])) { setMessage("Marque ao menos um exercício como realizado antes de registrar."); return; }
    const allExercisesCompleted = prescription.every((item) => Boolean(completed[String(item.id)]));
    const now = new Date().toISOString();
    const payload = {
      sessionId, data: new Date().toISOString().slice(0,10), inicio: now, fim: allExercisesCompleted ? now : null,
      tipoTreino: "strength", exercicios: prescription.map((item,index) => ({
        treinoExercicioId: item.id, nome: item.exercicio, musculo: item.grupoMuscular, ordem: numberOf(item.ordem) || index,
        series: Array.from({length: Math.max(1,numberOf(item.series) || 1)},(_,setIndex) => ({
          numero:setIndex+1, carga:numberOf(item.carga), repeticoes:numberOf(item.repeticoes), rir:numberOf(item.rirMax) || 2,
          descanso:numberOf(item.intervalo), descansoPrescrito:numberOf(item.intervalo), concluida:Boolean(completed[String(item.id)]), usouPrescricao:true,
        })),
      })),
    };
    setSaving(true);setMessage("");
    try {
      await desktopApi.mutate("PUT",`/api/treinos/${workoutId}/execucoes/atual`,payload);
      setMessage(allExercisesCompleted ? `Execução concluída. SessionId: ${sessionId.slice(0,8)}…` : `Execução parcial salva. O mesmo SessionId será reutilizado ao continuar: ${sessionId.slice(0,8)}…`);if(allExercisesCompleted)setSessionId(crypto.randomUUID());setCompleted({});onSaved();
    } catch(error) {
      const detail=String(error);
      if(detail.includes("Falha de rede")||detail.includes("API indisponível")||detail.includes("demorou para responder")) {
        try { await desktopApi.queueOperation("execution",workoutId,"upsert-execution-session",payload,"unknown");setMessage(`Resultado incerto. A sessão ${sessionId.slice(0,8)}… foi guardada com a mesma chave SessionId. Confira a API antes de tentar novamente; o Studio não faz replay automático.`); }
        catch(queueError){setMessage(`${detail}. Falha ao guardar a sessão: ${String(queueError)}`);}
      } else setMessage(detail);
    } finally { setSaving(false); }
  };
  return <section className="panel execution-recorder"><div className="panel-heading"><div><span className="eyebrow">SESSION CAPTURE · IDEMPOTENT UPSERT</span><h3>Registrar execução real</h3><p>Usa PUT e SessionId estável do contrato existente para evitar duplicar a mesma sessão em uma repetição.</p></div><span className="read-only-chip">{prescription.length} exercícios</span></div>
    {!student || student.id.startsWith("demo-") || !session ? <div className="empty-state">Conecte a API e selecione um atleta real.</div> : <><label className="execution-workout-select">Treino<select value={workoutId} onChange={(event)=>setWorkoutId(event.target.value)}><option value="">Selecione um treino...</option>{workouts.filter((item)=>item.alunoId===student.id).map((item)=><option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>
      {prescription.map((item)=><label className="execution-check" key={String(item.id)}><input type="checkbox" checked={Boolean(completed[String(item.id)])} onChange={(event)=>setCompleted((current)=>({...current,[String(item.id)]:event.target.checked}))}/><span><strong>{String(item.exercicio ?? "Exercício")}</strong><small>{numberOf(item.series)} séries · {numberOf(item.repeticoes)} reps · {numberOf(item.carga)} kg · RIR {numberOf(item.rirMax) || 2}</small></span><b>{completed[String(item.id)] ? "Realizado" : "Pendente"}</b></label>)}
      <div className="execution-footer"><small>SessionId · {sessionId}</small><button className="button button-primary" onClick={save} disabled={saving||!prescription.length}>{saving?"Registrando...":"Salvar execução"}</button></div>
      {message&&<div className="notice-banner compact">{message}</div>}
    </>}
  </section>;
}

export function AthleteHistory({ student, session, assessments, workouts }: { student: Student | null; session: SessionUser | null; assessments: Assessment[]; workouts: Workout[] }) {
  const [events, setEvents] = useState<Row[]>([]);
  const [source, setSource] = useState("Aguardando consulta");
  useEffect(() => {
    if (!student || student.id.startsWith("demo-") || !session) { setEvents([]); setSource("Dados demonstrativos"); return; }
    let alive = true;
    const requests: Promise<Row[]>[] = [];
    if (session.tipo === "ADMIN") {
      requests.push(desktopApi.get<Row>(`/api/auditoria?busca=${encodeURIComponent(student.id)}&pagina=1&limite=50`).then((result) => rows<Row>(result.data.registros)).catch(() => []));
    }
    requests.push(...assessments.filter((item) => item.id).map((item) => desktopApi.get<Row[]>(`/api/avaliacoes/${item.id}/historico`).then((result) => rows<Row>(result.data)).catch(() => [])));
    requests.push(...workouts.filter((item) => item.alunoId === student.id).map((item) => desktopApi.get<Row[]>(`/api/treinos/${item.id}/execucoes`).then((result) => rows<Row>(result.data).map((entry) => ({ ...entry, acao: "EXECUÇÃO DE TREINO", resumo: item.nome, criadoEm: entry.fim ?? entry.data }))).catch(() => [])));
    Promise.all(requests).then((groups) => {
      if (!alive) return;
      const all = groups.flat().sort((a,b) => String(b.criadoEm ?? b.data).localeCompare(String(a.criadoEm ?? a.data)));
      setEvents(all); setSource(session.tipo === "ADMIN" ? "Auditoria + avaliações + execuções" : "Avaliações + execuções autorizadas");
    }).catch(() => { if (alive) setSource("Histórico parcial"); });
    return () => { alive = false; };
  }, [student?.id, session?.usuarioId, assessments, workouts]);
  return <section className="panel athlete-history-panel"><div className="panel-heading"><div><span className="eyebrow">AUDIT & TRAINING TRACE</span><h3>Linha do tempo do atleta</h3><p>{source}</p></div><span className="read-only-chip">{events.length} eventos</span></div>{events.length ? events.slice(0,30).map((event,index) => <div className="history-event" key={String(event.id ?? index)}><span className="history-dot"/><div><strong>{String(event.acao ?? event.tipo ?? "Registro")}</strong><p>{String(event.resumo ?? event.observacoes ?? event.treinoNome ?? "Alteração registrada")}</p><small>{String(event.usuarioEmail ?? event.usuarioTipo ?? "Evento do atleta")} · {String(event.criadoEm ?? event.data ?? "Data não informada")}</small></div><span className="history-status">{event.statusCode ? `HTTP ${event.statusCode}` : event.concluida ? "Concluído" : "Histórico"}</span></div>) : <div className="empty-state">{student?.id.startsWith("demo-") ? "O histórico completo aparece quando a API está conectada." : "Nenhum evento disponível para o atleta ou o perfil não possui acesso à auditoria global."}</div>}</section>;
}

