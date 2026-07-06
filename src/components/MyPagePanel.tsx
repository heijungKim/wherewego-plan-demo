"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { checkPassword } from "@/lib/password";
import { translateAuthError } from "@/lib/authErrors";
import PasswordStrengthMeter from "./PasswordStrengthMeter";
import BirthDateSelect from "./BirthDateSelect";
import type { SubscriptionView } from "@/lib/subscription";
import type { Gender, Profile } from "@/types";

const SUBSCRIPTION_STATUS_LABEL: Record<SubscriptionView["status"], string> = {
  inactive: "구독 안 함",
  active: "구독중",
  past_due: "결제 실패 — 확인이 필요해요",
  cancelled: "해지됨",
};

const GENDERS: Gender[] = ["남성", "여성"];

const inputClass =
  "w-full rounded-xl border border-brand-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-1 focus:ring-brand-500";

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-brand-100 bg-white p-6 shadow-sm">
      <h2 className="mb-4 font-heading text-lg text-brand-800">{title}</h2>
      {children}
    </section>
  );
}

export default function MyPagePanel({
  email,
  profile,
  subscription,
}: {
  email: string | null;
  profile: Profile | null;
  subscription: SubscriptionView | null;
}) {
  const [name, setName] = useState(profile?.name ?? "");
  const [birthDate, setBirthDate] = useState(profile?.birthDate ?? "");
  const [gender, setGender] = useState<Gender>(profile?.gender ?? "남성");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [infoSaving, setInfoSaving] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function saveInfo(e: React.FormEvent) {
    e.preventDefault();
    setInfoMessage(null);
    setInfoSaving(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setInfoSaving(false);
      setInfoMessage("로그인이 필요해요.");
      return;
    }

    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      name,
      birth_date: birthDate,
      gender,
      phone,
    });

    setInfoSaving(false);
    setInfoMessage(error ? error.message : "저장했어요.");
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMessage(null);

    if (!checkPassword(newPassword).isValid) {
      setPasswordMessage("비밀번호는 8자 이상이면서 영문과 숫자를 포함해야 해요.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMessage("비밀번호가 일치하지 않아요.");
      return;
    }

    setPasswordSaving(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPasswordSaving(false);

    if (error) {
      setPasswordMessage(translateAuthError(error.message));
      return;
    }
    setNewPassword("");
    setConfirmPassword("");
    setPasswordMessage("비밀번호를 변경했어요.");
  }

  async function withdraw() {
    setDeleting(true);
    setDeleteError(null);

    const res = await fetch("/api/account", { method: "DELETE" });
    setDeleting(false);

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setDeleteError(body.error ?? "탈퇴에 실패했어요.");
      return;
    }
    window.location.assign("/login");
  }

  return (
    <div className="flex flex-col gap-6">
      <SectionCard title="기본 정보">
        <form onSubmit={saveInfo} className="flex flex-col gap-3">
          <div>
            <label className="mb-1 block text-xs text-brand-900/50">이메일</label>
            <input value={email ?? ""} disabled className={`${inputClass} bg-brand-50 text-brand-900/50`} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-brand-900/50">이름</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </div>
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
                  className={`flex-1 rounded-xl border py-2 text-sm transition ${
                    gender === g
                      ? "border-brand-500 bg-brand-50 text-brand-700"
                      : "border-brand-200 text-brand-900/50"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-brand-900/50">연락처</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
          </div>

          {infoMessage && <p className="text-sm text-brand-600">{infoMessage}</p>}

          <button
            type="submit"
            disabled={infoSaving}
            className="mt-1 w-full rounded-xl bg-brand-600 py-3 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
          >
            {infoSaving ? "저장 중..." : "정보 저장"}
          </button>
        </form>
      </SectionCard>

      <SectionCard title="비밀번호 변경">
        <form onSubmit={changePassword} className="flex flex-col gap-3">
          <input
            type="password"
            placeholder="새 비밀번호 (8자 이상, 영문+숫자 포함)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className={inputClass}
          />
          <PasswordStrengthMeter password={newPassword} />
          <input
            type="password"
            placeholder="새 비밀번호 확인"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={inputClass}
          />
          {passwordMessage && <p className="text-sm text-brand-600">{passwordMessage}</p>}
          <button
            type="submit"
            disabled={passwordSaving}
            className="mt-1 w-full rounded-xl bg-brand-600 py-3 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
          >
            {passwordSaving ? "변경 중..." : "비밀번호 변경"}
          </button>
        </form>
      </SectionCard>

      <SectionCard title="프리미엄 구독">
        <p className="mb-3 text-sm text-brand-900/60">
          {subscription ? SUBSCRIPTION_STATUS_LABEL[subscription.status] : "구독 안 함"}
          {subscription?.status === "active" && subscription.nextBillingAt && (
            <> · 다음 결제일 {new Date(subscription.nextBillingAt).toLocaleDateString("ko-KR")}</>
          )}
        </p>
        <Link
          href={subscription?.status === "active" ? "/subscribe" : "/premium"}
          className="inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700"
        >
          {subscription?.status === "active" ? "구독 관리" : "구독하기"}
        </Link>
      </SectionCard>

      <SectionCard title="회원 탈퇴">
        <p className="mb-4 text-sm text-brand-900/60">
          탈퇴하면 계정과 저장된 여행 계획이 모두 삭제되고 복구할 수 없어요.
        </p>
        {deleteError && <p className="mb-3 text-sm text-red-500">{deleteError}</p>}
        {!confirmingDelete ? (
          <button
            onClick={() => setConfirmingDelete(true)}
            className="rounded-xl border border-red-300 px-5 py-2.5 text-sm font-medium text-red-500 transition hover:bg-red-50"
          >
            탈퇴하기
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={withdraw}
              disabled={deleting}
              className="rounded-xl bg-red-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-600 disabled:opacity-50"
            >
              {deleting ? "탈퇴 처리 중..." : "정말 탈퇴할게요"}
            </button>
            <button
              onClick={() => setConfirmingDelete(false)}
              className="rounded-xl border border-brand-200 px-5 py-2.5 text-sm font-medium text-brand-700"
            >
              취소
            </button>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
