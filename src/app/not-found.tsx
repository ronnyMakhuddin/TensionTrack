import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="text-6xl">🩺</div>
      <h1 className="text-2xl font-bold">Halaman tidak ditemukan</h1>
      <Link href="/" className="font-semibold text-primary">Kembali ke beranda</Link>
    </div>
  );
}
