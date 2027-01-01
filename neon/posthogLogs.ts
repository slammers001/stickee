// Dedicated PostHog Logs exporter for the Neon functions. Only lines emitted through
// `logPostHog` are sent; console output is not forwarded.
import { SeverityNumber, type Logger } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";

const createLogger = (): Logger | null => {
  const token = process.env.VITE_POSTHOG_API_KEY;
  const host = process.env.VITE_POSTHOG_HOST;

  if (!token || !host) {
    if (process.env.NODE_ENV !== "production") {
      const missing = token ? "VITE_POSTHOG_HOST" : "VITE_POSTHOG_API_KEY";
      console.warn(
        `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`,
      );
    }
    return null;
  }

  try {
    const provider = new LoggerProvider({
      resource: resourceFromAttributes({ "service.name": "stickee-neon-functions" }),
      processors: [
        new BatchLogRecordProcessor({
          exporter: new OTLPLogExporter({
            url: `${host.replace(/\/$/, "")}/i/v1/logs`,
            headers: { Authorization: `Bearer ${token}` },
          }),
          scheduledDelayMillis: 1000,
        }),
      ],
    });

    // Flush buffered lines on shutdown, then let the signal terminate the process.
    process.once("SIGTERM", () => {
      const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
      void Promise.race([provider.shutdown(), timeout])
        .catch(() => {})
        .finally(() => process.kill(process.pid, "SIGTERM"));
    });

    return provider.getLogger("stickee-posthog");
  } catch (error) {
    console.warn("Unable to set up PostHog log export:", error);
    return null;
  }
};

const logger = createLogger();

/** Never pass secrets, tokens, object keys, request bodies or user data here. */
export const logPostHog = (
  level: "info" | "warn" | "error",
  body: string,
  attributes: Record<string, string | number> = {},
) => {
  const severityNumber = {
    info: SeverityNumber.INFO,
    warn: SeverityNumber.WARN,
    error: SeverityNumber.ERROR,
  }[level];
  logger?.emit({ severityNumber, severityText: level, body, attributes });
};
