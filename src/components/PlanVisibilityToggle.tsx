"use client";

import { useState } from "react";
import clsx from "clsx";
import { createClient } from "@/lib/supabase/client";

export default function PlanVisibilityToggle({
  planId,
  initialPublic,
}: {
  planId: string;
  initialPublic: boolean;
}) {
  const [isPublic, setIsPublic] = useState(initialPublic);
  const [pending, setPending] = useState(false);

  async function toggle() {
    setPending(true);
    const supabase = createClient();
    const { error } = await supabase.from("plans").update({ is_public: !isPublic }).eq("id", planId);
    setPending(false);
    if (!error) setIsPublic((v) => !v);
  }

  return (
    <button
      onClick={toggle}
      disabled={pending}
      className={clsx(
        "rounded-full px-3 py-1 text-xs font-medium transition disabled:opacity-50",
        isPublic ? "bg-brand-600 text-white" : "bg-brand-100 text-brand-700"
      )}
    >
      {isPublic ? "공개중" : "비공개"}
    </button>
  );
}
