"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import clsx from "clsx";
import { createClient } from "@/lib/supabase/client";

type LikeTarget = "plan" | "course";

const TARGET_CONFIG: Record<LikeTarget, { table: string; column: string }> = {
  plan: { table: "plan_likes", column: "plan_id" },
  course: { table: "course_likes", column: "course_id" },
};

export default function LikeButton({
  target = "plan",
  id,
  initialLiked,
  initialCount,
}: {
  target?: LikeTarget;
  id: string;
  initialLiked: boolean;
  initialCount: number;
}) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [pending, setPending] = useState(false);
  const { table, column } = TARGET_CONFIG[target];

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

    if (liked) {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq(column, id)
        .eq("user_id", user.id);
      setPending(false);
      if (!error) {
        setLiked(false);
        setCount((c) => Math.max(0, c - 1));
      }
      return;
    }

    const { error } = await supabase.from(table).insert({ [column]: id, user_id: user.id });
    setPending(false);
    if (!error) {
      setLiked(true);
      setCount((c) => c + 1);
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={pending}
      className={clsx(
        "flex items-center gap-1.5 text-sm font-medium transition disabled:opacity-50",
        liked ? "text-red-500" : "text-gray-400 hover:text-red-400"
      )}
    >
      <Heart size={18} className={liked ? "fill-red-500" : ""} />
      {count.toLocaleString()}
    </button>
  );
}
