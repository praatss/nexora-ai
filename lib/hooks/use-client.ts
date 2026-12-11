"use client";

import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** True only after hydration in the browser. */
export function useIsClient() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
