export type CmsActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

export function okResult(message: string): CmsActionResult {
  return { ok: true, message };
}

export function errorResult(error: string): CmsActionResult {
  return { ok: false, error };
}

export function toErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }
  return fallback;
}
