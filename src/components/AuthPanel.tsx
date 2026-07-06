"use client";

import { useState } from "react";
import LoginButtons from "./LoginButtons";
import EmailAuthForm from "./EmailAuthForm";

export default function AuthPanel() {
  const [mode, setMode] = useState<"login" | "signup">("login");

  return (
    <div>
      {mode === "login" && (
        <>
          <LoginButtons />
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-brand-200" />
            <span className="text-xs text-brand-900/40">또는 이메일로 계속하기</span>
            <div className="h-px flex-1 bg-brand-200" />
          </div>
        </>
      )}

      <EmailAuthForm mode={mode} onModeChange={setMode} />
    </div>
  );
}
