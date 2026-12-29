import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, problemText } from "@/lib/api/http";
import { saveBrief } from "@/lib/api/orders";
import type { Brief, Order } from "@/lib/api/types";

const PAUSE = 900, RETRY = 8000;
export type Saving = { state: "idle" | "saving" | "saved" | "failed"; at?: string; problem?: string };
/** Keeps the form on the server while the customer types. One save at a time, always the newest answers, and again after a lost connection. */
export function useBriefSaver(order: Order) {
  const version = useRef(order.briefVersion), waiting = useRef<Brief | null>(null), busy = useRef<Promise<boolean> | null>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [saving, setSaving] = useState<Saving>({ state: "idle", at: order.brief.savedAt });
  /** True when everything typed so far is on the server. */
  const flush = useCallback((last = false): Promise<boolean> => {
    clearTimeout(timer.current);
    const run = async () => {
      while (waiting.current) {
        const next = waiting.current; waiting.current = null;
        try { const saved = await saveBrief(version.current, next, last); version.current = saved.version; if (!waiting.current) setSaving({ state: "saved", at: saved.savedAt ?? undefined }); }
        catch (e) {
          waiting.current ??= next; setSaving((s) => ({ ...s, state: "failed", problem: problemText(e) }));
          if (e instanceof ApiError && (e.status === 0 || e.status >= 500 || e.status === 429)) timer.current = setTimeout(() => void again.current?.(), RETRY);
          return false;
        }
      }
      return true;
    };
    busy.current ??= run().finally(() => { busy.current = null; });
    return busy.current;
  }, []);
  const again = useRef<(() => Promise<boolean>) | null>(null);
  useEffect(() => { again.current = flush; }, [flush]);
  const save = useCallback((brief: Brief) => { waiting.current = brief; setSaving((s) => ({ ...s, state: "saving" })); clearTimeout(timer.current); timer.current = setTimeout(() => void flush(), PAUSE); }, [flush]);
  useEffect(() => { const leave = () => void flush(true); addEventListener("pagehide", leave); return () => { removeEventListener("pagehide", leave); leave(); }; }, [flush]);
  return { save, flush, saving, version };
}
