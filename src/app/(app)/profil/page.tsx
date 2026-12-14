import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import { ProfileForms } from "@/components/profile-forms";
import { listNurses } from "@/lib/admin";
import { ROLE_LABEL } from "@/lib/types";

export const metadata = { title: "Profil" };

export default async function ProfilPage({ searchParams }: { searchParams: Promise<{ baru?: string }> }) {
  const user = await requireUser();
  const { baru } = await searchParams;
  const nurses = user.role === "pasien" ? await listNurses() : [];
  return (
    <>
      <PageHeader title="Profil & target" description={<>Data ini dipakai untuk menyesuaikan target, skor, dan saran Coach AI. Peran akun: <b>{ROLE_LABEL[user.role] ?? user.role}</b>{user.is_admin && user.role !== "admin" ? " (admin)" : ""}</>} />
      {baru && (
        <div className="mb-4 rounded-3xl bg-accent p-4 text-sm text-accent-foreground">
          <b>Selamat datang, {user.name}! 🎉</b> Lengkapi profil singkat ini agar saran lebih tepat, lalu catat tensi pertama Anda.
        </div>
      )}
      <ProfileForms user={user} nurses={nurses} />
    </>
  );
}
