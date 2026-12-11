"use client";

import { useCallback, useEffect, useState } from "react";

export interface ProviderHealth {
  mode?: "local" | "hosted";
  status: "ready" | "unreachable" | "model-missing" | "mock" | "unchecked" | "disabled" | "misconfigured" | "loading";
  /** Context window Ollama allocated, known only while the model is loaded. */
  contextLength?: number;
  contextWarning?: boolean;
  provider?: {
    id: string;
    label: string;
    host: string;
    modelId: string;
    isMock: boolean;
    capabilities: { streaming: boolean; tools: boolean; vision: boolean };
  };
}

/** Polls /api/health on mount and whenever the window regains focus. */
export function useProviderStatus() {
  const [health, setHealth] = useState<ProviderHealth>({ status: "loading" });

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const body = (await res.json()) as ProviderHealth;
      setHealth(body.status ? body : { status: "misconfigured" });
    } catch {
      setHealth({ status: "unreachable" });
    }
  }, []);

  useEffect(() => {
    const initial = setTimeout(refresh, 0);
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(initial);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);

  return { health, refresh };
}
