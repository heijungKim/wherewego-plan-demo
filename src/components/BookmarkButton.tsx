"use client";

import { useState } from "react";
import { Bookmark } from "lucide-react";
import clsx from "clsx";
import { createClient } from "@/lib/supabase/client";

export default function BookmarkButton({
  planId,
  initialBookmarked,
}: {
  planId: string;
  initialBookmarked: boolean;
}) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [pending, setPending] = useState(false);

  async function toggle() {
    if (pending) return;
    setPending(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setPending(false);
      return;
    }

    if (bookmarked) {
      const { error } = await supabase
        .from("plan_bookmarks")
        .delete()
        .eq("plan_id", planId)
        .eq("user_id", user.id);
      setPending(false);
      if (!error) setBookmarked(false);
      return;
    }

    const { error } = await supabase.from("plan_bookmarks").insert({ plan_id: planId, user_id: user.id });
    setPending(false);
    if (!error) setBookmarked(true);
  }

  return (
    <button
      onClick={toggle}
      disabled={pending}
      aria-label={bookmarked ? "북마크 해제" : "북마크 저장"}
      title={bookmarked ? "북마크 해제" : "나중에 갈 곳으로 저장"}
      className={clsx(
        "flex items-center gap-1.5 text-sm font-medium transition disabled:opacity-50",
        bookmarked ? "text-brand-600" : "text-gray-400 hover:text-brand-500"
      )}
    >
      <Bookmark size={18} className={bookmarked ? "fill-brand-600" : ""} />
    </button>
  );
}
