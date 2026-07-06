import { createClient as createServerClient } from "@supabase/supabase-js";
import { getSetting } from "@/lib/appSettings";

const TOSS_API = "https://api.tosspayments.com/v1";
const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

function adminClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

async function tossAuthHeader(): Promise<string | null> {
  const secretKey = await getSetting("TOSS_SECRET_KEY");
  if (!secretKey) return null;
  return `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;
}

function newOrderId(): string {
  return `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// Exchanges the authKey Toss redirected back with for a reusable billingKey,
// stores it, and charges the first month immediately. Called from the
// requestBillingAuth successUrl callback route.
export async function issueBillingKeyAndCharge(
  userId: string,
  customerKey: string,
  authKey: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const authHeader = await tossAuthHeader();
  if (!authHeader) return { ok: false, error: "TOSS_SECRET_KEY가 설정되지 않았어요." };

  const issueRes = await fetch(`${TOSS_API}/billing/authorizations/issue`, {
    method: "POST",
    headers: { Authorization: authHeader, "Content-Type": "application/json" },
    body: JSON.stringify({ authKey, customerKey }),
  });
  const issueJson = await issueRes.json();
  if (!issueRes.ok || !issueJson.billingKey) {
    console.error("Toss billing key issue failed:", issueJson);
    return { ok: false, error: issueJson.message ?? "카드 등록에 실패했어요." };
  }

  const admin = adminClient();
  const { data: existing } = await admin
    .from("subscriptions")
    .select("id, plan_amount")
    .eq("user_id", userId)
    .maybeSingle();

  const planAmount = existing?.plan_amount ?? 9900;
  const chargeResult = await chargeBillingKey({
    billingKey: issueJson.billingKey,
    customerKey,
    amount: planAmount,
    orderName: "오늘 어디가 프리미엄 구독 (1개월)",
  });

  const now = new Date();
  const periodEnd = new Date(now.getTime() + MONTH_MS);

  const { data: sub, error: upsertError } = await admin
    .from("subscriptions")
    .upsert(
      {
        user_id: userId,
        customer_key: customerKey,
        billing_key: issueJson.billingKey,
        status: chargeResult.ok ? "active" : "past_due",
        plan_amount: planAmount,
        current_period_start: now.toISOString(),
        current_period_end: chargeResult.ok ? periodEnd.toISOString() : null,
        next_billing_at: chargeResult.ok ? periodEnd.toISOString() : null,
        cancelled_at: null,
        updated_at: now.toISOString(),
      },
      { onConflict: "user_id" }
    )
    .select("id")
    .single();

  if (upsertError || !sub) {
    console.error("subscription upsert failed:", upsertError);
    return { ok: false, error: "구독 정보를 저장하지 못했어요." };
  }

  await admin.from("subscription_payments").insert({
    subscription_id: sub.id,
    toss_payment_key: chargeResult.ok ? chargeResult.paymentKey : null,
    order_id: chargeResult.orderId,
    amount: planAmount,
    status: chargeResult.ok ? "success" : "failed",
    failure_reason: chargeResult.ok ? null : chargeResult.error,
  });

  if (!chargeResult.ok) {
    return { ok: false, error: chargeResult.error };
  }
  return { ok: true };
}

async function chargeBillingKey({
  billingKey,
  customerKey,
  amount,
  orderName,
}: {
  billingKey: string;
  customerKey: string;
  amount: number;
  orderName: string;
}): Promise<{ ok: true; paymentKey: string; orderId: string } | { ok: false; error: string; orderId: string }> {
  const orderId = newOrderId();
  const authHeader = await tossAuthHeader();
  if (!authHeader) return { ok: false, error: "TOSS_SECRET_KEY가 설정되지 않았어요.", orderId };

  try {
    const res = await fetch(`${TOSS_API}/billing/${billingKey}`, {
      method: "POST",
      headers: { Authorization: authHeader, "Content-Type": "application/json" },
      body: JSON.stringify({ customerKey, amount, orderId, orderName }),
    });
    const json = await res.json();
    if (!res.ok || json.status !== "DONE") {
      console.error("Toss billing charge failed:", json);
      return { ok: false, error: json.message ?? "결제에 실패했어요.", orderId };
    }
    return { ok: true, paymentKey: json.paymentKey, orderId };
  } catch (err) {
    console.error("Toss billing charge error:", err);
    return { ok: false, error: String(err), orderId };
  }
}

// Shared by /api/cron/charge-subscriptions (external scheduler, secret-gated)
// and /api/admin/subscriptions/run-billing (manual trigger, admin-gated).
export async function chargeDueSubscriptions(): Promise<{
  charged: number;
  failed: number;
  results: { userId: string; ok: boolean; error?: string }[];
}> {
  const admin = adminClient();
  const { data: due } = await admin
    .from("subscriptions")
    .select("id, user_id, customer_key, billing_key, plan_amount")
    .eq("status", "active")
    .lte("next_billing_at", new Date().toISOString());

  const results: { userId: string; ok: boolean; error?: string }[] = [];
  let charged = 0;
  let failed = 0;

  for (const sub of due ?? []) {
    if (!sub.billing_key) {
      failed++;
      results.push({ userId: sub.user_id, ok: false, error: "billing_key 없음" });
      continue;
    }

    const chargeResult = await chargeBillingKey({
      billingKey: sub.billing_key,
      customerKey: sub.customer_key,
      amount: sub.plan_amount,
      orderName: "오늘 어디가 프리미엄 구독 (정기결제)",
    });

    const now = new Date();
    if (chargeResult.ok) {
      const periodEnd = new Date(now.getTime() + MONTH_MS);
      await admin
        .from("subscriptions")
        .update({
          current_period_start: now.toISOString(),
          current_period_end: periodEnd.toISOString(),
          next_billing_at: periodEnd.toISOString(),
          updated_at: now.toISOString(),
        })
        .eq("id", sub.id);
      charged++;
      results.push({ userId: sub.user_id, ok: true });
    } else {
      await admin
        .from("subscriptions")
        .update({ status: "past_due", updated_at: now.toISOString() })
        .eq("id", sub.id);
      failed++;
      results.push({ userId: sub.user_id, ok: false, error: chargeResult.error });
    }

    await admin.from("subscription_payments").insert({
      subscription_id: sub.id,
      toss_payment_key: chargeResult.ok ? chargeResult.paymentKey : null,
      order_id: chargeResult.orderId,
      amount: sub.plan_amount,
      status: chargeResult.ok ? "success" : "failed",
      failure_reason: chargeResult.ok ? null : chargeResult.error,
    });
  }

  return { charged, failed, results };
}

export async function cancelMySubscription(userId: string): Promise<void> {
  const admin = adminClient();
  await admin
    .from("subscriptions")
    .update({ status: "cancelled", cancelled_at: new Date().toISOString(), next_billing_at: null })
    .eq("user_id", userId);
}
