import {
    HubConnectionBuilder,
    HttpTransportType,
    LogLevel,
    type HubConnection,
} from "@microsoft/signalr";
import { API_BASE_URL } from "./api";

export function isDesktopChatRuntime() {
    return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function createChatConnection(): HubConnection {
    return new HubConnectionBuilder()
        .withUrl(`${API_BASE_URL}/hubs/chat`, {
            withCredentials: true,
            transport: HttpTransportType.WebSockets,
            // Evita o POST /negotiate, que não carrega o token CSRF usado nas chamadas HTTP.
            // A API valida a origem permitida no handshake WebSocket e exige autenticação no Hub.
            skipNegotiation: true,
        })
        .withAutomaticReconnect([0, 2000, 5000, 10000, 20000])
        .configureLogging(LogLevel.Warning)
        .build();
}

export async function startChatConnection(connection: HubConnection) {
    if (connection.state === "Connected") return;
    let lastError: unknown;
    for (let attempt = 0; attempt < 4; attempt += 1) {
        try {
            await connection.start();
            return;
        } catch (error) {
            lastError = error;
            if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 800 * (attempt + 1)));
        }
    }
    throw lastError instanceof Error ? lastError : new Error("Não foi possível conectar ao chat em tempo real.");
}
