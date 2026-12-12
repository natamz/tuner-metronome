import { vi } from "vitest";

// Node には localStorage がないので、必要な分だけを持つ偽物に置き換える。保存されている値を返す
export function stubLocalStorage(items: Record<string, string> = {}): Map<string, string> {
  const stored = new Map(Object.entries(items));
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
  });
  return stored;
}
