import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ClipboardList, Ruler, Scale, Save } from "lucide-react";
import { desktopApi } from "../../shared/api/desktopApi";
import type { Assessment, SessionUser, Student } from "../../shared/domain/types";

type Row = Record<string, unknown>;
const list = <T,>(value: unknown): T[] => Array.isArray(value) ? value as T[] : value && typeof value === "object" ? Object.values(value as Row).find(Array.isArray) as T[] ?? [] : [];
const numberOrNull = (value: string) => value.trim() === "" ? null : Number(value);
const measurements = [
  ["braco_D", "Braço direito"], ["braco_E", "Braço esquerdo"], ["antebraco_D", "Antebraço direito"],
  ["antebraco_E", "Antebraço esquerdo"], ["torax", "Tórax"], ["cintura", "Cintura"],
  ["abdomen", "Abdômen"], ["quadril", "Quadril"], ["coxa_Sup_D", "Coxa superior direita"],
  ["coxa_Sup_E", "Coxa superior esquerda"], ["coxa_Med_D", "Coxa medial direita"],
  ["coxa_Med_E", "Coxa medial esquerda"], ["panturrilha_D", "Panturrilha direita"],
  ["panturrilha_E", "Panturrilha esquerda"],
] as const;
const skinfolds = [
  ["triceps", "Tríceps"], ["subescapular", "Subescapular"], ["biceps", "Bíceps"],
  ["iliaca", "Ilíaca"], ["supraespinhal", "Supraespinhal"], ["abdominal", "Abdominal"],
  ["coxaMedia", "Coxa média"], ["panturrilha", "Panturrilha"],
] as const;

