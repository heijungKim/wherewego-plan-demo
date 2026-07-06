import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AdminNav from "@/components/AdminNav";
import SpotRequestAdminList from "@/components/SpotRequestAdminList";
import { createClient } from "@/lib/supabase/server";
import { getAllSpotRequestsForAdmin } from "@/lib/spotRequests";

export const dynamic = "force-dynamic";

export default async function AdminSpotRequestsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAdmin = !!user?.email && user.email === process.env.ADMIN_EMAIL;

  return (
    <div className="min-h-screen bg-cream-100">
      <Header />
      <div className="mx-auto max-w-3xl px-4 py-10 md:px-6 lg:px-8">
        {isAdmin ? (
          <>
            <AdminNav active="requests" />
            <SpotRequestAdminList initialRequests={await getAllSpotRequestsForAdmin()} />
          </>
        ) : (
          <p className="text-sm text-brand-900/60">이 페이지에 접근할 권한이 없어요.</p>
        )}
      </div>
      <Footer />
    </div>
  );
}
