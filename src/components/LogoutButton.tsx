"use client";

import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LogoutButton() {
  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.assign("/login");
  }

  return (
    <button
      onClick={handleLogout}
      aria-label="로그아웃"
      title="로그아웃"
      className="flex h-10 w-10 items-center justify-center rounded-full text-brand-700 transition hover:bg-brand-100"
    >
      <LogOut size={20} />
    </button>
  );
}
