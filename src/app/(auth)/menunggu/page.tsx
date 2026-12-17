import Link from "next/link";
import { redirect } from "next/navigation";
import { Clock, LogOut, RefreshCw, XCircle } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { isApproved, requireAccount } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Menunggu persetujuan" };
export const dynamic = "force-dynamic";

export default async function WaitingPage() {
  const user = await requireAccount();
  // Baru disetujui & profil belum diisi: arahkan ke Profil seperti alur pendaftaran lama.
  if (isApproved(user)) redirect(user.birth_year ? "/" : "/profil?baru=1");
  const rejected = user.status === "ditolak";

  return (
    <>
      <span className={`flex size-14 items-center justify-center rounded-2xl ${rejected ? "bg-destructive/10 text-destructive" : "bg-amber-100 text-amber-600 dark:bg-amber-500/15"}`}>
        {rejected ? <XCircle className="size-7" /> : <Clock className="size-7" />}
      </span>
      <h1 className="mt-5 text-2xl font-bold tracking-tight">{rejected ? "Pendaftaran tidak disetujui" : "Menunggu persetujuan"}</h1>
      {rejected ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Maaf, {user.name}, pendaftaran Anda belum dapat disetujui oleh tim program. Jika menurut Anda ini keliru,
          hubungi Ners Counselor atau admin program yang memberi Anda tautan pendaftaran.
        </p>
      ) : (
        <>
          <p className="mt-2 text-sm text-muted-foreground">
            Terima kasih, {user.name}. Akun Anda sudah dibuat dan sedang diperiksa oleh Ners Counselor atau admin program.
            Setelah disetujui, Anda bisa langsung mulai mencatat tensi.
          </p>
          <ul className="mt-5 space-y-2 rounded-2xl bg-secondary/60 p-4 text-sm">
            <li><span className="text-muted-foreground">Nama:</span> <b>{user.name}</b></li>
            <li><span className="text-muted-foreground">Email:</span> <b>{user.email}</b></li>
            {user.phone && <li><span className="text-muted-foreground">WhatsApp:</span> <b>{user.phone}</b></li>}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">
            Tim mungkin menghubungi Anda lewat WhatsApp untuk memastikan identitas. Buka halaman ini lagi nanti untuk mengecek.
          </p>
        </>
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        {!rejected && (
          <Button asChild><Link href="/menunggu"><RefreshCw /> Cek lagi</Link></Button>
        )}
        <form action={logoutAction}>
          <Button type="submit" variant="outline"><LogOut /> Keluar</Button>
        </form>
      </div>
    </>
  );
}
