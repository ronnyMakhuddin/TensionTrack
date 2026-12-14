import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9", className)} aria-hidden>
      <rect width="64" height="64" rx="18" className="fill-primary" />
      <path d="M44.5 37.5c3-2.9 6-6.4 6-11a11 11 0 0 0-11-11c-3.5 0-6 1-9 4-3-3-5.5-4-9-4a11 11 0 0 0-11 11c0 4.6 3 8.1 6 11l14 14Z" fill="#fff" />
      <path d="M14 33h9l2.5-5 5 10 3-6H50" fill="none" stroke="#F43F5E" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <div className="leading-tight">
        <div className="text-[17px] font-extrabold tracking-tight">TensionTrack</div>
        <div className="text-[11px] font-medium text-muted-foreground">Teman kelola hipertensi</div>
      </div>
    </div>
  );
}
