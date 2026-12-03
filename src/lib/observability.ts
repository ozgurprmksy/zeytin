import crypto from "crypto";
import { ensureSchema, getPool } from "@/lib/db";

interface ParsedSentryDsn {
  envelopeUrl: string;
  publicKey: string;
}

function parseSentryDsn(rawDsn?: string): ParsedSentryDsn | null {
  const dsn = rawDsn?.trim();
  if (!dsn) return null;
  try {
    const u = new URL(dsn);
    const publicKey = u.username;
    const projectId = u.pathname.replace(/^\/+/, "").split("/")[0];
    if (!publicKey || !projectId) return null;
    return {
      envelopeUrl: `${u.protocol}//${u.host}/api/${projectId}/envelope/`,
      publicKey,
    };
  } catch {
    return null;
  }
}

export async function reportErrorEvent(params: {
  source: string;
  message: string;
  stack?: string;
  url?: string;
  severity?: "error" | "warning" | "fatal";
}): Promise<{ forwardedToSentry: boolean }> {
  let forwardedToSentry = false;
  const dsn = parseSentryDsn(
    process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN
  );

  if (dsn) {
    try {
      const eventId = crypto.randomBytes(16).toString("hex");
      const sentAt = new Date().toISOString();
      const header = JSON.stringify({
        event_id: eventId,
        sent_at: sentAt,
        dsn: process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN,
      });
      const itemHeader = JSON.stringify({ type: "event" });
      const payload = JSON.stringify({
        event_id: eventId,
        timestamp: Date.now() / 1000,
        platform: "javascript",
        level: params.severity || "error",
        environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "development",
        release: process.env.VERCEL_GIT_COMMIT_SHA || "ata-kuzey-ege@1.0.0",
        tags: {
          source: params.source,
          app: "ata-kuzey-ege",
        },
        request: params.url ? { url: params.url } : undefined,
        exception: {
          values: [
            {
              type: params.source,
              value: params.message,
            },
          ],
        },
        extra: params.stack ? { stack: params.stack.slice(0, 2000) } : undefined,
      });

      const res = await fetch(dsn.envelopeUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-sentry-envelope",
          "X-Sentry-Auth": `Sentry sentry_version=7, sentry_client=ata-observability/1.0, sentry_key=${dsn.publicKey}`,
        },
        body: `${header}\n${itemHeader}\n${payload}`,
        signal: AbortSignal.timeout(4_000),
      });
      forwardedToSentry = res.ok;
    } catch {
      forwardedToSentry = false;
    }
  }

  try {
    await ensureSchema();
    const pool = getPool();
    await pool.query(
      `
      INSERT INTO error_events (source, message, stack, url, severity, forwarded_to_sentry)
      VALUES ($1, $2, $3, $4, $5, $6)
      `,
      [
        params.source.slice(0, 80),
        params.message.slice(0, 600),
        (params.stack || "").slice(0, 2000),
        (params.url || "").slice(0, 400),
        params.severity || "error",
        forwardedToSentry,
      ]
    );
  } catch {
    // Never throw from error reporter
  }

  return { forwardedToSentry };
}
