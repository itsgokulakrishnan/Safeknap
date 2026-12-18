import { getAuth, getAuthCapabilities } from "@/lib/auth";

type SessionUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
};

export type RequestUserResult =
  | { user: SessionUser }
  | { response: Response };

export async function getRequestUser(request: Request): Promise<RequestUserResult> {
  if (!getAuthCapabilities().ready) {
    return {
      response: managementJson(request, { message: "Authentication is not configured." }, 503),
    };
  }

  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session) {
    return {
      response: managementJson(request, { message: "Sign in to continue." }, 401),
    };
  }

  return {
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      emailVerified: session.user.emailVerified,
    },
  };
}

export function isOwnerApplicationApprover(userId: string): boolean {
  const approverIds = process.env.SAFEKNAP_OWNER_APPROVER_IDS
    ?.split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  return Boolean(approverIds?.includes(userId));
}

export function managementJson(
  request: Request,
  payload: unknown,
  status = 200,
): Response {
  return Response.json(payload, { status, headers: corsHeaders(request) });
}

export function managementOptions(request: Request): Response {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export function errorResponse(
  request: Request,
  error: unknown,
  message: string,
): Response {
  console.error(message, error);
  return managementJson(request, { message }, 500);
}

function corsHeaders(request: Request): Headers {
  const headers = new Headers({ "Cache-Control": "no-store" });
  const origin = request.headers.get("origin");
  const managementOrigin = process.env.MANAGEMENT_APP_ORIGIN?.replace(/\/+$/, "");

  if (origin && managementOrigin && origin === managementOrigin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set("Access-Control-Allow-Headers", "Content-Type");
    headers.set("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS");
    headers.set("Vary", "Origin");
  }

  return headers;
}
