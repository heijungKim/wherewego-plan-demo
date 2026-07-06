import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { issueBillingKeyAndCharge } from "@/lib/subscriptionBilling";

// Toss redirects the browser here after requestBillingAuth succeeds, with
// ?authKey=...&customerKey=... as query params (see the SDK call in
// src/components/SubscribeButton.tsx). This is a browser redirect target,
// not a JSON API — it always ends by redirecting somewhere.
export async function GET(request: NextRequest) {
  const authKey = request.nextUrl.searchParams.get("authKey");
  const customerKey = request.nextUrl.searchParams.get("customerKey");

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  // customerKey must belong to the currently signed-in user — otherwise
  // anyone could replay another user's redirect and attach a card to them.
  if (!authKey || !customerKey || customerKey !== user.id) {
    return NextResponse.redirect(new URL("/subscribe?error=invalid_callback", request.url));
  }

  const result = await issueBillingKeyAndCharge(user.id, customerKey, authKey);
  if (!result.ok) {
    return NextResponse.redirect(
      new URL(`/subscribe?error=${encodeURIComponent(result.error)}`, request.url)
    );
  }

  return NextResponse.redirect(new URL("/subscribe?success=1", request.url));
}
