import assert from "node:assert/strict";
import test from "node:test";
import {
  getCorsOrigins,
  getManagementOrigins,
  managementCorsHeaders,
  normalizeOrigin,
  SAFEKNAP_MANAGEMENT_PRODUCTION_ORIGIN,
} from "./management-cors";

test("allows only the exact production Management origin for Management APIs", () => {
  const origins = getManagementOrigins({
    BETTER_AUTH_URL: "https://customer.example",
    MANAGEMENT_APP_ORIGIN: "https://preview.example",
  });
  assert.deepEqual(origins, [
    SAFEKNAP_MANAGEMENT_PRODUCTION_ORIGIN,
    "https://preview.example",
  ]);

  const request = new Request("https://api.example/api/management/v1/context", {
    headers: { Origin: "https://appsafeknap.vercel.app.evil.example" },
  });
  const headers = managementCorsHeaders(request, {
    BETTER_AUTH_URL: "https://customer.example",
  });
  assert.equal(headers.get("Access-Control-Allow-Origin"), null);
});

test("returns credentialed CORS headers for the exact production Management origin", () => {
  const request = new Request("https://api.example/api/management/v1/context", {
    headers: { Origin: SAFEKNAP_MANAGEMENT_PRODUCTION_ORIGIN },
  });
  const headers = managementCorsHeaders(request, {
    BETTER_AUTH_URL: "https://customer.example",
  });

  assert.equal(
    headers.get("Access-Control-Allow-Origin"),
    SAFEKNAP_MANAGEMENT_PRODUCTION_ORIGIN,
  );
  assert.equal(headers.get("Access-Control-Allow-Credentials"), "true");
  assert.match(headers.get("Access-Control-Allow-Methods") ?? "", /GET/);
  assert.match(headers.get("Access-Control-Allow-Headers") ?? "", /X-Organization-Id/);
  assert.equal(headers.get("Access-Control-Allow-Origin"), SAFEKNAP_MANAGEMENT_PRODUCTION_ORIGIN);
});

test("preserves backend/customer origin and rejects wildcard or credential-bearing origins", () => {
  const origins = getCorsOrigins({
    BETTER_AUTH_URL: "https://customer.example/",
  });
  assert.ok(origins.includes("https://customer.example"));
  assert.ok(origins.includes(SAFEKNAP_MANAGEMENT_PRODUCTION_ORIGIN));
  assert.equal(normalizeOrigin("https://example.com/path"), null);
  assert.equal(normalizeOrigin("https://user@example.com"), null);
  assert.equal(normalizeOrigin("*"), null);
});
