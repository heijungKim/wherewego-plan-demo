import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MyPagePanel from "@/components/MyPagePanel";
import { getMyProfile } from "@/lib/profile";
import { getMySubscription } from "@/lib/subscription";

export const dynamic = "force-dynamic";

export default async function MyPage() {
  const { email, profile } = await getMyProfile();
  const subscription = await getMySubscription();

  return (
    <div className="min-h-screen bg-cream-100">
      <Header />
      <div className="mx-auto max-w-2xl px-4 py-10 md:px-6 lg:px-8">
        <h1 className="mb-8 font-heading text-2xl text-brand-800 md:text-3xl">마이페이지</h1>
        <MyPagePanel email={email} profile={profile} subscription={subscription} />
      </div>
      <Footer />
    </div>
  );
}