export function AssessmentSpecialists({ student, session, assessments }: {
  student: Student | null; session: SessionUser | null; assessments: Assessment[];
}) {
  const [evaluationId, setEvaluationId] = useState("");
  const [tab, setTab] = useState<"anamnesis" | "perimeters" | "skinfolds" | "strength">("anamnesis");
  const [anamnesisType, setAnamnesisType] = useState("INICIAL");
  const [anamnesisGoal, setAnamnesisGoal] = useState("");
  const [anamnesisNotes, setAnamnesisNotes] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [measureNumber, setMeasureNumber] = useState(1);
  const [testNumber, setTestNumber] = useState("1");
  const [exercise, setExercise] = useState("");
  const [reps, setReps] = useState("");
  const [load, setLoad] = useState("");
  const [tests, setTests] = useState<Row[]>([]);
  const [selectedTest, setSelectedTest] = useState("");
  const [testLoads, setTestLoads] = useState<Row[]>([]);
  const [history, setHistory] = useState<Row[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const availableEvaluations = useMemo(() => assessments.filter((item) => item.id && !item.id.startsWith("demo-")), [assessments]);
  useEffect(() => {
    if (!evaluationId || !availableEvaluations.some((item) => item.id === evaluationId)) setEvaluationId(availableEvaluations[0]?.id ?? "");
  }, [availableEvaluations, evaluationId]);

  useEffect(() => {
    if (!student || student.id.startsWith("demo-") || !session) { setTests([]); setHistory([]); return; }
    let alive = true;
    Promise.all([
      desktopApi.get<Row[]>("/api/testecarga"),
      desktopApi.get<Row[]>("/api/anamneses"),
    ]).then(([testResult, anamnesisResult]) => {
      if (!alive) return;
      setTests(list<Row>(testResult.data).filter((item) => String(item.alunoId) === student.id));
      setHistory(list<Row>(anamnesisResult.data).filter((item) => String(item.alunoId) === student.id));
    }).catch((error) => { if (alive) setMessage(String(error)); });
    return () => { alive = false; };
  }, [student?.id, session?.usuarioId]);

  useEffect(() => {
    if (!selectedTest || !session) { setTestLoads([]); return; }
    let alive = true;
    desktopApi.get<Row[]>(`/api/carga-exercicio/teste-carga/${selectedTest}`)
      .then((result) => { if (alive) setTestLoads(list<Row>(result.data)); })
      .catch((error) => { if (alive) setMessage(String(error)); });
    return () => { alive = false; };
  }, [selectedTest, session?.usuarioId]);

  const submit = async (event: FormEvent, operation: () => Promise<unknown>, success: string) => {
    event.preventDefault();
    if (!session || !student || student.id.startsWith("demo-")) { setMessage("Conecte a API e selecione um atleta real."); return; }
    setBusy(true); setMessage("");
    try { await operation(); setMessage(success); }
    catch (error) { setMessage(String(error)); }
    finally { setBusy(false); }
  };

  const saveAnamnesis = (event: FormEvent) => submit(event, async () => {
    await desktopApi.mutate("POST", `/api/anamneses/${student!.id}`, {
      tipo: anamnesisType.trim(), objetivo: anamnesisGoal.trim(), observacoes: anamnesisNotes.trim(),
    });
    setAnamnesisGoal(""); setAnamnesisNotes("");
    const result = await desktopApi.get<Row[]>("/api/anamneses");
    setHistory(list<Row>(result.data).filter((item) => String(item.alunoId) === student!.id));
  }, "Anamnese registrada no servidor.");

  const savePerimeters = (event: FormEvent) => submit(event, async () => {
    if (!evaluationId) throw new Error("Selecione uma avaliação antes de registrar perímetros.");
    const payload = Object.fromEntries(measurements.map(([key]) => [key, numberOrNull(values[key] ?? "")]));
    await desktopApi.mutate("POST", `/api/avaliacoes/${evaluationId}/perimetro`, payload);
    setValues({});
  }, "Perímetros registrados na avaliação.");

  const saveSkinfolds = (event: FormEvent) => submit(event, async () => {
    if (!evaluationId) throw new Error("Selecione uma avaliação antes de registrar dobras.");
    const payload = { medida: measureNumber, ...Object.fromEntries(skinfolds.map(([key]) => [key, numberOrNull(values[key] ?? "")])) };
    await desktopApi.mutate("POST", `/api/avaliacoes/${evaluationId}/dobras-cutaneas`, payload);
    setValues({});
  }, "Dobras cutâneas registradas na avaliação.");

  const createTest = (event: FormEvent) => submit(event, async () => {
    const result = await desktopApi.mutate<Row>("POST", `/api/testecarga/${student!.id}`, { numero: Number(testNumber), realizadaEm: new Date().toISOString() });
    const id = String(result.id ?? result.Id ?? "");
    if (id) setSelectedTest(id);
    const refreshed = await desktopApi.get<Row[]>("/api/testecarga");
    setTests(list<Row>(refreshed.data).filter((item) => String(item.alunoId) === student!.id));
  }, "Teste de carga criado.");

  const addTestLoad = (event: FormEvent) => submit(event, async () => {
    if (!selectedTest) throw new Error("Selecione ou crie um teste de carga.");
    if (!exercise.trim()) throw new Error("Informe o exercício.");
    await desktopApi.mutate("POST", `/api/carga-exercicio/${selectedTest}`, { exercicio: exercise.trim(), repeticoes: numberOrNull(reps), carga: numberOrNull(load) });
    const refreshed = await desktopApi.get<Row[]>(`/api/carga-exercicio/teste-carga/${selectedTest}`);
    setTestLoads(list<Row>(refreshed.data)); setExercise(""); setReps(""); setLoad("");
  }, "Carga do exercício adicionada ao teste.");

  const disabled = !session || !student || student.id.startsWith("demo-");
  return <section className="panel assessment-specialists">
    <div className="panel-heading"><div><span className="eyebrow">ASSESSMENT INSTRUMENTS</span><h3>Instrumentos de avaliação</h3><p>Anamnese, perímetros, dobras cutâneas e testes de carga usando os endpoints especializados da API.</p></div><span className="read-only-chip">{availableEvaluations.length} avaliações</span></div>
    <div className="week-tabs">
      {([{id:"anamnesis",label:"Anamnese"},{id:"perimeters",label:"Perímetros"},{id:"skinfolds",label:"Dobras cutâneas"},{id:"strength",label:"Teste de carga"}] as const).map((item) => <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)}><small>INSTRUMENTO</small><strong>{item.label}</strong></button>)}
    </div>
    {disabled ? <div className="empty-state">Conecte a API e selecione um atleta real para registrar instrumentos.</div> : <>
      {tab === "anamnesis" && <form className="assessment-form" onSubmit={saveAnamnesis}>
        <label>Tipo<input value={anamnesisType} onChange={(event) => setAnamnesisType(event.target.value)} maxLength={40} required /></label>
        <label>Objetivo<input value={anamnesisGoal} onChange={(event) => setAnamnesisGoal(event.target.value)} maxLength={500} /></label>
        <label>Observações<textarea value={anamnesisNotes} onChange={(event) => setAnamnesisNotes(event.target.value)} maxLength={4000} /></label>
        <button className="button button-primary" disabled={busy}><Save size={14}/> Salvar anamnese</button>
        <div className="assessment-timeline">{history.slice(0,5).map((item,index)=><div className="timeline-item" key={String(item.id ?? index)}><div className="timeline-marker"><i/></div><div className="timeline-content"><strong>{String(item.tipo ?? "Anamnese")}</strong><p>{String(item.objetivo ?? item.observacoes ?? "Sem observações")}</p></div></div>)}</div>
      </form>}
      {(tab === "perimeters" || tab === "skinfolds") && <form className="assessment-form" onSubmit={tab === "perimeters" ? savePerimeters : saveSkinfolds}>
        <label className="full-width">Avaliação<select value={evaluationId} onChange={(event)=>setEvaluationId(event.target.value)} required><option value="">Selecione...</option>{availableEvaluations.map((item)=><option key={item.id} value={item.id}>{item.id} · {item.realizadaEm ?? item.criadaEm ?? "Data não informada"}</option>)}</select></label>
        {tab === "skinfolds" && <label>Repetição da medida<select value={measureNumber} onChange={(event)=>setMeasureNumber(Number(event.target.value))}><option value={1}>Medida 1</option><option value={2}>Medida 2</option></select></label>}
        {(tab === "perimeters" ? measurements : skinfolds).map(([key,label])=><label key={key}>{label} (cm/mm)<input type="number" min="0" max="300" step="0.1" value={values[key] ?? ""} onChange={(event)=>setValues((current)=>({...current,[key]:event.target.value}))}/></label>)}
        <button className="button button-primary" disabled={busy || !evaluationId}><Ruler size={14}/> Salvar medidas</button>
      </form>}
      {tab === "strength" && <div className="assessment-form">
        <form onSubmit={createTest}><label>Número do teste<input type="number" min="1" value={testNumber} onChange={(event)=>setTestNumber(event.target.value)}/></label><button className="button button-secondary" disabled={busy}><ClipboardList size={14}/> Criar teste</button></form>
        <label className="full-width">Teste ativo<select value={selectedTest} onChange={(event)=>setSelectedTest(event.target.value)}><option value="">Selecione...</option>{tests.map((item)=><option key={String(item.id)} value={String(item.id)}>Teste {String(item.numero)} · {String(item.realizadaEm ?? "")}</option>)}</select></label>
        <form onSubmit={addTestLoad}><label>Exercício<input value={exercise} onChange={(event)=>setExercise(event.target.value)} maxLength={160}/></label><label>Repetições<input type="number" min="0" max="1000" value={reps} onChange={(event)=>setReps(event.target.value)}/></label><label>Carga (kg)<input type="number" min="0" max="2000" step="0.1" value={load} onChange={(event)=>setLoad(event.target.value)}/></label><button className="button button-primary" disabled={busy || !selectedTest}><Scale size={14}/> Adicionar carga</button></form>
        <div className="assessment-timeline">{testLoads.map((item,index)=><div className="timeline-item" key={String(item.id ?? index)}><div className="timeline-marker"><i/></div><div className="timeline-content"><strong>{String(item.exercicio ?? "Exercício")}</strong><p>{String(item.carga ?? "—")} kg · {String(item.repeticoes ?? "—")} repetições</p></div></div>)}</div>
      </div>}
    </>}
    {message && <div className="notice-banner compact">{message}</div>}
  </section>;
}
