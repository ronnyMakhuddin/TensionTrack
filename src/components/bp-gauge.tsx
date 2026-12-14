import { BP_CATEGORIES, type BpCategory } from "@/lib/bp";
import { cn } from "@/lib/utils";

const ORDER = ["rendah", "normal", "meningkat", "tahap1", "tahap2", "krisis"] as const;

export function BpGauge({ category }: { category: BpCategory | null }) {
  return (
    <div>
      <div className="flex gap-1">
        {ORDER.map((k) => {
          const c = BP_CATEGORIES[k];
          const active = category?.key === k;
          return (
            <div key={k} className="flex-1">
              <div className={cn("h-2.5 rounded-full transition-all", active ? "scale-y-125" : "opacity-25")} style={{ backgroundColor: c.hex }} />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] font-medium text-muted-foreground">
        <span>Rendah</span><span>Normal</span><span>Tinggi</span><span>Krisis</span>
      </div>
    </div>
  );
}

export function BpBadge({ category, className }: { category: BpCategory; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold", category.soft, category.text, className)}>
      <span className="size-1.5 rounded-full" style={{ backgroundColor: category.hex }} />
      {category.label}
    </span>
  );
}
