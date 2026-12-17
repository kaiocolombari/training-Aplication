const MESH_GROUPS: Record<string, string> = {
  "pectoralis-major": "peitoral", "pectoralis-minor": "peitoral", subclavius: "peitoral", "serratus-anterior": "peitoral", "external-intercostals": "peitoral", "external-intercostal": "peitoral", "internal-intercostals": "peitoral", "internal-intercostal": "peitoral", "innermost-intercostals": "peitoral", "innermost-intercostal": "peitoral",
  trapezius: "dorsal", "latissimus-dorsi": "dorsal", "levator-scapulae": "dorsal", "rhomboid-major": "dorsal", "rhomboid-minor": "dorsal", "serratus-posterior-superior": "dorsal", "serratus-posterior-inferior": "dorsal", "splenius-capitis": "dorsal", "splenius-cervicis": "dorsal", iliocostalis: "dorsal", longissimus: "dorsal", spinalis: "dorsal", semispinalis: "dorsal", multifidus: "dorsal", rotatores: "dorsal", interspinales: "dorsal", intertransversarii: "dorsal", "levatores-costarum": "dorsal", "quadratus-lumborum": "dorsal",
  deltoid: "ombros", supraspinatus: "ombros", infraspinatus: "ombros", "teres-minor": "ombros", "teres-major": "ombros", subscapularis: "ombros",
  "biceps-brachii": "biceps", brachialis: "biceps", coracobrachialis: "biceps", "triceps-brachii": "triceps", anconeus: "triceps",
  "brachioradialis": "antebraco", "pronator-teres": "antebraco", "pronator-quadratus": "antebraco", supinator: "antebraco", "flexor-carpi-radialis": "antebraco", "palmaris-longus": "antebraco", "flexor-carpi-ulnaris": "antebraco", "flexor-digitorum-superficialis": "antebraco", "flexor-digitorum-profundus": "antebraco", "flexor-pollicis-longus": "antebraco", "extensor-carpi-radialis-longus": "antebraco", "extensor-carpi-radialis-brevis": "antebraco", "extensor-digitorum": "antebraco", "extensor-digiti-minimi": "antebraco", "extensor-carpi-ulnaris": "antebraco", "abductor-pollicis-longus": "antebraco", "extensor-pollicis-brevis": "antebraco", "extensor-pollicis-longus": "antebraco", "extensor-indicis": "antebraco",
  "rectus-abdominis": "abdomen", pyramidalis: "abdomen", "external-oblique": "abdomen", "internal-oblique": "abdomen", "transversus-abdominis": "abdomen",
  "gluteus-maximus": "gluteos", "gluteus-medius": "gluteos", "gluteus-minimus": "gluteos", piriformis: "gluteos", "gemellus-superior": "gluteos", "gemellus-inferior": "gluteos", "obturator-internus": "gluteos", "obturator-externus": "gluteos", "quadratus-femoris": "gluteos",
  "rectus-femoris": "quadriceps", "vastus-lateralis": "quadriceps", "vastus-medialis": "quadriceps", "vastus-intermedius": "quadriceps",
  "biceps-femoris": "posterior", semitendinosus: "posterior", semimembranosus: "posterior", popliteus: "posterior",
  gastrocnemius: "panturrilha", soleus: "panturrilha", plantaris: "panturrilha",
  "sternocleidomastoid": "dorsal", "scalenus-anterior": "dorsal", "scalenus-medius": "dorsal", "scalenus-posterior": "dorsal", "longus-capitis": "dorsal", "longus-colli": "dorsal", "rectus-capitis-anterior": "dorsal", "rectus-capitis-lateralis": "dorsal", "rectus-capitis-posterior-major": "dorsal", "rectus-capitis-posterior-minor": "dorsal", "obliquus-capitis-inferior": "dorsal", "obliquus-capitis-superior": "dorsal",
  "abductor-pollicis-brevis": "antebraco", "adductor-pollicis": "antebraco", "abductor-digiti-minimi-hand": "antebraco", "dorsal-interossei-hand": "antebraco", "palmar-interossei": "antebraco", "lumbricals-hand": "antebraco", "opponens-digiti-minimi-hand": "antebraco", "opponens-pollicis": "antebraco", "flexor-pollicis-brevis": "antebraco",
  diaphragm: "abdomen", "transversus-thoracis": "abdomen",
  "tensor-fasciae-latae": "gluteos",
  "adductor-brevis": "quadriceps", "adductor-longus": "quadriceps", "adductor-minimus": "quadriceps", gracilis: "quadriceps", pectineus: "quadriceps", sartorius: "quadriceps", iliacus: "quadriceps", "psoas-major": "quadriceps",
  "adductor-magnus": "posterior",
  "fibularis-brevis": "panturrilha", "fibularis-longus": "panturrilha", "fibularis-tertius": "panturrilha", "tibialis-anterior": "panturrilha", "tibialis-posterior": "panturrilha", "extensor-digitorum-brevis": "panturrilha", "extensor-digitorum-longus": "panturrilha", "extensor-hallucis-brevis": "panturrilha", "extensor-hallucis-longus": "panturrilha", "flexor-digitorum-brevis": "panturrilha", "flexor-digitorum-longus": "panturrilha", "flexor-hallucis-brevis": "panturrilha", "flexor-hallucis-longus": "panturrilha", "abductor-hallucis": "panturrilha", "abductor-digiti-minimi-foot": "panturrilha", "adductor-hallucis": "panturrilha", "flexor-digiti-minimi-brevis-foot": "panturrilha", "dorsal-interossei-foot": "panturrilha", "plantar-interossei": "panturrilha", "plantar-interosseous": "panturrilha", "lumbricals-foot": "panturrilha", "lumbrical-foot": "panturrilha", "opponens-digiti-minimi-foot": "panturrilha", "quadratus-plantae": "panturrilha",
};

