import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { HubConnection } from "@microsoft/signalr";
import { useAuth } from "./AuthContext";
import { useStudentData } from "./StudentDataContext";
import { createChatConnection, startChatConnection } from "@/services/chatRealtimeService";

const ChatRealtimeContext = createContext<HubConnection | null>(null);

export function ChatRealtimeProvider({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const { refreshChat } = useStudentData();
  const [connection, setConnection] = useState<HubConnection | null>(null);

  useEffect(() => {
    if (isLoading || user?.tipo !== "ALUNO" || user.statusCadastro !== "APROVADO") return;
    const realtime = createChatConnection();
    let active = true;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    const onNewMessage = (event: { mensagemId?: string }) => {
      if (event.mensagemId) void realtime.invoke("ConfirmarEntrega", event.mensagemId).catch(() => undefined);
      void refreshChat().catch(() => undefined);
    };
    realtime.on("NovaMensagem", onNewMessage);
    const scheduleRetry = () => {
      if (!active || retryTimer) return;
      retryTimer = setTimeout(() => {
        retryTimer = null;
        void connect();
      }, 10000);
    };
    const connect = async () => {
      try {
        await startChatConnection(realtime);
        if (active) setConnection(realtime);
      } catch {
        scheduleRetry();
      }
    };
    realtime.onreconnecting(() => { if (active) setConnection(null); });
    realtime.onreconnected(() => { if (active) setConnection(realtime); });
    realtime.onclose(() => {
      if (active) setConnection(null);
      scheduleRetry();
    });
    void connect();
    return () => {
      active = false;
      if (retryTimer) clearTimeout(retryTimer);
      realtime.off("NovaMensagem", onNewMessage);
      setConnection(current => current === realtime ? null : current);
      void realtime.stop();
    };
  }, [isLoading, user?.usuarioId, user?.tipo, user?.statusCadastro, refreshChat]);

  return <ChatRealtimeContext.Provider value={connection}>{children}</ChatRealtimeContext.Provider>;
}

export function useChatRealtime() {
  return useContext(ChatRealtimeContext);
}
