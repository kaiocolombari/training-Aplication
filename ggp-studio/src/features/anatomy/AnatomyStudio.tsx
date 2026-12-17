import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Activity, Layers3, UserRound } from "lucide-react";
import { desktopApi } from "../../shared/api/desktopApi";
import type { Student, Workout } from "../../shared/domain/types";
import type { AnatomyType } from "./MuscleViewer3D";
import { MUSCLE_LABELS, muscleContributionsForExercise, muscleGroupFromText } from "./muscleMeshGroups";

type Props = {
  students: Student[];
  selectedStudent: Student | null;
  onSelectStudent: (student: Student) => void;
  workouts: Workout[];
};
type Mode = "selection" | "exercise-volume" | "set-volume" | "coverage";
type WorkoutExerciseApi = { id: string; exercicio: string; grupoMuscular?: string | null; series?: number | null; repeticoes?: number | null };
type WorkoutMuscleLinks = { automaticos?: string[]; manuais?: string[] };
type PrescribedExercise = { id: string; workoutId: string; workoutName: string; name: string; muscleId: string | null; sets: number; repetitions: number | null };
const muscleIds = Object.keys(MUSCLE_LABELS);
const MuscleViewer3D = lazy(() => import("./MuscleViewer3D"));

export default function AnatomyStudio({ students, selectedStudent, onSelectStudent, workouts }: Props) {
  const [selected, setSelected] = useState<string | null>("peitoral");
  const [mode, setMode] = useState<Mode>("selection");
  const [anatomyType, setAnatomyType] = useState<AnatomyType>("muscles");
  const [showSynergists, setShowSynergists] = useState(false);
  const [prescription, setPrescription] = useState<PrescribedExercise[]>([]);
  const [coveredMuscles, setCoveredMuscles] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const athleteWorkouts = useMemo(() => selectedStudent ? workouts.filter(workout => workout.alunoId === selectedStudent.id) : [], [workouts, selectedStudent?.id]);

  useEffect(() => {
    if (!selectedStudent || selectedStudent.id.startsWith("demo-") || athleteWorkouts.length === 0) {
      setPrescription([]);
      setCoveredMuscles([]);
      setLoading(false);
      setMessage(selectedStudent?.id.startsWith("demo-") ? "Dados demonstrativos não possuem prescrição individual para análise." : "");
      return;
    }
    let active = true;
    setLoading(true);
    setMessage("");
    Promise.all(athleteWorkouts.map(async workout => {
      const [exerciseResponse, groupsResponse] = await Promise.all([
        desktopApi.get<WorkoutExerciseApi[]>(`/api/treinos/${workout.id}/exercicios`).catch(() => null),
        desktopApi.get<WorkoutMuscleLinks>(`/api/treinos/${workout.id}/grupos-musculares`).catch(() => null),
      ]);
      const rows = Array.isArray(exerciseResponse?.data) ? exerciseResponse.data : [];
      const links = groupsResponse?.data;
      const automatic = [...new Set((links?.automaticos ?? []).map(muscleGroupFromText).filter((id): id is string => Boolean(id)))];
      const manual = [...new Set((links?.manuais ?? []).filter(id => id in MUSCLE_LABELS))];
      const fallbackGroup = automatic.length === 1 ? automatic[0] : manual.length === 1 ? manual[0] : null;
      const items = rows.map((row, index): PrescribedExercise => ({
        id: row.id || `${workout.id}-${index}`,
        workoutId: workout.id,
        workoutName: workout.nome,
        name: row.exercicio ?? "Exercício sem nome",
        muscleId: muscleGroupFromText(row.grupoMuscular ?? "") ?? muscleGroupFromText(row.exercicio ?? "") ?? fallbackGroup,
        sets: Number.isFinite(Number(row.series)) ? Math.max(0, Number(row.series)) : 0,
        repetitions: Number.isFinite(Number(row.repeticoes)) ? Number(row.repeticoes) : null,
      }));
      return { items, groups: [...automatic, ...manual] };
    })).then(results => {
      if (!active) return;
      setPrescription(results.flatMap(result => result.items));
      setCoveredMuscles([...new Set(results.flatMap(result => [...result.groups, ...result.items.map(item => item.muscleId).filter((id): id is string => Boolean(id))]))]);
      if (results.every(result => result.items.length === 0)) setMessage("Os treinos existem, mas não retornaram exercícios prescritos para o aluno.");
    }).catch(() => {
      if (active) setMessage("Não foi possível consultar as prescrições deste aluno na API.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selectedStudent?.id, athleteWorkouts]);

  const exercisesWithContributions = useMemo(() => prescription.map(item => ({ ...item, contributions: muscleContributionsForExercise(item.name, item.muscleId) })), [prescription]);
  const includeContribution = (factor: number) => showSynergists || factor >= 1;
  const volume = useMemo(() => {
    const exercises: Record<string, number> = {};
    const sets: Record<string, number> = {};
    exercisesWithContributions.forEach(item => {
      item.contributions.filter(contribution => showSynergists || contribution.factor >= 1).forEach(contribution => {
        exercises[contribution.id] = (exercises[contribution.id] ?? 0) + contribution.factor;
        sets[contribution.id] = (sets[contribution.id] ?? 0) + item.sets * contribution.factor;
      });
    });
    return { exercises, sets };
  }, [exercisesWithContributions, showSynergists]);
  const tendonExercises = exercisesWithContributions.flatMap(item => {
    const contribution = item.contributions.find(itemContribution => itemContribution.id === "panturrilha" && includeContribution(itemContribution.factor));
    return contribution ? [{ ...item, stimulus: contribution.factor }] : [];
  });
  const tendonSets = tendonExercises.reduce((sum, item) => sum + item.sets * item.stimulus, 0);
  const tendonWorkoutCount = new Set(tendonExercises.map(item => item.workoutId)).size;
  const filteredExercises = anatomyType === "tendons" ? tendonExercises : selected ? exercisesWithContributions.flatMap(item => {
    const contribution = item.contributions.find(itemContribution => itemContribution.id === selected && includeContribution(itemContribution.factor));
    return contribution ? [{ ...item, stimulus: contribution.factor }] : [];
  }) : exercisesWithContributions.filter(item => item.contributions.some(contribution => includeContribution(contribution.factor))).map(item => ({ ...item, stimulus: item.contributions.find(contribution => contribution.factor >= 1)?.factor ?? 1 }));
  const currentExerciseCount = anatomyType === "tendons" ? tendonExercises.reduce((sum, item) => sum + item.stimulus, 0) : selected ? volume.exercises[selected] ?? 0 : filteredExercises.length;
  const currentSetCount = anatomyType === "tendons" ? tendonSets : selected ? volume.sets[selected] ?? 0 : filteredExercises.reduce((sum, item) => sum + item.sets, 0);
  const coveredMusclesVisible = [...new Set([...coveredMuscles, ...exercisesWithContributions.flatMap(item => item.contributions.filter(contribution => includeContribution(contribution.factor)).map(contribution => contribution.id))])];
  const volumeByMuscle = mode === "set-volume" ? volume.sets : volume.exercises;
  const modeOptions: { id: Mode; label: string }[] = [
    { id: "selection", label: "Interativo" },
    { id: "exercise-volume", label: "Nº exercícios" },
    { id: "set-volume", label: "Séries prescritas" },
    { id: "coverage", label: "Cobertura" },
  ];

  return <section className="anatomy-studio panel">
    <div className="panel-heading"><div><span className="eyebrow">BODY MAP WORKSPACE</span><h3>Atlas anatômico 3D</h3><p>Estruturas musculares e tendíneas com consulta da prescrição e exposição estimada por região.</p></div><span className="read-only-chip"><Layers3 size={13} /> Écorché · masculino</span></div>
    <div className="anatomy-student-bar"><UserRound size={16} /><label>Atleta em análise<select value={selectedStudent?.id ?? ""} onChange={event => { const student = students.find(item => item.id === event.target.value); if (student) { onSelectStudent(student); setSelected(null); } }}><option value="">Selecione um aluno</option>{students.map(student => <option key={student.id} value={student.id}>{student.nomeCompleto}</option>)}</select></label><span>{selectedStudent ? `Workspace: ${selectedStudent.nomeCompleto}` : "Nenhum atleta selecionado"}</span></div>
    <div className="anatomy-workspace">
      <div className="anatomy-viewport">
        <div className="anatomy-mode-switch" aria-label="Camada anatômica">
          <button className={anatomyType === "muscles" ? "active" : ""} onClick={() => { setAnatomyType("muscles"); setSelected(null); }}>Músculos</button>
          <button className={anatomyType === "tendons" ? "active" : ""} onClick={() => { setAnatomyType("tendons"); setSelected(null); setShowSynergists(false); }}>Tendões / aponeuroses</button>
        </div>
        {anatomyType === "muscles" && <div className="anatomy-mode-switch" aria-label="Filtros do mapa muscular">{modeOptions.map(option => <button key={option.id} className={mode === option.id ? "active" : ""} onClick={() => setMode(option.id)}>{option.label}</button>)}</div>}
        <Suspense fallback={<div className="muscle-viewer-3d grid place-items-center text-xs text-white/70">Carregando anatomia Écorché…</div>}>
          <MuscleViewer3D selectedMuscleId={anatomyType === "muscles" ? selected : null} onMuscleSelected={setSelected} coveredMuscleIds={coveredMusclesVisible} volumeByMuscle={anatomyType === "muscles" ? volumeByMuscle : {}} mode={mode} anatomyType={anatomyType} showSynergists={showSynergists} onToggleSynergists={() => setShowSynergists(value => !value)} />
        </Suspense>
        {anatomyType === "muscles" ? <>
          <div className="anatomy-legend">{mode === "exercise-volume" || mode === "set-volume" ? <><span>Menor volume</span><i className="heat-scale" /><span>Maior volume</span></> : <><span><i className="legend-dot covered" /> Com estímulo</span><span><i className="legend-dot selected" /> Selecionado</span></>}</div>
          <div className="anatomy-muscle-list">{muscleIds.map(id => <button key={id} className={selected === id ? "active" : ""} onClick={() => setSelected(current => current === id ? null : id)}><span>{MUSCLE_LABELS[id]}</span><small>{mode === "exercise-volume" ? `${(volume.exercises[id] ?? 0).toFixed(1)} estímulo` : mode === "set-volume" ? `${(volume.sets[id] ?? 0).toFixed(1)} séries eq.` : coveredMusclesVisible.includes(id) ? "Com estímulo" : "Sem registro"}</small></button>)}</div>
        </> : <div className="anatomy-tendon-note"><strong>Tendão calcâneo (Aquiles)</strong><span>{tendonWorkoutCount} treinos · {tendonExercises.length} exercícios associados · {tendonSets} séries prescritas</span><small>O Écorché individualiza o tendão calcâneo direito e esquerdo. As demais regiões tendíneas/aponeuróticas aparecem como áreas claras nas malhas musculares; sua visualização é aproximada.</small></div>}
      </div>
      <aside className="anatomy-controls">
        <div className="anatomy-selected"><Activity size={17} /><div><small>{anatomyType === "tendons" ? "ESTRUTURA TENDÍNEA" : selected ? "REGIÃO SELECIONADA" : "VISÃO GERAL"}</small><strong>{anatomyType === "tendons" ? "Tendão calcâneo (Aquiles)" : selected ? MUSCLE_LABELS[selected] : "Todos os grupos"}</strong></div></div>
        <div className="anatomy-volume-summary"><div><small>{showSynergists && anatomyType === "muscles" ? "Estímulo eq." : "Exercícios"}</small><strong>{currentExerciseCount.toFixed(1)}</strong></div><div><small>{showSynergists && anatomyType === "muscles" ? "Séries eq." : "Séries prescritas"}</small><strong>{currentSetCount.toFixed(1)}</strong></div></div>
        <button className="anatomy-clear-filter" onClick={() => setSelected(null)} disabled={!selected || anatomyType === "tendons"}>Ver todos / Limpar filtro</button>
        <div className="anatomy-prescription-heading"><span className="eyebrow">PRESCRIÇÃO ATUAL</span><strong>{anatomyType === "tendons" ? "Exercícios associados à panturrilha" : selected ? `Exercícios · ${MUSCLE_LABELS[selected]}` : "Todos os exercícios"}</strong></div>
        {loading ? <div className="empty-state">Consultando treinos e exercícios da API...</div> : message ? <div className="empty-state">{message}</div> : filteredExercises.length ? <div className="anatomy-prescription-list">{filteredExercises.map(item => <article key={item.id}><div><strong>{item.name}</strong><small>{item.workoutName}{item.stimulus < 1 ? ` · Estímulo secundário ${Math.round(item.stimulus * 100)}%` : " · Estímulo focal"}</small></div><span>{item.sets} × {item.repetitions ?? "—"}</span></article>)}</div> : <div className="empty-state">{selected ? "Nenhum exercício classificado para este grupo muscular." : "Nenhum exercício prescrito foi encontrado para este aluno."}</div>}
      </aside>
    </div>
    <p className="muted-copy">O mapa muscular usa as malhas nomeadas do Écorché. Na camada tendínea, a exposição do tendão calcâneo é estimada pela prescrição associada à panturrilha (gastrocnêmio e sóleo); séries não medem tensão mecânica, carga real ou risco de lesão. As regiões aponeuróticas são aproximadas a partir das cores do modelo.</p>
  </section>;
}
