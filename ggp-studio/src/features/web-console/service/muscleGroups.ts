import { gruposMusculares } from "../interface/gruposMusculares";

export type MuscleGroup = {
  id: string;
  name: string;
  aliases: string[];
  region: string;
};

const aliasesById: Record<string, string[]> = {
  antebraco: ["antebraco", "forearm", "punho", "wrist", "brachioradialis", "pronator", "supinator", "flexor carpi", "extensor carpi", "flexor radial do carpo", "extensor radial do carpo", "flexor ulnar do carpo", "extensor ulnar do carpo", "pronador redondo", "pronador quadrado", "rosca inversa", "wrist curl", "pegada"],
  biceps: ["biceps", "braquial", "brachialis", "rosca direta", "rosca alternada", "rosca scott", "rosca martelo"],
  triceps: ["triceps", "triceps braquial", "triceps pulley", "triceps testa", "triceps frances", "triceps corda", "coice triceps", "anconeus"],
  costasUpper: ["trapezio", "romboides", "rhomboid", "remada", "face pull", "barra fixa", "pull up", "chin up", "puxada", "latissimo", "latissimus", "costas superior"],
  costasLower: ["latissimo", "latissimus dorsi", "puxada alta", "pulldown", "costas inferior", "grande dorsal"],
  lombar: ["lombar", "eretores da espinha", "erector spinae", "hiperextensao", "extensao lombar", "quadrado lombar", "good morning"],
  clavicular: ["peitoral clavicular", "pectoralis major clavicular head", "cabeca clavicular", "porcao clavicular", "supino inclinado", "crucifixo inclinado", "crossover baixo"],
  esterocostal: ["peitoral", "peito", "pectoralis", "pectoralis major sternocostal head", "esternocostal", "supino reto", "supino declinado", "crucifixo", "crossover", "flexao de braco"],
  deltoideAnterior: ["deltoide anterior", "deltoid anterior", "anterior deltoid", "ombro anterior", "elevacao frontal", "front raise", "desenvolvimento", "arnold press"],
  deltoideLateral: ["deltoide lateral", "ombro lateral", "elevacao lateral", "lateral raise", "abducao de ombro"],
  deltoidePosterior: ["deltoide posterior", "deltoid posterior", "posterior deltoid", "ombro posterior", "crucifixo inverso", "reverse fly", "rear delt", "posterior raise"],
  vastos: ["vasto lateral", "vasto medial", "vasto intermedio", "quadriceps", "quadricips", "agachamento", "leg press", "cadeira extensora", "extensora", "hack squat", "sissy squat"],
  retoFemoral: ["reto femoral", "rectus femoris", "extensao de joelho", "knee extension"],
  posteriores: ["posteriores", "posterior de coxa", "isquiotibiais", "hamstring", "biceps femoral", "semitendineo", "semimembranoso", "mesa flexora", "cadeira flexora", "leg curl", "stiff", "levantamento terra romeno", "nordic curl"],
  gluteoMaximo: ["gluteo maximo", "gluteus maximus", "hip thrust", "elevacao pelvica", "ponte de gluteo", "glute bridge", "coice", "kickback", "extensao de quadril"],
  gluteoMedio: ["gluteo medio", "gluteus medius", "abducao de quadril", "cadeira abdutora", "abducao na polia", "clamshell"],
  gluteoMinimo: ["gluteo minimo", "gluteus minimus"],
  adutores: ["adutores", "adutor", "adductor", "aducao de quadril", "cadeira adutora", "agachamento sumo", "sumo squat"],
  panturrilhas: ["panturrilha", "gastrocnemio", "soleo", "calf raise", "elevacao de panturrilha", "gemeos"],
  abdomen: ["abdomen", "abdominal", "core", "reto abdominal", "obliquo", "prancha", "crunch", "sit up", "dead bug", "hollow body"],
};

export const MUSCLE_GROUPS: MuscleGroup[] = gruposMusculares.map((group) => ({
  id: group.id,
  name: group.grupo,
  aliases: [group.grupo, group.id, ...(aliasesById[group.id] ?? [])],
  region: group.regiao ?? "Complementares",
}));

const legacyGroupIds: Record<string, string[]> = {
  peitoral: ["clavicular", "esterocostal"],
  dorsal: ["costasUpper", "costasLower"],
  ombros: ["deltoideAnterior", "deltoideLateral", "deltoidePosterior"],
  gluteos: ["gluteoMaximo", "gluteoMedio", "gluteoMinimo"],
  quadriceps: ["vastos", "retoFemoral"],
  posterior: ["posteriores"],
  panturrilha: ["panturrilhas"],
};

export function normalizeMuscleText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function containsPhrase(text: string, phrase: string) {
  const normalizedPhrase = normalizeMuscleText(phrase);
  return normalizedPhrase.length > 0 && (` ${text} `).includes(` ${normalizedPhrase} `);
}

export function normalizeMuscleGroupIds(ids: string[]) {
  const expanded = new Set<string>();
  ids.forEach((id) => {
    const normalized = normalizeMuscleText(id);
    if (MUSCLE_GROUPS.some((group) => group.id === id)) expanded.add(id);
    else (legacyGroupIds[normalized] ?? legacyGroupIds[id] ?? []).forEach((canonicalId) => expanded.add(canonicalId));
    const byName = MUSCLE_GROUPS.find((group) =>
      normalizeMuscleText(group.name) === normalized || group.aliases.some(alias => normalizeMuscleText(alias) === normalized),
    );
    if (byName) expanded.add(byName.id);
  });
  return MUSCLE_GROUPS.filter((group) => expanded.has(group.id)).map((group) => group.id);
}

