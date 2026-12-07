import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowDownToLine, ArrowLeft, ArrowUpFromLine, Boxes, ClipboardCheck, Clock3, PackagePlus, Scale, TriangleAlert } from "lucide-react";
import { useCurrentUser } from "@/lib/auth-context";
import { can, compareCounts, countStatusLabels, formatDate, formatQuantity, movementLabels, roleLabels } from "@/lib/inventory";
import { useInventoryData } from "@/hooks/use-inventory";
import { LoadingState, ErrorState, Badge } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { MovementDialog, CountRequestDialog } from "@/components/inventory-forms";

export const Route = createFileRoute("/_authenticated/dashboard")({ head: () => ({ meta: [{ title: "لوحة المتابعة | ميزان المخزون" }, { name: "description", content: "ملخص مباشر للكميات والحركات وطلبات الجرد والفروقات." }, { property: "og:title", content: "لوحة متابعة المخزون" }, { property: "og:description", content: "الكميات والتنبيهات ودورة الجرد في شاشة واحدة." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: Dashboard });

function Dashboard() {
  const user = useCurrentUser();
  const role = user.role!;
  const { items, movements, counts, countItems } = useInventoryData();
  const [movementOpen, setMovementOpen] = useState(false);
  const [countOpen, setCountOpen] = useState(false);
  const chart = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setDate(date.getDate() - (6 - index)); const key = date.toISOString().slice(0, 10);
    const rows = (movements.data ?? []).filter((m) => m.created_at.slice(0, 10) === key);
    return { label: new Intl.DateTimeFormat("ar", { weekday: "short" }).format(date), incoming: rows.filter((m) => m.type === "in").reduce((sum, m) => sum + m.quantity, 0), outgoing: rows.filter((m) => ["out", "damaged", "missing"].includes(m.type)).reduce((sum, m) => sum + m.quantity, 0) };
  }), [movements.data]);
  if (items.isLoading || movements.isLoading || counts.isLoading || countItems.isLoading) return <LoadingState />;
  const error = items.error ?? movements.error ?? counts.error ?? countItems.error;
  if (error) return <ErrorState message={error.message} />;
  const itemRows = items.data ?? [], movementRows = movements.data ?? [], countRows = counts.data ?? [], entries = countItems.data ?? [];
  const lowStock = itemRows.filter((item) => item.current_quantity <= item.min_quantity).length;
  const activeCounts = countRows.filter((count) => !["approved", "rejected"].includes(count.status)).length;
  const differences = entries.filter((entry) => !compareCounts([entry.storekeeper_count, entry.accountant_count, entry.manager_count]).matched).length;
  const totalQuantity = itemRows.reduce((sum, item) => sum + item.current_quantity, 0);
  const maxChart = Math.max(1, ...chart.flatMap((day) => [day.incoming, day.outgoing]));
  const roleDescription = role === "storekeeper" ? "سجّل الحركات وأنجز طلبات الجرد المطلوبة منك." : role === "accountant" ? "راجع الأعداد والفروقات وأرسل النتائج لاعتماد المدير." : "راقب الكميات والفروقات واعتمد نتائج الجرد والتسويات.";
  const metrics = [
    { label: "إجمالي الأصناف", value: formatQuantity(itemRows.length), note: `${formatQuantity(totalQuantity)} وحدة مسجلة`, icon: Boxes, tone: "bg-secondary text-primary" },
    { label: "تحتاج متابعة", value: formatQuantity(lowStock), note: "أصناف عند الحد الأدنى", icon: TriangleAlert, tone: "bg-warning text-warning-foreground" },
    { label: "جرد جارٍ", value: formatQuantity(activeCounts), note: "طلبات لم تُغلق بعد", icon: ClipboardCheck, tone: "bg-info text-info-foreground" },
    { label: "فروقات مكتشفة", value: formatQuantity(differences), note: "تحتاج سببًا وتحقيقًا", icon: Scale, tone: "bg-destructive/10 text-destructive" },
  ];
  return <div className="mx-auto max-w-[1500px] space-y-6">
    <section className="surface-card relative overflow-hidden bg-primary p-6 text-primary-foreground sm:p-8">
      <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center"><div><Badge className="bg-sidebar-accent text-sidebar-foreground">{roleLabels[role]}</Badge><h2 className="mt-4 text-2xl font-bold">صباح الدقة، {user.profile?.full_name}</h2><p className="mt-3 text-sm leading-7 text-primary-foreground/75">{roleDescription}</p></div><div className="flex flex-wrap gap-3">{can(role, "record_movement") && <Button variant="secondary" onClick={() => setMovementOpen(true)} disabled={!itemRows.length}><PackagePlus className="size-4" />تسجيل حركة</Button>}{can(role, "request_count") && <Button variant="secondary" onClick={() => setCountOpen(true)} disabled={!itemRows.length}><ClipboardCheck className="size-4" />طلب جرد</Button>}{role === "storekeeper" && <Link to="/counts"><Button variant="secondary"><ClipboardCheck className="size-4" />فتح طلبات الجرد</Button></Link>}</div></div>
      <Scale className="absolute -left-8 -top-12 size-56 text-primary-foreground/5" strokeWidth={1} />
    </section>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map((metric) => <article key={metric.label} className="surface-card p-5"><div className="flex items-start justify-between"><div><p className="text-sm text-muted-foreground">{metric.label}</p><p className="mt-3 font-display text-3xl font-bold">{metric.value}</p></div><div className={`grid size-11 place-items-center rounded-xl ${metric.tone}`}><metric.icon className="size-5" /></div></div><p className="mt-3 text-xs text-muted-foreground">{metric.note}</p></article>)}</section>
    <section className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
      <article className="surface-card p-5 sm:p-6"><div className="flex items-center justify-between"><div><h3 className="text-base font-bold">حركة الكميات خلال ٧ أيام</h3><p className="mt-2 text-xs text-muted-foreground">الوارد مقابل الصادر والتالف والمفقود</p></div><div className="flex gap-4 text-xs"><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-primary" />داخل</span><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-accent" />خارج</span></div></div><div className="mt-8 flex h-52 items-end justify-between gap-2">{chart.map((day, index) => <div key={index} className="flex h-full flex-1 flex-col justify-end gap-3 text-center"><div className="flex h-full items-end justify-center gap-1.5"><div className="w-3 rounded-t-md bg-primary transition-all sm:w-5" style={{ height: `${Math.max(day.incoming ? 8 : 2, day.incoming / maxChart * 100)}%` }} title={`داخل ${day.incoming}`} /><div className="w-3 rounded-t-md bg-accent transition-all sm:w-5" style={{ height: `${Math.max(day.outgoing ? 8 : 2, day.outgoing / maxChart * 100)}%` }} title={`خارج ${day.outgoing}`} /></div><span className="text-[10px] text-muted-foreground sm:text-xs">{day.label}</span></div>)}</div></article>
      <article className="surface-card p-5 sm:p-6"><div className="flex items-center justify-between"><h3 className="text-base font-bold">آخر طلبات الجرد</h3><Link to="/counts" className="text-xs font-semibold text-primary">عرض الكل</Link></div><div className="mt-5 space-y-3">{countRows.slice(0, 4).map((count) => <Link to="/counts/$countId" params={{ countId: count.id }} key={count.id} className="block rounded-xl border border-border p-3.5 transition hover:border-primary/30 hover:bg-muted"><div className="flex items-center justify-between gap-3"><span className="truncate text-sm font-semibold">{count.title}</span><ArrowLeft className="size-4 shrink-0 text-muted-foreground" /></div><div className="mt-3 flex items-center justify-between"><Badge tone={count.status === "approved" ? "success" : count.status === "returned" ? "danger" : "warning"}>{countStatusLabels[count.status]}</Badge><span className="text-[11px] text-muted-foreground">{formatDate(count.created_at)}</span></div></Link>)}{!countRows.length && <div className="py-10 text-center"><ClipboardCheck className="mx-auto size-8 text-muted-foreground/40" /><p className="mt-3 text-sm text-muted-foreground">لا توجد طلبات جرد بعد</p></div>}</div></article>
    </section>
    <section className="surface-card overflow-hidden"><div className="flex items-center justify-between p-5 sm:px-6"><div><h3 className="text-base font-bold">أحدث الحركات</h3><p className="mt-1 text-xs text-muted-foreground">كل حركة محفوظة بوقتها ومسؤولها</p></div><Link to="/movements" className="flex items-center gap-1 text-xs font-semibold text-primary">السجل الكامل<ArrowLeft className="size-3" /></Link></div><div className="overflow-x-auto"><table className="data-table min-w-[720px]"><thead><tr><th>الصنف</th><th>الحركة</th><th>الكمية</th><th>الرصيد بعد الحركة</th><th>التاريخ والوقت</th></tr></thead><tbody>{movementRows.slice(0, 6).map((movement) => { const item = itemRows.find((row) => row.id === movement.item_id); return <tr key={movement.id}><td><div className="font-semibold">{item?.name ?? "صنف"}</div><div className="mt-1 text-xs text-muted-foreground">{item?.sku}</div></td><td><Badge tone={movement.type === "in" ? "success" : movement.type === "adjustment" ? "info" : "warning"}><span className="flex items-center gap-1">{movement.type === "in" ? <ArrowDownToLine className="size-3" /> : <ArrowUpFromLine className="size-3" />}{movementLabels[movement.type]}</span></Badge></td><td className="font-bold">{formatQuantity(movement.quantity)} {item?.unit}</td><td>{formatQuantity(movement.after_quantity)}</td><td className="text-muted-foreground"><span className="flex items-center gap-1.5"><Clock3 className="size-3.5" />{formatDate(movement.created_at)}</span></td></tr>; })}{!movementRows.length && <tr><td colSpan={5} className="py-12 text-center text-muted-foreground">ابدأ بإضافة صنف ثم سجّل أول حركة إدخال.</td></tr>}</tbody></table></div></section>
    <MovementDialog open={movementOpen} onClose={() => setMovementOpen(false)} items={itemRows} /><CountRequestDialog open={countOpen} onClose={() => setCountOpen(false)} items={itemRows} />
  </div>;
}
