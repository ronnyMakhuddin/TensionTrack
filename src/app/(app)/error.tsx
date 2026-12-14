"use client";

import { Button } from "@/components/ui/button";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card-soft mx-auto mt-10 max-w-md p-8 text-center">
      <div className="text-5xl">⚠️</div>
      <h2 className="mt-3 text-lg font-bold">Ada yang tidak beres</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {error.message?.includes("DATABASE_URL") ? "Database belum terhubung. Periksa DATABASE_URL di environment." : "Gagal memuat data. Periksa koneksi lalu coba lagi."}
      </p>
      <Button className="mt-5" onClick={reset}>Coba lagi</Button>
    </div>
  );
}
