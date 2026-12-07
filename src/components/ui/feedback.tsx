import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function LoadingState({ label = "جارٍ تحميل البيانات…" }: { label?: string }) {
  return <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-muted-foreground"><LoaderCircle className="size-5 animate-spin text-primary" />{label}</div>;
}
export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center px-6 py-14 text-center"><div className="mb-4 grid size-14 place-items-center rounded-2xl bg-secondary text-primary">{icon}</div><h3 className="text-base font-bold">{title}</h3><p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>{action && <div className="mt-5">{action}</div>}</div>;
}
export function ErrorState({ message }: { message: string }) {
  return <div role="alert" className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive"><AlertCircle className="mt-0.5 size-5 shrink-0" /><span>{message}</span></div>;
}
export function SuccessMessage({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-2 rounded-lg bg-success p-3 text-sm text-success-foreground"><CheckCircle2 className="size-4" />{children}</div>;
}
export function Badge({ children, tone = "muted", className }: { children: ReactNode; tone?: "muted" | "success" | "warning" | "danger" | "info" | "primary"; className?: string }) {
  const tones = { muted: "bg-muted text-muted-foreground", success: "bg-success text-success-foreground", warning: "bg-warning text-warning-foreground", danger: "bg-destructive/10 text-destructive", info: "bg-info text-info-foreground", primary: "bg-secondary text-secondary-foreground" };
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", tones[tone], className)}>{children}</span>;
}
