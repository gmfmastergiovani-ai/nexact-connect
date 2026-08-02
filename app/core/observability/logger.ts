import type { LogLevel } from "@/app/core/config";
import { getConfig } from "@/app/core/config";

type LogContext = Readonly<Record<string, unknown>>;

const PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function redact(context: LogContext): LogContext {
  const blocked = /token|secret|password|authorization|cookie/i;
  return Object.fromEntries(
    Object.entries(context).map(([key, value]) => [
      key,
      blocked.test(key) ? "[REDACTED]" : value,
    ]),
  );
}

export function log(
  level: LogLevel,
  message: string,
  context: LogContext = {},
): void {
  const config = getConfig();
  if (PRIORITY[level] < PRIORITY[config.logLevel]) return;

  const entry = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    service: config.appName,
    environment: config.environment,
    message,
    ...redact(context),
  });

  if (level === "error") console.error(entry);
  else if (level === "warn") console.warn(entry);
  else console.log(entry);
}

