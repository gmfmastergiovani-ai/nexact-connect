export const CONVERSATION_SYNC_INTERVAL_MS = 1_000;

export interface RealtimeTransport {
  start(onTick: () => void): () => void;
}

export class AdaptivePollingTransport implements RealtimeTransport {
  constructor(private readonly intervalMs = CONVERSATION_SYNC_INTERVAL_MS) {}
  start(onTick: () => void) {
    const timer = setInterval(onTick, this.intervalMs);
    return () => clearInterval(timer);
  }
}
