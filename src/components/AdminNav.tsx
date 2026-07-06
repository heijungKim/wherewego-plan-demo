import Link from "next/link";

export default function AdminNav({ active }: { active: "requests" | "inquiries" | "subscriptions" | "settings" }) {
  const linkClass = (tab: typeof active) =>
    `rounded-full px-4 py-2 text-sm font-medium transition ${
      active === tab ? "bg-brand-600 text-white" : "text-brand-700 hover:bg-brand-100"
    }`;

  return (
    <nav className="mb-6 flex flex-wrap gap-2">
      <Link href="/admin/spot-requests" className={linkClass("requests")}>
        요청 관리
      </Link>
      <Link href="/admin/inquiries" className={linkClass("inquiries")}>
        문의 관리
      </Link>
      <Link href="/admin/subscriptions" className={linkClass("subscriptions")}>
        구독 관리
      </Link>
      <Link href="/admin/settings" className={linkClass("settings")}>
        API 키 관리
      </Link>
    </nav>
  );
}
