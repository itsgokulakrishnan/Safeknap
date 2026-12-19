import { toNextJsHandler } from "better-auth/next-js";
import { getAuth, getAuthCapabilities } from "@/lib/auth";
import { managementOptions } from "@/lib/management-api";
import { managementCorsHeaders } from "@/lib/management-cors";

function getHandlers() {
  if (!getAuthCapabilities().ready) return null;
  return toNextJsHandler(getAuth());
}

function withManagementCors(request: Request, response: Response) {
  const headers = managementCorsHeaders(request);
  if (!headers.has("Access-Control-Allow-Origin")) return response;

  const mergedHeaders = new Headers(response.headers);
  for (const [key, value] of headers) mergedHeaders.set(key, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: mergedHeaders,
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
