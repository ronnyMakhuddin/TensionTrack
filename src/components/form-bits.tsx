"use client";

import { startTransition, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/lib/types";

export function SubmitButton({ children, className, pending: pendingProp, ...props }: ButtonProps & { pending?: boolean }) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <Button type="submit" disabled={pending} className={cn("w-full", className)} {...props}>
      {pending && <Loader2 className="animate-spin" />}
      {children}
    </Button>
  );
}

export function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className="mt-1.5 text-xs font-medium text-destructive">{msg}</p>;
}

export function Field({ label, htmlFor, hint, error, children, className }: {
  label: string; htmlFor?: string; hint?: string; error?: string; children: React.ReactNode; className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold">{label}</label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
      <FieldError msg={error} />
    </div>
  );
}

/** Grup chip pilihan tunggal yang mengirim nilai via input hidden. */
export function ChipGroup({ name, options, value, onChange, className }: {
  name: string;
  options: { value: string; label: React.ReactNode }[];
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)} role="radiogroup">
      <input type="hidden" name={name} value={value} />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          data-active={value === o.value}
          onClick={() => onChange(o.value)}
          className="chip"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Tampilkan toast & reset form saat action berhasil. */
export function useActionFeedback(state: ActionResult | null, onSuccess?: () => void) {
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const cb = useRef(onSuccess);
  cb.current = onSuccess;
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast({ title: state.message ?? "Tersimpan" });
      formRef.current?.reset();
      cb.current?.();
    } else if (state.message && !state.errors) {
      toast({ variant: "destructive", title: state.message });
    }
  }, [state, toast]);
  return formRef;
}

/** nilai default untuk input datetime-local dalam WIB */
export function nowLocalWIB() {
  const d = new Date(Date.now() + 7 * 3600000);
  return d.toISOString().slice(0, 16);
}

/**
 * Kirim form ke server action tanpa reset otomatis dari React,
 * agar isian tidak hilang ketika validasi gagal (reset dilakukan manual saat sukses).
 */
export function useNoResetSubmit(dispatch: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
}
