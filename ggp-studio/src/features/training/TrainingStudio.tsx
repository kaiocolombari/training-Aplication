import { useState } from "react";
import { CalendarDays, Dumbbell, Filter, Search } from "lucide-react";
import { desktopApi } from "../../shared/api/desktopApi";
import { formatDate } from "../../shared/utils/formatDate";
import type { Exercise, MuscleGroup, SessionUser, Student, Workout } from "../../shared/domain/types";

export function Training({ exercises, muscles, students, selectedStudent, setSelectedStudent, session, onCreated }: {
  exercises: Exercise[]; muscles: MuscleGroup[]; students: Student[]; selectedStudent: Student | null; setSelectedStudent: (student: Student) => void;
  session: SessionUser | null; onCreated: () => void;
}) {
  const [query, setQuery] = useState("");
  const [selectedMuscle, setSelectedMuscle] = useState("Todos");
  const [sets, setSets] = useState(3);
  const [repetitions, setRepetitions] = useState(10);
  const [restSeconds, setRestSeconds] = useState(90);
  const [selectedExercises, setSelectedExercises] = useState<Exercise[]>([]);
  const [planName, setPlanName] = useState("Novo treino");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const filtered = exercises.filter((exercise) => exercise.nome?.toLowerCase().includes(query.toLowerCase()) && (selectedMuscle === "Todos" || (exercise.grupoMuscular ?? "").toLowerCase().includes(selectedMuscle.toLowerCase())));
  const createWorkout = async () => {
    if (!session || !selectedStudent || selectedStudent.id.startsWith("demo-")) { setSaveMessage("Conecte a API e selecione um atleta real para persistir o treino."); return; }
    if (planName.trim().length < 2) { setSaveMessage("Informe um nome para o treino."); return; }
    const queueDraft = async (state: "pending" | "unknown") => {
      await desktopApi.queueOperation("training", selectedStudent.id, "create-workout-with-exercises", {
        nome: planName.trim(),
        existingWorkoutId: createdWorkoutId,
        exercicios: selectedExercises.map((exercise, index) => ({
          exercicio: exercise.nome,
          exercicioCatalogoId: /^[0-9a-f-]{36}$/i.test(exercise.id) ? exercise.id : null,
          ordem: index, series: sets, repeticoes: repetitions, intervalo: restSeconds,
        })),
      }, state);
      setSaveMessage(state === "pending"
        ? "Rascunho offline salvo localmente. Ele ainda não foi enviado ao servidor."
        : "Resultado da escrita incerto: rascunho protegido na fila. Confira a API antes de tentar novamente para evitar duplicidade.");
      onCreated();
    };
    setSaving(true); setSaveMessage("");
    let createdWorkoutId: string | null = null;
    try {
      if (!navigator.onLine) {
        await queueDraft("pending");
        return;
      }
      const created = await desktopApi.mutate<{ id: string }>("POST", `/api/treinos/${selectedStudent.id}`, { nome: planName.trim() });
      if (!created?.id) throw new Error("A API criou uma resposta sem identificador de treino; confira a lista antes de repetir a operação.");
      createdWorkoutId = created.id;
      for (const [index, exercise] of selectedExercises.entries()) {
        await desktopApi.mutate("POST", `/api/treinos/${created.id}/exercicios`, {
          exercicio: exercise.nome,
          exercicioCatalogoId: /^[0-9a-f-]{36}$/i.test(exercise.id) ? exercise.id : null,
          ordem: index,
          series: sets,
          repeticoes: repetitions,
          intervalo: restSeconds,
        });
      }
      setSaveMessage(`Treino criado na API com ${selectedExercises.length} exercício(s).`);
      setSelectedExercises([]);
      onCreated();
    } catch (reason) {
      const message = String(reason);
      if (message.includes("Falha de rede") || message.includes("API indisponível") || message.includes("demorou para responder")) {
        try { await queueDraft("unknown"); }
        catch (queueError) { setSaveMessage(`${message}. Também não foi possível proteger o rascunho: ${String(queueError)}`); }
      } else setSaveMessage(createdWorkoutId
        ? `O treino ${createdWorkoutId} já foi criado, mas a composição falhou: ${message}. Confira os exercícios do treino antes de repetir.`
        : message);
    }
    finally { setSaving(false); }
  };
  return <div className="studio-layout"><section className="panel studio-main"><div className="studio-toolbar"><div><span className="eyebrow">PROGRAM DESIGN</span><h3>Editor de treinamento</h3></div><span className="read-only-chip">API GGP · Prescrição</span></div><div className="editor-context"><label>Atleta<select value={selectedStudent?.id ?? ""} onChange={(event) => { const found = students.find((student) => student.id === event.target.value); if (found) setSelectedStudent(found); }}>{students.map((student) => <option key={student.id} value={student.id}>{student.nomeCompleto}</option>)}</select></label><div className="cycle-label"><CalendarDays size={15} /><span>Catálogo de exercícios</span><strong>{exercises.length} itens</strong></div></div><label className="editor-field">Nome do novo treino<input value={planName} onChange={(event) => setPlanName(event.target.value)} placeholder="Ex.: Treino A — Superiores" /></label><div className="editor-prescription-fields"><label>Séries<input type="number" min="1" max="100" value={sets} onChange={(event) => setSets(Number(event.target.value))} /></label><label>Repetições<input type="number" min="1" max="1000" value={repetitions} onChange={(event) => setRepetitions(Number(event.target.value))} /></label><label>Descanso (s)<input type="number" min="0" max="3600" value={restSeconds} onChange={(event) => setRestSeconds(Number(event.target.value))} /></label></div><div className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar exercício no catálogo..." /><Filter size={15} /></div><div className="muscle-filter">{["Todos", ...muscles.slice(0, 6).map((muscle) => muscle.nome)].map((name) => <button key={name} className={selectedMuscle === name ? "active" : ""} onClick={() => setSelectedMuscle(name)}>{name}</button>)}</div><div className="exercise-table"><div className="exercise-table-head"><span>EXERCÍCIO</span><span>GRUPO</span><span>SÉRIES</span><span>REPETIÇÕES</span><span>DESCANSO</span></div>{filtered.slice(0, 12).map((exercise, index) => { const selected = selectedExercises.some((item) => item.id === exercise.id); return <button type="button" className={`exercise-table-row selectable ${selected ? "selected" : ""}`} key={exercise.id} onClick={() => setSelectedExercises((current) => selected ? current.filter((item) => item.id !== exercise.id) : [...current, exercise])}><div className="exercise-title"><span className="exercise-number">{String(index + 1).padStart(2, "0")}</span><span><strong>{exercise.nome}</strong><small>{exercise.equipamento ?? "Equipamento não informado"}</small></span></div><span className="table-muted">{exercise.grupoMuscular ?? "—"}</span><strong className="table-value">{sets}</strong><strong className="table-value">{repetitions}</strong><strong className="table-value">{restSeconds}s</strong></button>; })}</div><div className="editor-save-row"><span>{selectedExercises.length} exercício(s) selecionado(s)</span><button className="button button-primary" onClick={createWorkout} disabled={saving || !session || !selectedStudent || selectedStudent.id.startsWith("demo-")}>{saving ? "Salvando..." : "Criar treino e exercícios"}</button></div>{saveMessage && <div className="notice-banner compact">{saveMessage}</div>}<p className="muted-copy">O treino e os exercícios são enviados em chamadas separadas à API. Se uma etapa falhar, confira o treino criado antes de repetir para evitar duplicações.</p></section></div>;
}

