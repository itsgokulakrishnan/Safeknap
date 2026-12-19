export const SAFEKNAP_MANAGEMENT_PRODUCTION_ORIGIN =
  "https://appsafeknap.vercel.app";

export type CorsEnvironment = {
  [key: string]: string | undefined;
  BETTER_AUTH_URL?: string;
  MANAGEMENT_APP_ORIGIN?: string;
};

export function normalizeOrigin(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    if (
      (url.protocol !== "https:" && url.protocol !== "http:") ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== "/"
    ) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

export function getManagementOrigins(
  environment: CorsEnvironment = process.env,
): string[] {
  const origins = new Set([SAFEKNAP_MANAGEMENT_PRODUCTION_ORIGIN]);
  for (const value of (environment.MANAGEMENT_APP_ORIGIN ?? "").split(",")) {
    const origin = normalizeOrigin(value);
    if (origin) origins.add(origin);
  }
  return [...origins];
}

export function getCorsOrigins(
  environment: CorsEnvironment = process.env,
): string[] {
  const origins = new Set(getManagementOrigins(environment));
  const backendOrigin = normalizeOrigin(environment.BETTER_AUTH_URL);
  if (backendOrigin) origins.add(backendOrigin);
  return [...origins];
}

export function managementCorsHeaders(
  request: Request,
  environment: CorsEnvironment = process.env,
): Headers {
  const headers = new Headers({ "Cache-Control": "no-store" });
  const origin = normalizeOrigin(request.headers.get("origin") ?? undefined);
  if (origin && getCorsOrigins(environment).includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set(
      "Access-Control-Allow-Headers",
      "Content-Type, X-Organization-Id, Idempotency-Key",
    );
    headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    headers.set("Vary", "Origin");
  }
  return headers;
}
