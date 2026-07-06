"use client";

import { Check, X } from "lucide-react";
import { checkPassword } from "@/lib/password";

const BAR_COLOR: Record<string, string> = {
  약함: "bg-red-400",
  보통: "bg-yellow-400",
  강함: "bg-green-500",
};

const TEXT_COLOR: Record<string, string> = {
  약함: "text-red-500",
  보통: "text-yellow-600",
  강함: "text-green-600",
};

function Requirement({ met, label }: { met: boolean; label: string }) {
  return (
    <li className={`flex items-center gap-1 ${met ? "text-green-600" : "text-brand-900/40"}`}>
      {met ? <Check size={12} /> : <X size={12} />}
      {label}
    </li>
  );
}

export default function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) return null;
  const check = checkPassword(password);

  return (
    <div className="rounded-lg bg-brand-50/60 p-3">
      <div className="mb-2 flex items-center gap-2">
        <div className="flex h-1.5 flex-1 gap-1">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-full flex-1 rounded-full transition-colors ${
                i < check.score ? BAR_COLOR[check.label] : "bg-brand-200"
              }`}
            />
          ))}
        </div>
        <span className={`text-xs font-medium ${TEXT_COLOR[check.label]}`}>{check.label}</span>
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
        <Requirement met={check.minLength} label="8자 이상" />
        <Requirement met={check.hasLetter} label="영문 포함" />
        <Requirement met={check.hasNumber} label="숫자 포함" />
        <Requirement met={check.hasSpecial} label="특수문자 포함 (선택)" />
      </ul>
    </div>
  );
}
