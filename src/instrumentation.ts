import type { Instrumentation } from "next";

export async function register() {
  // Server instrumentation initialized
}

export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request
) => {
  try {
    const errorObj = err instanceof Error ? err : new Error(String(err));

    if (process.env.NEXT_RUNTIME === "nodejs") {
      const { reportErrorEvent } = await import("@/lib/observability");
      await reportErrorEvent({
        source: "next-server-request",
        message: errorObj.message || "Unhandled Next.js server error",
        stack: errorObj.stack,
        url: request.path,
        severity: "error",
      });
    }
  } catch {
    // Never break request lifecycle
  }
};
