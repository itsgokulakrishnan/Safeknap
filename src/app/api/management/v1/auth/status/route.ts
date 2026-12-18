import {
  managementJson,
  managementOptions,
  requireManagementOrigin,
} from "@/lib/management-api";
import { getAuthCapabilities } from "@/lib/auth";

export async function GET(request: Request) {
  const originResponse = requireManagementOrigin(request);
  if (originResponse) return originResponse;

  return managementJson(request, getAuthCapabilities());
}

export function OPTIONS(request: Request) {
  return managementOptions(request);
}