export function muscleGroupFromMeshName(name: string, parentGroup = ""): string | null {
  const candidates = [name, parentGroup].filter(Boolean).map(value => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\b(left|right|muscle|of|set)\b/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
  for (const normalized of candidates) {
    if (MESH_GROUPS[normalized]) return MESH_GROUPS[normalized];
    const match = Object.entries(MESH_GROUPS).filter(([meshName]) => normalized === meshName || normalized.includes(`-${meshName}`) || normalized.startsWith(`${meshName}-`)).sort(([a], [b]) => b.length - a.length)[0];
    if (match) return match[1];
  }
  return null;
}

export const MUSCLE_LABELS: Record<string, string> = {
  peitoral: "Peitoral", dorsal: "Costas", ombros: "Ombros", biceps: "Bíceps", triceps: "Tríceps", antebraco: "Antebraços", abdomen: "Abdômen", gluteos: "Glúteos", quadriceps: "Quadríceps", posterior: "Posterior de coxa", panturrilha: "Panturrilhas",
};

export function muscleGroupFromText(value: string): string | null {
  const text = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const aliases: Record<string, string[]> = {
    peitoral: ["peitoral", "peito", "chest", "pectoralis"], dorsal: ["costas", "dorsal", "latissimo", "trapezio", "rhomboid"], ombros: ["ombro", "deltoide", "deltoid"], biceps: ["biceps", "braquial", "brachii"], triceps: ["triceps"], antebraco: ["antebraco", "forearm", "punho"], abdomen: ["abdomen", "core", "obliquo"], gluteos: ["gluteo", "gluteus"], quadriceps: ["quadriceps", "coxa anterior"], posterior: ["posterior", "isquiotibiais", "hamstring", "femoral"], panturrilha: ["panturrilha", "gastrocnemio", "soleo", "soleus"],
  };
  return Object.entries(aliases).find(([, terms]) => terms.some(term => text.includes(term)))?.[0] ?? null;
}

export type MuscleContribution = { id: string; factor: number };
const EXERCISE_SYNERGIES: { pattern: RegExp; primary: string; secondary: [string, number][] }[] = [
  { pattern: /supino|bench press|push ?up|flexao de braco/, primary: "peitoral", secondary: [["triceps", .5], ["ombros", .35]] },
  { pattern: /desenvolvimento|shoulder press|military press|arnold press/, primary: "ombros", secondary: [["triceps", .4], ["peitoral", .25]] },
  { pattern: /remada|\brow\b/, primary: "dorsal", secondary: [["biceps", .45], ["antebraco", .2], ["ombros", .2]] },
  { pattern: /puxada|pulldown|barra fixa|pull ?up|chin ?up/, primary: "dorsal", secondary: [["biceps", .4], ["antebraco", .2]] },
  { pattern: /agachamento|\bsquat\b|leg press/, primary: "quadriceps", secondary: [["gluteos", .6], ["posterior", .25]] },
  { pattern: /levantamento terra|deadlift|\bstiff\b|romeno|romanian deadlift/, primary: "posterior", secondary: [["gluteos", .65], ["dorsal", .3], ["antebraco", .2]] },
  { pattern: /rosca|\bcurl\b/, primary: "biceps", secondary: [["antebraco", .25]] },
  { pattern: /triceps|pushdown|extensao de cotovelo|testa/, primary: "triceps", secondary: [["ombros", .1]] },
  { pattern: /elevacao lateral|lateral raise/, primary: "ombros", secondary: [["triceps", .05]] },
  { pattern: /panturrilha|calf raise|standing calf|seated calf/, primary: "panturrilha", secondary: [] },
  { pattern: /cadeira extensora|leg extension/, primary: "quadriceps", secondary: [] },
  { pattern: /mesa flexora|leg curl|flexora/, primary: "posterior", secondary: [] },
  { pattern: /hip thrust|elevacao pelvica|ponte de gluteo/, primary: "gluteos", secondary: [["posterior", .3]] },
  { pattern: /crucifixo|crossover|peck deck|chest fly/, primary: "peitoral", secondary: [["ombros", .2]] },
];

export function muscleContributionsForExercise(name: string, primaryId: string | null): MuscleContribution[] {
  const text = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const result = new Map<string, number>();
  const add = (id: string, factor: number) => result.set(id, Math.max(result.get(id) ?? 0, factor));
  if (primaryId) add(primaryId, 1);
  const rule = EXERCISE_SYNERGIES.find(item => item.pattern.test(text));
  if (rule) {
    add(rule.primary, primaryId && primaryId !== rule.primary ? .75 : 1);
    rule.secondary.forEach(([id, factor]) => add(id, factor));
  } else if (!primaryId) {
    const inferred = muscleGroupFromText(name);
    if (inferred) add(inferred, 1);
  }
  return [...result.entries()].map(([id, factor]) => ({ id, factor }));
}
