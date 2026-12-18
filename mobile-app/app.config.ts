import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID?.trim();

  return {
    ...config,
    name: config.name ?? "Treino System",
    slug: config.slug ?? "treino-system-mobile",
    version: config.version ?? "1.0.0",
    android: {
      ...config.android,
      // HTTP em IP da rede local é bloqueado por padrão em Android 9+.
      // Em produção, use HTTPS e mantenha o tráfego cleartext desabilitado.
      usesCleartextTraffic: process.env.EXPO_PUBLIC_API_URL?.startsWith("http://") ?? false,
    } as ExpoConfig["android"],
    plugins: [
      ...(config.plugins ?? []),
      ["expo-asset", { assets: ["./assets/models/ecorche/ecorche.meshopt.glb"] }],
      "expo-video",
    ],
    extra: {
      ...config.extra,
      ...(projectId
        ? {
            eas: {
              ...config.extra?.eas,
              projectId,
            },
          }
        : {}),
    },
  };
};
