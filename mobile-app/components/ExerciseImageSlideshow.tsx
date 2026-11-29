import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { ChevronLeft, ChevronRight, Images } from "lucide-react-native";
import type { ExerciseImage } from "@/data/workouts";

export function ExerciseImageSlideshow({ images, exerciseName, steps = [] }: { images: ExerciseImage[]; exerciseName: string; steps?: string[] }) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const current = images[index];
  if (!current) return steps.length > 0 ? (
    <View className="rounded-[24px] border border-[#E7E4DC] bg-white p-4">
      <Text className="text-[10px] font-extrabold text-ink">Orientações passo a passo</Text>
      {steps.map((step, stepIndex) => <View key={`${stepIndex}-${step.slice(0, 24)}`} className="mt-3 flex-row gap-2"><Text className="text-[10px] font-extrabold text-[#71805F]">{stepIndex + 1}.</Text><Text className="flex-1 text-[10px] leading-5 text-[#596254]">{step}</Text></View>)}
    </View>
  ) : null;

  return (
    <View className="overflow-hidden rounded-[24px] border border-[#E7E4DC] bg-white">
      <View className="flex-row items-center justify-between px-4 py-3">
        <View className="flex-row items-center gap-2"><Images color="#526447" size={16} /><Text className="text-[10px] font-extrabold text-ink">Execução em etapas</Text></View>
        <Text className="text-[9px] font-bold uppercase tracking-[1px] text-[#858A82]">{index + 1} / {images.length}</Text>
      </View>
      <View className="aspect-[4/3] items-center justify-center bg-[#F1F0EB]">
        {!failed ? (
          <Image source={{ uri: current.url }} className="h-full w-full" resizeMode="contain" onError={() => setFailed(true)} />
        ) : (
          <View className="items-center px-6"><Images color="#858A82" size={24} /><Text className="mt-3 text-center text-[10px] font-bold text-[#626A5E]">Não foi possível carregar esta imagem</Text><Text className="mt-1 text-center text-[9px] text-[#858A82]">Verifique a conexão e tente novamente</Text></View>
        )}
      </View>
      <View className="px-4 py-3">
        <Text className="text-[9px] font-extrabold uppercase tracking-[1px] text-[#71805F]">ETAPA {index + 1}</Text>
        <Text className="mt-1 text-[11px] font-bold text-ink">{current.title || `Posição ${index + 1}`} · {exerciseName}</Text>
        {current.description ? <Text className="mt-2 text-[10px] leading-5 text-[#596254]">{current.description}</Text> : null}
        {steps.length > 0 ? <View className="mt-3 gap-2">{steps.map((step, stepIndex) => <View key={`${stepIndex}-${step.slice(0, 24)}`} className="flex-row gap-2"><Text className="text-[10px] font-extrabold text-[#71805F]">{stepIndex + 1}.</Text><Text className="flex-1 text-[10px] leading-5 text-[#596254]">{step}</Text></View>)}</View> : null}
        <View className="mt-3 flex-row items-center gap-2">
          <Pressable accessibilityLabel="Etapa anterior" disabled={index === 0} onPress={() => { setFailed(false); setIndex(value => Math.max(0, value - 1)); }} className={`h-10 w-10 items-center justify-center rounded-xl ${index === 0 ? "bg-[#F1F0EB] opacity-40" : "bg-ink"}`}><ChevronLeft color={index === 0 ? "#73796F" : "#FFFFFF"} size={18} /></Pressable>
          <View className="h-1.5 flex-1 flex-row overflow-hidden rounded-full bg-[#E7E9E1]">{images.map((image, itemIndex) => <View key={image.id} className={`h-full flex-1 ${itemIndex <= index ? "bg-[#78934F]" : "bg-transparent"}`} />)}</View>
          <Pressable accessibilityLabel="Próxima etapa" disabled={index === images.length - 1} onPress={() => { setFailed(false); setIndex(value => Math.min(images.length - 1, value + 1)); }} className={`h-10 w-10 items-center justify-center rounded-xl ${index === images.length - 1 ? "bg-[#F1F0EB] opacity-40" : "bg-lime"}`}><ChevronRight color="#17211B" size={18} /></Pressable>
        </View>
        <Text className="mt-2 text-[9px] leading-4 text-[#858A82]">Imagens ilustrativas em sequência. Acompanhe as orientações do seu personal; as fotos não substituem uma demonstração presencial.</Text>
      </View>
    </View>
  );
}
