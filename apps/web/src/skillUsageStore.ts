import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import * as Schema from "effect/Schema";
import { scopedProjectKey } from "@t3tools/client-runtime/environment";
import type { ScopedProjectRef } from "@t3tools/contracts";

export function skillMentions(prompt: string) {
  return [...prompt.matchAll(/(?:^|\s)\$([a-zA-Z0-9][a-zA-Z0-9:_-]*)/g)].flatMap((match) =>
    match[1] ? [match[1]] : [],
  );
}

type SkillCounts = Record<string, Record<string, number>>;
interface SkillUsageState {
  counts: SkillCounts;
  record: (project: ScopedProjectRef, prompt: string) => void;
}
const STORAGE_KEY = "nebula:skill-usage:v1";
const decodeSaved = Schema.decodeUnknownOption(
  Schema.Struct({
    counts: Schema.Record(Schema.String, Schema.Record(Schema.String, Schema.Number)),
  }),
);

// Counted at send time so the new-chat screen never has to load past conversations to rank skills.
export const useSkillUsageStore = create<SkillUsageState>()(
  persist(
    (set) => ({
      counts: {},
      record: (project, prompt) => {
        const names = skillMentions(prompt);
        if (names.length === 0) return;
        set((state) => {
          const key = scopedProjectKey(project);
          const next = { ...state.counts[key] };
          for (const name of names) next[name] = (next[name] ?? 0) + 1;
          return { counts: { ...state.counts, [key]: next } };
        });
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => {
        if (!globalThis.localStorage) throw new Error("Local storage unavailable");
        return globalThis.localStorage;
      }),
      partialize: ({ counts }) => ({ counts }),
      merge: (saved, current) => {
        const decoded = decodeSaved(saved);
        return decoded._tag === "Some" ? { ...current, ...decoded.value } : current;
      },
    },
  ),
);
if (typeof window !== "undefined")
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY || event.key === null)
      void useSkillUsageStore.persist.rehydrate();
  });
