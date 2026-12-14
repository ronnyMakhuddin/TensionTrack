import { HeartPulse, LineChart, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col">
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-white/10" />
        <div className="absolute -bottom-32 -left-16 size-[28rem] rounded-full bg-heart/30 blur-3xl" />
        <div className="relative flex items-center gap-2.5 text-xl font-extrabold">TensionTrack</div>
        <div className="relative mt-auto max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">Tensi lebih terkendali, hidup lebih tenang.</h2>
          <p className="mt-4 text-lg text-white/80">Catat tekanan darah dan kebiasaan harian, lihat trennya, lalu dapatkan saran personal dari Coach AI.</p>
          <ul className="mt-8 space-y-4 text-[15px]">
            {[
              { icon: HeartPulse, t: "Klasifikasi tensi otomatis & peringatan krisis" },
              { icon: LineChart, t: "Grafik tren tensi, aktivitas, tidur, dan stres" },
              { icon: Sparkles, t: "Coach AI gratis yang memahami data Anda" },
              { icon: ShieldCheck, t: "Laporan siap kirim ke perawat via WhatsApp" },
            ].map(({ icon: I, t }) => (
              <li key={t} className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-white/15"><I className="size-5" /></span>{t}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex flex-col items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <Logo className="mb-8" />
          {children}
        </div>
      </div>
    </div>
  );
}
