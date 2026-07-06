import { createClient as createServerClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getSetting } from "@/lib/appSettings";

export type SubscriptionStatus = "inactive" | "active" | "past_due" | "cancelled";

// Deliberately excludes billing_key — this is the only shape ever sent to
// the client. Fetched with the service role (subscriptions has no grant to
// authenticated at all, see the migration) and returned sanitized.
export interface SubscriptionView {
  status: SubscriptionStatus;
  planAmount: number;
  currentPeriodEnd: string | null;
  nextBillingAt: string | null;
  cancelledAt: string | null;
}

export interface AdminSubscriptionRow extends SubscriptionView {
  userId: string;
  email: string | null;
  customerKey: string;
}

function adminClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

function toView(row: any): SubscriptionView {
  return {
    status: row.status,
    planAmount: row.plan_amount,
    currentPeriodEnd: row.current_period_end,
    nextBillingAt: row.next_billing_at,
    cancelledAt: row.cancelled_at,
  };
}

export async function getMySubscription(): Promise<SubscriptionView | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const admin = adminClient();
  const { data } = await admin
    .from("subscriptions")
    .select("status, plan_amount, current_period_end, next_billing_at, cancelled_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!data) return null;
  return toView(data);
}

// Used to gate the AI 여행 코스 생성기 feature.
export async function isMySubscriptionActive(): Promise<boolean> {
  const view = await getMySubscription();
  return view?.status === "active";
}

// 권한은 무료 사용자 / 유료 사용자 / 관리자 세 단계로 나뉜다. 프리미엄 전용
// 기능(AI 코스생성기, 여행 진행 모드 등)은 결제 여부와 상관없이 관리자도
// 항상 쓸 수 있어야 하므로, 구독 게이트를 거는 모든 곳에서 이 함수를 쓴다
// (isMySubscriptionActive만 쓰면 관리자도 막힘).
export async function hasPremiumAccess(): Promise<boolean> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user?.email && user.email === process.env.ADMIN_EMAIL) return true;
  return isMySubscriptionActive();
}

export async function getAllSubscriptionsForAdmin(): Promise<AdminSubscriptionRow[]> {
  const admin = adminClient();
  const { data: subs } = await admin
    .from("subscriptions")
    .select("user_id, customer_key, status, plan_amount, current_period_end, next_billing_at, cancelled_at")
    .order("created_at", { ascending: false });

  if (!subs || subs.length === 0) return [];

  // auth.users isn't exposed over PostgREST — use the admin auth API to
  // resolve emails instead of a direct table query.
  const { data: usersPage } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const emailByUserId = new Map((usersPage?.users ?? []).map((u) => [u.id, u.email ?? null]));

  return subs.map((row) => ({
    ...toView(row),
    userId: row.user_id,
    customerKey: row.customer_key,
    email: emailByUserId.get(row.user_id) ?? null,
  }));
}

// Server-side helper for the /subscribe page — the Toss client key isn't
// secret, but is managed through the same admin settings store for
// consistency, so it has to be read server-side and handed to the client
// component rather than inlined as NEXT_PUBLIC_.
export async function getTossClientKey(): Promise<string | null> {
  return getSetting("TOSS_CLIENT_KEY");
}
