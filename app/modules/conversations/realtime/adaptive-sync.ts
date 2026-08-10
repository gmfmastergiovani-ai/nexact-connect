export const CONVERSATION_SYNC_INTERVAL_MS = 1_000;

export interface RealtimeTransport {
  start(onTick: () => void | Promise<void>): () => void;
}

export class AdaptivePollingTransport implements RealtimeTransport {
  constructor(private readonly intervalMs = CONVERSATION_SYNC_INTERVAL_MS) {}
  start(onTick: () => void | Promise<void>) {
    let running = false;
    const tick = async () => {
      if (running || (typeof document !== "undefined" && document.visibilityState !== "visible")) return;
      running = true;
      try { await onTick(); } finally { running = false; }
    };
    const onVisibility = () => { if (document.visibilityState === "visible") void tick(); };
    const timer = setInterval(() => void tick(), this.intervalMs);
    document.addEventListener("visibilitychange", onVisibility);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", onVisibility); };
  }
}
