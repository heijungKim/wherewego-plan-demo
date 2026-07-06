import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SpotRequestForm from "@/components/SpotRequestForm";
import { createClient } from "@/lib/supabase/server";
import { getMySpotRequests } from "@/lib/spotRequests";

export const dynamic = "force-dynamic";

export default async function RequestPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const requests = await getMySpotRequests();

  return (
    <div className="min-h-screen bg-cream-100">
      <Header />
      <div className="mx-auto max-w-2xl px-4 py-10 md:px-6 lg:px-8">
        <SpotRequestForm currentUserId={user?.id ?? null} initialRequests={requests} />
      </div>
      <Footer />
    </div>
  );
}