export function findMuscleGroups(value: string) {
  const normalized = normalizeMuscleText(value);
  if (!normalized) return [];

  const matches = new Set<string>();
  const add = (...ids: string[]) => ids.forEach((id) => matches.add(id));
  const has = (...phrases: string[]) => phrases.some((phrase) => containsPhrase(normalized, phrase));
  if (["deltoid", "deltoide", "deltoides"].includes(normalized)) add("deltoideLateral");

  // Exercise-specific patterns take precedence over generic muscle aliases.
  if (has("rosca inversa", "reverse curl", "wrist curl", "punho", "antebraco", "forearm")) add("antebraco");
  else if (has("rosca", "biceps", "bíceps", "curl")) add("biceps");
  if (has("rosca martelo", "hammer curl")) add("antebraco");
  if (has("triceps", "tríceps", "frances", "testa", "pulley triceps", "coice triceps")) add("triceps");

  if (has("supino inclinado", "crucifixo inclinado", "crossover baixo")) add("clavicular");
  else if (has("supino", "crucifixo", "crossover", "flexao de braco", "peitoral", "peito")) add("esterocostal");

  if (has("elevacao frontal", "front raise", "desenvolvimento", "arnold press", "deltoide anterior")) add("deltoideAnterior");
  if (has("elevacao lateral", "lateral raise", "deltoide lateral")) add("deltoideLateral");
  if (has("crucifixo inverso", "reverse fly", "face pull", "rear delt", "deltoide posterior")) add("deltoidePosterior");

  if (has("remada", "face pull", "barra fixa", "pull up", "chin up", "puxada", "pulldown", "trapezio", "romboide", "costas upper")) add("costasUpper");
  if (has("puxada", "pulldown", "latissimo", "latissimus", "costas lower")) add("costasLower");
  if (has("stiff", "levantamento terra", "good morning", "hiperextensao", "lombar", "eretores")) add("lombar");

  if (has("agachamento", "leg press", "cadeira extensora", "extensora", "hack squat", "sissy squat", "quadriceps", "vasto")) add("vastos");
  if (has("reto femoral", "rectus femoris", "extensao de joelho", "knee extension")) add("retoFemoral");
  if (has("mesa flexora", "cadeira flexora", "stiff", "nordic curl", "hamstring", "posterior de coxa", "isquiotibiais")) add("posteriores");

  if (has("hip thrust", "elevacao pelvica", "ponte de gluteo", "glute bridge", "coice", "kickback", "extensao de quadril", "gluteo maximo")) add("gluteoMaximo");
  if (has("abducao de quadril", "cadeira abdutora", "abducao na polia", "clamshell", "gluteo medio")) add("gluteoMedio");
  if (has("gluteo minimo")) add("gluteoMinimo");
  if (has("aducao de quadril", "cadeira adutora", "agachamento sumo", "sumo squat", "adutor")) add("adutores");
  if (has("panturrilha", "gastrocnemio", "soleo", "calf raise", "gemeos")) add("panturrilhas");
  if (has("abdomen", "abdominal", "core", "prancha", "crunch", "sit up", "dead bug", "hollow body", "obliquo")) add("abdomen");

  // Explicit anatomical labels from the catalog and the anatomy models.
  MUSCLE_GROUPS.forEach((group) => {
    if (group.aliases.some((alias) => containsPhrase(normalized, alias))) add(group.id);
  });

  return MUSCLE_GROUPS.filter((group) => matches.has(group.id));
}

export function findMuscleGroup(value: string) {
  return findMuscleGroups(value)[0] ?? null;
}

export type MuscleGroupContribution = { id: string; factor: number };

export function findMuscleGroupContributions(value: string): MuscleGroupContribution[] {
  const normalized = normalizeMuscleText(value);
  const has = (...phrases: string[]) => phrases.some((phrase) => containsPhrase(normalized, phrase));
  const contributions = new Map<string, number>();
  const add = (id: string, factor: number) => contributions.set(id, Math.max(contributions.get(id) ?? 0, factor));

  if (has("rosca martelo", "hammer curl")) {
    add("biceps", 1);
    add("antebraco", 0.5);
  } else if (has("supino inclinado", "crucifixo inclinado")) {
    add("clavicular", 1);
    add("triceps", 0.5);
    add("deltoideAnterior", 0.5);
  } else if (has("supino", "crucifixo", "crossover", "flexao de braco")) {
    add("esterocostal", 1);
    add("triceps", 0.5);
    add("deltoideAnterior", 0.5);
  } else if (has("remada", "barra fixa", "pull up", "chin up", "puxada", "pulldown")) {
    add(has("remada", "face pull") ? "costasUpper" : "costasLower", 1);
    add("biceps", 0.5);
    add("deltoidePosterior", 0.25);
  } else if (has("face pull")) {
    add("costasUpper", 1);
    add("deltoidePosterior", 0.5);
  } else if (has("desenvolvimento", "arnold press", "shoulder press")) {
    add("deltoideAnterior", 1);
    add("deltoideLateral", 0.65);
    add("triceps", 0.4);
  } else if (has("agachamento", "leg press", "hack squat")) {
    add("vastos", 1);
    add("gluteoMaximo", 0.5);
    add("adutores", 0.25);
  } else if (has("stiff", "levantamento terra", "nordic curl")) {
    add("posteriores", 1);
    add("gluteoMaximo", 0.5);
    add("lombar", 0.25);
  }

  if (!contributions.size) findMuscleGroups(value).forEach((group) => add(group.id, 1));
  return MUSCLE_GROUPS
    .filter((group) => contributions.has(group.id))
    .map((group) => ({ id: group.id, factor: contributions.get(group.id)! }));
}
