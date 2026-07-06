import { createClient as createServerClient } from "@supabase/supabase-js";

// Third-party API keys the admin can set/rotate from /admin/settings instead
// of editing .env.local and restarting the server. A DB value always wins;
// the same-named env var is the fallback, so .env.local keeps working until
// an admin overrides it via the UI. Deliberately excludes things that can't
// work this way: NEXT_PUBLIC_* keys (inlined into the client bundle at build
// time, not readable at request time), the Supabase bootstrap keys and
// ADMIN_EMAIL (chicken-and-egg — can't store the keys to this DB inside this
// DB, or gate the settings page with a value the settings page manages), and
// TOUR_API_KEY (only read by an offline script, never by the running app).
export const MANAGED_SETTING_KEYS = [
  "ANTHROPIC_API_KEY",
  "KAKAO_REST_API_KEY",
  "ODSAY_API_KEY",
  "GOOGLE_PLACES_API_KEY",
  "NAVER_CLIENT_ID",
  "NAVER_CLIENT_SECRET",
  "TOSS_SECRET_KEY",
  "TOSS_CLIENT_KEY",
  "CRON_SECRET",
  "OPENWEATHER_API_KEY",
] as const;

export type ManagedSettingKey = (typeof MANAGED_SETTING_KEYS)[number];

export type SettingSource = "db" | "env" | "unset";

function adminClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

export async function getSetting(key: ManagedSettingKey): Promise<string | null> {
  const admin = adminClient();
  const { data } = await admin.from("api_settings").select("value").eq("key", key).maybeSingle();
  const dbValue = data?.value?.trim();
  if (dbValue) return dbValue;
  return process.env[key]?.trim() || null;
}

export async function getAllSettings(): Promise<
  Record<ManagedSettingKey, { value: string | null; source: SettingSource }>
> {
  const admin = adminClient();
  const { data } = await admin
    .from("api_settings")
    .select("key, value")
    .in("key", MANAGED_SETTING_KEYS as unknown as string[]);
  const dbMap = new Map((data ?? []).map((row) => [row.key, row.value]));

  const result = {} as Record<ManagedSettingKey, { value: string | null; source: SettingSource }>;
  for (const key of MANAGED_SETTING_KEYS) {
    const dbValue = dbMap.get(key)?.trim();
    if (dbValue) {
      result[key] = { value: dbValue, source: "db" };
      continue;
    }
    const envValue = process.env[key]?.trim();
    result[key] = envValue ? { value: envValue, source: "env" } : { value: null, source: "unset" };
  }
  return result;
}

export async function setSetting(key: ManagedSettingKey, value: string): Promise<void> {
  const admin = adminClient();
  const { error } = await admin
    .from("api_settings")
    .upsert({ key, value, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}
