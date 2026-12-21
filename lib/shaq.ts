import "server-only";

/**
 * ShaQ Express partner API client (https://public-api.shaqexpress.com).
 * Auth: POST /auth/login gives a bearer token valid for 7 days. It is kept in memory and refreshed
 * on demand (and once more after a 401). Server-side only: never expose these credentials.
 */

export class ShaqError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ShaqError";
  }
}

export interface ShaqConfig {
  baseUrl: string;
  identifier: string;
  secret: string;
  /** Where ShaQ collects parcels from (our warehouse / shop address). */
  sourceAddress: string;
}

export function shaqConfig(): ShaqConfig | null {
  // ShaQ's own onboarding names (SHAQ_BASE_URL, SHAQ_SECRET_KEY) are accepted as well as ours.
  const baseUrl = (process.env.SHAQ_API_URL ?? process.env.SHAQ_BASE_URL)?.trim().replace(/\/+$/, "");
  const identifier = process.env.SHAQ_IDENTIFIER?.trim();
  const secret = (process.env.SHAQ_SECRET ?? process.env.SHAQ_SECRET_KEY)?.trim();
  const sourceAddress = process.env.SHAQ_SOURCE_ADDRESS?.trim();
  if (!baseUrl || !/^https:\/\//.test(baseUrl) || !identifier || !secret || !sourceAddress) return null;
  return { baseUrl, identifier, secret, sourceAddress };
}

let cached: { token: string; at: number } | null = null;
const TOKEN_MAX_AGE_MS = 6 * 24 * 60 * 60 * 1000; // they last 7 days; renew a day early

async function call(cfg: ShaqConfig, method: string, path: string, body?: unknown, token?: string): Promise<{ status: number; json: unknown }> {
  let res: Response;
  try {
    res = await fetch(`${cfg.baseUrl}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : null),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new ShaqError(502, "Could not reach ShaQ Express");
  }
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

/** ShaQ answers {message} for most errors, but {errors:[{message, field}]} for validation failures (e.g. a repeated partner_ref). */
const messageOf = (json: unknown, fallback: string) => {
  const j = json as { message?: unknown; errors?: { message?: unknown; field?: unknown }[] } | null;
  if (typeof j?.message === "string" && j.message) return j.message;
  const first = Array.isArray(j?.errors) ? j.errors[0] : null;
  if (typeof first?.message === "string" && first.message) return typeof first.field === "string" ? `${first.field}: ${first.message}` : first.message;
  return fallback;
};

async function login(cfg: ShaqConfig): Promise<string> {
  const { status, json } = await call(cfg, "POST", "/auth/login", { identifier: cfg.identifier, secret: cfg.secret });
  const token = (json as { data?: { token?: unknown } } | null)?.data?.token;
  if (status !== 200 || typeof token !== "string") throw new ShaqError(status, messageOf(json, "ShaQ Express login failed"));
  cached = { token, at: Date.now() };
  return token;
}

/** Authenticated request. Retries once with a fresh token when the cached one was rejected. */
async function authed(cfg: ShaqConfig, method: string, path: string, body?: unknown): Promise<unknown> {
  let token = cached && Date.now() - cached.at < TOKEN_MAX_AGE_MS ? cached.token : await login(cfg);
  let r = await call(cfg, method, path, body, token);
  if (r.status === 401) {
    token = await login(cfg);
    r = await call(cfg, method, path, body, token);
  }
  if (r.status < 200 || r.status >= 300) throw new ShaqError(r.status, messageOf(r.json, `ShaQ Express responded ${r.status}`));
  return (r.json as { data?: unknown } | null)?.data;
}

export interface ShaqPackageInput {
  partner_ref: string;
  customer_name: string;
  customer_phone_1: string;
  customer_phone_2?: string;
  source_address_line_1: string;
  destination_region: string;
  destination_city: string;
  destination_address_line_1: string;
  destination_address_line_2?: string;
  landmark?: string;
  description: string;
  units: number;
  type: "parcel" | "box";
  handling: "normal" | "fragile";
  special_instructions?: string;
  value: number;
  /**
   * Never send amount_to_collect: this account collects payment itself (paymentCollector "partner", parcels are PAID),
   * and ShaQ rejects the field with a 422 even when it is 0 (checked against UAT).
   */
  items: { name: string; quantity: number }[];
}

export interface ShaqPackage {
  partnerRef: string;
  trackingNumber: string;
  status: string;
  trackingUrl: string | null;
}

function toPackage(data: unknown): ShaqPackage {
  const d = data as { partnerRef?: unknown; trackingNumber?: unknown; status?: unknown; trackingUrl?: unknown } | null;
  if (!d || typeof d.trackingNumber !== "string" || typeof d.partnerRef !== "string") throw new ShaqError(502, "Unexpected answer from ShaQ Express");
  return {
    partnerRef: d.partnerRef,
    trackingNumber: d.trackingNumber,
    status: typeof d.status === "string" ? d.status : "pending",
    trackingUrl: typeof d.trackingUrl === "string" && /^https:\/\//.test(d.trackingUrl) ? d.trackingUrl : null,
  };
}

export async function createPackage(cfg: ShaqConfig, input: ShaqPackageInput): Promise<ShaqPackage> {
  return toPackage(await authed(cfg, "POST", "/packages", input));
}

export async function getPackage(cfg: ShaqConfig, partnerRef: string): Promise<ShaqPackage> {
  return toPackage(await authed(cfg, "GET", `/packages/${encodeURIComponent(partnerRef)}`));
}
