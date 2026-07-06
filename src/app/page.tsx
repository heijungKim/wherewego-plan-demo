import { redirect } from "next/navigation";

// Judging-only build: always land on 계획짜기 directly, no login/home flow.
export default function RootPage() {
  redirect("/plan");
}
