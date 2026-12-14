"use client";

import Link from "next/link";
import { Copy, MessageCircle, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { waLink } from "@/lib/utils";

export function ReportActions({ summary, nursePhone }: { summary: string; nursePhone: string }) {
  const { toast } = useToast();
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => window.print()}><Printer /> Cetak / PDF</Button>
      <Button variant="outline" onClick={async () => { await navigator.clipboard.writeText(summary); toast({ title: "Ringkasan disalin" }); }}><Copy /> Salin</Button>
      {nursePhone ? (
        <Button asChild className="bg-[#25D366] text-white hover:bg-[#25D366]/90">
          <a href={waLink(nursePhone, summary)} target="_blank" rel="noreferrer"><MessageCircle /> Kirim ke perawat</a>
        </Button>
      ) : (
        <Button asChild variant="secondary"><Link href="/profil#perawat"><MessageCircle /> Atur WA perawat</Link></Button>
      )}
    </div>
  );
}
