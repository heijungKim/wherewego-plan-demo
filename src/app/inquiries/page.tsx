import Header from "@/components/Header";
import Footer from "@/components/Footer";
import InquiryForm from "@/components/InquiryForm";
import { createClient } from "@/lib/supabase/server";
import { getMyInquiries } from "@/lib/inquiries";

export const dynamic = "force-dynamic";

export default async function InquiriesPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const inquiries = await getMyInquiries();

  return (
    <div className="min-h-screen bg-cream-100">
      <Header />
      <div className="mx-auto max-w-2xl px-4 py-10 md:px-6 lg:px-8">
        <InquiryForm currentUserId={user?.id ?? null} initialInquiries={inquiries} />
      </div>
      <Footer />
    </div>
  );
}
