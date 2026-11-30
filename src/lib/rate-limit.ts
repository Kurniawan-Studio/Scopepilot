import { createAdminClient } from "@/lib/supabase/server";

type RateLimitOptions = {
  limit: number;
  windowMs: number;
};

// Single-instance fallback for local development when the service role key or
// the SQL function has not been configured yet. Production uses the database
// function so the limit is shared across serverless instances.
const localBuckets = new Map<string, number[]>();

function checkLocal(key: string, { limit, windowMs }: RateLimitOptions) {
  const now = Date.now();
  const timestamps = (localBuckets.get(key) ?? []).filter(
    (timestamp) => now - timestamp < windowMs,
  );

  if (timestamps.length >= limit) {
    localBuckets.set(key, timestamps);
    return false;
  }

  timestamps.push(now);
  localBuckets.set(key, timestamps);
  return true;
}

export async function enforceRateLimit(
  key: string,
  options: RateLimitOptions,
): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("check_rate_limit", {
      p_key: key,
      p_limit: options.limit,
      p_window_seconds: Math.ceil(options.windowMs / 1000),
    });

    if (!error && typeof data === "boolean") return data;
  } catch {
    // Fall through to the in-process limiter.
  }

  return checkLocal(key, options);
}

export async function clientKey(
  headersList: Headers,
  scope: string,
): Promise<string> {
  const forwarded = headersList.get("x-forwarded-for")?.split(",")[0]?.trim();
  const real = headersList.get("x-real-ip")?.trim();
  const ip = forwarded || real || "local";
  return `${scope}:${ip}`;
}
