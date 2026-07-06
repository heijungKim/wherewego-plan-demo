"use client";

import { useState } from "react";
import clsx from "clsx";
import { Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { checkPassword } from "@/lib/password";
import { translateAuthError } from "@/lib/authErrors";
import PasswordStrengthMeter from "./PasswordStrengthMeter";
import BirthDateSelect from "./BirthDateSelect";
import type { Gender } from "@/types";

type Mode = "login" | "signup";

const GENDERS: Gender[] = ["남성", "여성"];
const PHONE_PATTERN = /^01[0-9]-?\d{3,4}-?\d{4}$/;

const inputClass =
  "w-full rounded-xl border border-brand-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-1 focus:ring-brand-500";
const passwordInputClass = `${inputClass} pr-11`;
const eyeButtonClass =
  "absolute right-3 top-1/2 -translate-y-1/2 text-brand-900/40 transition hover:text-brand-700";

export default function EmailAuthForm({
  mode,
  onModeChange,
}: {
  mode: Mode;
  onModeChange: (mode: Mode) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<Gender>("남성");
  const [phone, setPhone] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const passwordMismatch =
    mode === "signup" && confirmPassword.length > 0 && password !== confirmPassword;

  function switchMode(next: Mode) {
    onModeChange(next);
    setError(null);
    setNotice(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (mode === "signup" && !checkPassword(password).isValid) {
      setError("비밀번호는 8자 이상이면서 영문과 숫자를 포함해야 해요.");
      return;
    }
    if (mode === "login" && password.length < 1) {
      setError("비밀번호를 입력해주세요.");
      return;
    }

    const supabase = createClient();

    if (mode === "signup") {
      if (password !== confirmPassword) {
        setError("비밀번호가 일치하지 않아요.");
        return;
      }
      if (!name.trim()) {
        setError("이름을 입력해주세요.");
        return;
      }
      if (!birthDate) {
        setError("생년월일을 입력해주세요.");
        return;
      }
      if (!PHONE_PATTERN.test(phone)) {
        setError("연락처 형식을 확인해주세요. (예: 010-1234-5678)");
        return;
      }

      setLoading(true);
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name, birth_date: birthDate, gender, phone },
        },
      });

      if (signUpError) {
        setLoading(false);
        setError(translateAuthError(signUpError.message));
        return;
      }

      if (data.session && data.user) {
        const { error: profileError } = await supabase.from("profiles").insert({
          id: data.user.id,
          name,
          birth_date: birthDate,
          gender,
          phone,
        });
        setLoading(false);

        if (profileError) {
          setError(profileError.message);
          return;
        }
        window.location.assign("/home");
        return;
      }

      setLoading(false);
      setNotice("가입 확인 메일을 보냈어요. 메일함을 확인해주세요.");
      return;
    }

    setLoading(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);

    if (signInError) {
      setError(translateAuthError(signInError.message));
      return;
    }
    window.location.assign("/home");
  }

  return (
    <div className="w-full">
      <div className="mb-4 flex rounded-xl bg-brand-100 p-1 text-sm font-medium">
        <button
          type="button"
          onClick={() => switchMode("login")}
          className={clsx(
            "flex-1 rounded-lg py-2 transition",
            mode === "login" ? "bg-white text-brand-800 shadow-sm" : "text-brand-900/50"
          )}
        >
          로그인
        </button>
        <button
          type="button"
          onClick={() => switchMode("signup")}
          className={clsx(
            "flex-1 rounded-lg py-2 transition",
            mode === "signup" ? "bg-white text-brand-800 shadow-sm" : "text-brand-900/50"
          )}
        >
          회원가입
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex max-h-[50vh] flex-col gap-3 overflow-y-auto pr-1">
        <input
          type="email"
          required
          placeholder="이메일"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
        />
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            required
            placeholder={mode === "signup" ? "비밀번호 (8자 이상, 영문+숫자 포함)" : "비밀번호"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={passwordInputClass}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 표시"}
            className={eyeButtonClass}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {mode === "signup" && <PasswordStrengthMeter password={password} />}

        {mode === "signup" && (
          <>
            <div>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  placeholder="비밀번호 확인"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={passwordInputClass}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={showConfirmPassword ? "비밀번호 숨기기" : "비밀번호 표시"}
                  className={eyeButtonClass}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {passwordMismatch && (
                <p className="mt-1 text-xs text-red-500">비밀번호가 일치하지 않아요.</p>
              )}
            </div>
            <input
              type="text"
              required
              placeholder="이름"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
            <div>
              <label className="mb-1 block text-xs text-brand-900/50">생년월일</label>
              <BirthDateSelect value={birthDate} onChange={setBirthDate} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-brand-900/50">성별</label>
              <div className="flex gap-2">
                {GENDERS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={clsx(
                      "flex-1 rounded-xl border py-2 text-sm transition",
                      gender === g
                        ? "border-brand-500 bg-brand-50 text-brand-700"
                        : "border-brand-200 text-brand-900/50"
                    )}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <input
                type="tel"
                required
                placeholder="연락처 (예: 010-1234-5678)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputClass}
              />
              <p className="mt-1 text-xs text-brand-900/40">
                * 휴대폰 본인인증(SMS)은 아직 연동 전이라 형식만 확인해요.
              </p>
            </div>
          </>
        )}

        {error && <p className="text-sm text-red-500">{error}</p>}
        {notice && <p className="text-sm text-brand-600">{notice}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-1 w-full rounded-xl bg-brand-600 py-3 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {loading ? "처리 중..." : mode === "signup" ? "이메일로 가입하기" : "이메일로 로그인"}
        </button>
      </form>
    </div>
  );
}
