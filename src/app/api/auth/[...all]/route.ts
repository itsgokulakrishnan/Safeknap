import { toNextJsHandler } from "better-auth/next-js";
import { getAuth, getAuthCapabilities } from "@/lib/auth";

function getHandlers() {
  if (!getAuthCapabilities().ready) return null;
  return toNextJsHandler(getAuth());
}

export async function GET(request: Request) {
  const handlers = getHandlers();
  if (!handlers) {
    return Response.json(
      { message: "Authentication is not configured for this deployment." },
      { status: 503 },
    );
  }
  return handlers.GET(request);
}

export async function POST(request: Request) {
  const handlers = getHandlers();
  if (!handlers) {
    return Response.json(
      { message: "Authentication is not configured for this deployment." },
      { status: 503 },
    );
  }
  return handlers.POST(request);
}
