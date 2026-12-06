export type MuscleGroup = {
  id: string;
  name: string;
  aliases: string[];
  region: string;
};

export const MUSCLE_GROUPS: MuscleGroup[] = [
  {
    id: "peitoral",
    name: "Peitoral",
    aliases: ["peito", "peitoral maior", "pectoralis", "chest"],
    region: "Tronco",
  },
  {
    id: "dorsal",
    name: "Costas",
    aliases: [
      "dorsal",
      "latissimo",
      "latíssimo",
      "latissimus",
      "trapézio",
      "trapezio",
      "trapezius",
      "romboides",
      "rhomboid",
      "costas",
    ],
    region: "Tronco",
  },
  {
    id: "ombros",
    name: "Ombros",
    aliases: ["ombro", "deltoide", "deltoides", "deltoid"],
    region: "Tronco",
  },
  {
    id: "biceps",
    name: "Bíceps",
    aliases: ["biceps", "bíceps", "braquial", "brachii"],
    region: "Braços",
  },
  {
    id: "triceps",
    name: "Tríceps",
    aliases: ["triceps", "tríceps"],
    region: "Braços",
  },
  {
    id: "antebraco",
    name: "Antebraço",
    aliases: ["antebraço", "antebraco", "forearm", "punho"],
    region: "Braços",
  },
  {
    id: "abdomen",
    name: "Abdômen",
    aliases: [
      "abdomen",
      "abdômen",
      "core",
      "rectus abdominis",
      "obliquo",
      "oblíquo",
    ],
    region: "Tronco",
  },
  {
    id: "gluteos",
    name: "Glúteos",
    aliases: ["gluteo", "glúteo", "gluteos", "glúteos", "gluteus"],
    region: "Pernas",
  },
  {
    id: "quadriceps",
    name: "Quadríceps",
    aliases: ["quadriceps", "quadríceps", "coxa anterior"],
    region: "Pernas",
  },
  {
    id: "posterior",
    name: "Posterior de coxa",
    aliases: [
      "posterior",
      "isquiotibiais",
      "hamstring",
      "femoral",
      "posterior de coxa",
    ],
    region: "Pernas",
  },
  {
    id: "panturrilha",
    name: "Panturrilhas",
    aliases: [
      "panturrilha",
      "panturrilhas",
      "gastrocnemius",
      "gastrocnemio",
      "sóleo",
      "soleus",
      "soleo",
    ],
    region: "Pernas",
  },
];

export function normalizeMuscleText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function findMuscleGroup(value: string) {
  const normalized = normalizeMuscleText(value);
  return (
    MUSCLE_GROUPS.find((muscle) =>
      muscle.aliases.some((alias) =>
        normalized.includes(normalizeMuscleText(alias)),
      ),
    ) ?? null
  );
}
