import { Suspense } from "react";
import PlanBuilder from "@/components/PlanBuilder";

// Judging-only build: header/footer removed so only 계획짜기 itself is shown,
// with no links out to pages that still require a login.
export default function PlanPage() {
  return (
    <div className="min-h-screen bg-cream-100">
      <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-6 lg:px-8">
        <Suspense>
          <PlanBuilder />
        </Suspense>
      </div>
    </div>
  );
}