export function PeriodizationCreator({ selectedStudent, session, onCreated }: {
  selectedStudent: Student | null; session: SessionUser | null; onCreated: () => void;
}) {
  const [name, setName] = useState("Nova periodização");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const create = async () => {
    if (!session || !selectedStudent || selectedStudent.id.startsWith("demo-")) { setMessage("Conecte a API e selecione um atleta real."); return; }
    setSaving(true); setMessage("");
    try {
      const payload = { nome: name.trim(), dataInicio: `${startDate}T00:00:00.000Z` };
      if (!navigator.onLine) {
        await desktopApi.queueOperation("periodization", selectedStudent.id, "create-periodization", payload, "pending");
        setMessage("Rascunho de periodização salvo localmente; ainda não foi enviado."); onCreated(); return;
      }
      await desktopApi.mutate("POST", `/api/alunos/${selectedStudent.id}/periodizacoes`, payload);
      setMessage("Periodização criada na API."); onCreated();
    } catch (reason) {
      const error = String(reason);
      if (error.includes("Falha de rede") || error.includes("API indisponível") || error.includes("demorou para responder")) {
        try { await desktopApi.queueOperation("periodization", selectedStudent.id, "create-periodization", { nome: name.trim(), dataInicio: `${startDate}T00:00:00.000Z` }, "unknown"); setMessage("Resultado incerto. Rascunho protegido; confira a API antes de repetir."); onCreated(); }
        catch (queueError) { setMessage(`${error}. Não foi possível guardar o rascunho: ${String(queueError)}`); }
      } else setMessage(error);
    }
    finally { setSaving(false); }
  };
  return <section className="panel periodization-create"><div><span className="eyebrow">CYCLE DESIGN</span><h3>Nova periodização</h3><p>Vinculada ao atleta selecionado no Training Studio.</p></div><div><input aria-label="Nome da periodização" value={name} onChange={(event) => setName(event.target.value)} /><input aria-label="Início da periodização" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /><button className="button button-secondary" onClick={create} disabled={saving || !session}>{saving ? "Salvando..." : "Criar ciclo"}</button></div>{message && <div className="notice-banner compact">{message}</div>}</section>;
}

export function WorkoutList({ workouts }: { workouts: Workout[] }) {
  return <section className="panel workout-list-panel"><div className="panel-heading"><div><span className="eyebrow">TRAINING LIBRARY</span><h3>Treinos existentes</h3><p>Registros retornados pela API para o escopo autorizado.</p></div><span className="read-only-chip">{workouts.length} itens</span></div><div className="workout-list">{workouts.slice(0, 12).map((workout) => <div key={workout.id}><Dumbbell size={16} /><span><strong>{workout.nome}</strong><small>{workout.alunoId}</small></span><small>{formatDate(workout.criadoEm)}</small></div>)}{workouts.length === 0 && <div className="empty-state">Nenhum treino retornado pela API.</div>}</div></section>;
}

