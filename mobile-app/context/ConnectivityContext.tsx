import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AppState } from "react-native";

import { getApiBaseUrl } from "@/services/api";
import { getNetworkStatus, reportApiReachable, reportApiUnavailable, subscribeNetworkStatus, type NetworkStatus } from "@/services/networkStatus";

type ConnectivityValue = {
  status: NetworkStatus;
  isOnline: boolean;
  checkConnection: () => Promise<void>;
};

const ConnectivityContext = createContext<ConnectivityValue | null>(null);

export function ConnectivityProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<NetworkStatus>(getNetworkStatus());

  const checkConnection = useCallback(async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(`${getApiBaseUrl()}/api/termos/privacidade`, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (response.status >= 500) throw new Error("API indisponível");
      reportApiReachable();
    } catch {
      reportApiUnavailable();
    } finally {
      clearTimeout(timeout);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeNetworkStatus(setStatus);
    void checkConnection();
    const interval = setInterval(() => {
      if (AppState.currentState === "active") void checkConnection();
    }, 12_000);
    const subscription = AppState.addEventListener("change", next => {
      if (next === "active") void checkConnection();
    });
    return () => {
      unsubscribe();
      clearInterval(interval);
      subscription.remove();
    };
  }, [checkConnection]);

  const value = useMemo(() => ({ status, isOnline: status === "online", checkConnection }), [status, checkConnection]);
  return <ConnectivityContext.Provider value={value}>{children}</ConnectivityContext.Provider>;
}

export function useConnectivity() {
  const context = useContext(ConnectivityContext);
  if (!context) throw new Error("useConnectivity precisa ser usado dentro de ConnectivityProvider.");
  return context;
}
