import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Dialog({ open, onClose, title, description, children, wide = false }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/35 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="dialog-title" className={cn("max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-float animate-rise", wide ? "max-w-3xl" : "max-w-lg")}>
        <div className="mb-6 flex items-start justify-between gap-4">
          <div><h2 id="dialog-title" className="text-lg font-bold">{title}</h2>{description && <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>}</div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="إغلاق"><X className="size-5" /></Button>
        </div>
        {children}
      </section>
    </div>
  );
}
