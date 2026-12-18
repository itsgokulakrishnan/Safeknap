import { toNextJsHandler } from "better-auth/next-js";
import { getAuth, getAuthCapabilities } from "@/lib/auth";
import { managementOptions } from "@/lib/management-api";

function getHandlers() {
  if (!getAuthCapabilities().ready) return null;
  return toNextJsHandler(getAuth());
}

function withManagementCors(request: Request, response: Response) {
  const origin = request.headers.get("origin");
  const managementOrigin = process.env.MANAGEMENT_APP_ORIGIN?.trim().replace(/\/+$/, "");
  if (!origin || !managementOrigin || origin !== managementOrigin) return response;

  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Access-Control-Allow-Credentials", "true");
  headers.set("Vary", "Origin");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function GET(request: Request) {
  const handlers = getHandlers();
  if (!handlers) {
    return Response.json(
      { message: "Authentication is not configured for this deployment." },
      { status: 503 },
    );
  }
  return withManagementCors(request, await handlers.GET(request));
}

export async function POST(request: Request) {
  const handlers = getHandlers();
  if (!handlers) {
    return Response.json(
      { message: "Authentication is not configured for this deployment." },
      { status: 503 },
    );
  }
  return withManagementCors(request, await handlers.POST(request));
}

export function OPTIONS(request: Request) {
  return managementOptions(request);
}
