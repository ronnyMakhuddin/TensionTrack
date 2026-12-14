import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import { ProfileForms } from "@/components/profile-forms";

export const metadata = { title: "Profil" };

export default async function ProfilPage({ searchParams }: { searchParams: Promise<{ baru?: string }> }) {
  const user = await requireUser();
  const { baru } = await searchParams;
  return (
    <>
      <PageHeader title="Profil & target" description="Data ini dipakai untuk menyesuaikan target, skor, dan saran Coach AI." />
      {baru && (
        <div className="mb-4 rounded-3xl bg-accent p-4 text-sm text-accent-foreground">
          <b>Selamat datang, {user.name}! 🎉</b> Lengkapi profil singkat ini agar saran lebih tepat, lalu catat tensi pertama Anda.
        </div>
      )}
      <ProfileForms user={user} />
    </>
  );
}
