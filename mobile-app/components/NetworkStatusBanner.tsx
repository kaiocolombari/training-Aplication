import { Cloud, CloudOff, RefreshCw } from "lucide-react-native";
import { Text, View } from "react-native";

import { useConnectivity } from "@/context/ConnectivityContext";
import { useStudentData } from "@/context/StudentDataContext";
import { useWorkout } from "@/context/WorkoutContext";

export function NetworkStatusBanner() {
  const { status } = useConnectivity();
  const { pendingSubmissionCount, isSyncingPendingSubmissions } = useWorkout();
  const { data, isLoading } = useStudentData();

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const dateKey = (date: Date) => date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  const hasCurrentWeekCache = data.schedule.some(day => day.date >= dateKey(weekStart) && day.date <= dateKey(weekEnd));

  const offline = status === "offline";
  const syncing = status === "online" && (isSyncingPendingSubmissions || pendingSubmissionCount > 0);
  const label = offline
    ? "Modo offline"
    : status === "checking"
      ? "Verificando conexão"
      : syncing
        ? "Conectado · sincronizando"
        : "Online · sincronizado";
  const detail = offline
    ? isLoading
      ? "Carregando os dados guardados neste aparelho."
      : hasCurrentWeekCache
        ? "Treinos desta semana e notas locais disponíveis."
        : "Esta semana ainda não foi baixada. Conecte-se para carregar os treinos."
    : status === "checking"
      ? "Aguardando uma conexão estável com a API."
      : syncing
        ? `${pendingSubmissionCount} treino(s) aguardando confirmação.`
        : "Seus dados estão atualizados.";

  return (
    <View className={`mx-5 mb-2 flex-row items-center gap-2 rounded-xl px-3 py-2 ${offline ? "bg-[#F8EDE6]" : status === "checking" ? "bg-[#F0EEE7]" : syncing ? "bg-[#E8EDDE]" : "bg-[#EEF2E9]"}`}>
      {offline ? <CloudOff color="#9A5B45" size={14} /> : syncing || status === "checking" ? <RefreshCw color="#697B55" size={13} /> : <Cloud color="#617B4C" size={14} />}
      <View className="min-w-0 flex-1">
        <Text className={`text-[9px] font-extrabold ${offline ? "text-[#8D4F3E]" : "text-[#526447]"}`}>{label}</Text>
        <Text numberOfLines={1} className={`text-[8px] ${offline ? "text-[#8D6254]" : "text-[#77816D]"}`}>{detail}</Text>
      </View>
    </View>
  );
}
