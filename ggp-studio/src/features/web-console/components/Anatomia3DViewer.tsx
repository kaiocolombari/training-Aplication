import { lazy, Suspense } from "react";

const MuscleViewer3D = lazy(() => import("./MuscleViewer3D"));

export default function Anatomia3DViewer({
  selectedMuscleId,
  onMuscleSelected,
}: {
  selectedMuscleId: string;
  onMuscleSelected: (muscleId: string) => void;
}) {
  return (
    <Suspense fallback={<div className="grid h-[390px] place-items-center rounded-2xl bg-[#26352F] text-xs text-white/70 md:h-[500px]">Carregando anatomia Écorché…</div>}>
      <MuscleViewer3D
        selectedMuscleId={selectedMuscleId || null}
        onMuscleSelected={(muscleId) => {
          if (muscleId) onMuscleSelected(muscleId);
        }}
        mode="selection"
        heightClassName="h-[390px] md:h-[500px]"
      />
    </Suspense>
  );
}
