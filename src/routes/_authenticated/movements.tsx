import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownToLine, ArrowUpFromLine, Download, PackageOpen, Plus } from "lucide-react";
import { useCurrentUser } from "@/lib/auth-context";
import { can, csvDownload, formatDate, formatQuantity, movementLabels, type MovementType } from "@/lib/inventory";
import { movementsQuery, profilesQuery, useInventoryData } from "@/hooks/use-inventory";
import { Badge, EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { MovementDialog } from "@/components/inventory-forms";

export const Route = createFileRoute("/_authenticated/movements")({ head: () => ({ meta: [{ title: "سجل الحركات | ميزان المخزون" }, { name: "description", content: "حركات الإدخال والإخراج والتالف والمفقود والتسويات مع المسؤول والوقت." }, { property: "og:title", content: "سجل حركات المخزون" }, { property: "og:description", content: "سجل كمي غير قابل للحذف لكل عمليات المخزن." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: MovementsPage });

function MovementsPage() {
  const { role } = useCurrentUser();
  const { items } = useInventoryData();
  const movements = useQuery(movementsQuery);
  const profiles = useQuery(profilesQuery);
  const [itemId, setItemId] = useState("all");
  const [type, setType] = useState("all");
  const [open, setOpen] = useState(false);
  const rows = useMemo(() => (movements.data ?? []).filter((m) => (itemId === "all" || m.item_id === itemId) && (type === "all" || m.type === type)), [movements.data, itemId, type]);
  if (items.isLoading || movements.isLoading) return <LoadingState />;
  if (items.error || movements.error) return <ErrorState message={(items.error ?? movements.error)!.message} />;
  const itemRows = items.data ?? [];
  const itemName = (id: string) => itemRows.find((item) => item.id === id)?.name ?? "صنف";
  const actorName = (id: string) => profiles.data?.find((profile) => profile.id === id)?.full_name ?? "مستخدم النظام";
  function exportCsv() { csvDownload("سجل-حركات-المخزون.csv", ["التاريخ", "الصنف", "النوع", "الكمية", "قبل", "بعد", "المسؤول", "ملاحظات"], rows.map((m) => [formatDate(m.created_at), itemName(m.item_id), movementLabels[m.type], m.quantity, m.before_quantity, m.after_quantity, actorName(m.created_by), m.notes])); }
  return <div className="mx-auto max-w-[1500px] space-y-5"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h2 className="text-xl font-bold">سجل الحركات الكمية</h2><p className="mt-2 text-sm text-muted-foreground">سجل دائم لا يقبل الحذف، مع الرصيد قبل وبعد كل عملية.</p></div><div className="flex gap-2"><Button variant="outline" onClick={exportCsv} disabled={!rows.length}><Download className="size-4" />تصدير CSV</Button>{can(role!, "record_movement") && <Button onClick={() => setOpen(true)} disabled={!itemRows.length}><Plus className="size-4" />تسجيل حركة</Button>}</div></div>
    <section className="surface-card flex flex-col gap-3 p-4 sm:flex-row"><div className="flex-1"><label className="form-label">الصنف</label><Select value={itemId} onChange={(e) => setItemId(e.target.value)}><option value="all">كل الأصناف</option>{itemRows.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</Select></div><div className="flex-1"><label className="form-label">نوع الحركة</label><Select value={type} onChange={(e) => setType(e.target.value)}><option value="all">كل الحركات</option>{Object.entries(movementLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></div></section>
    <section className="surface-card overflow-hidden"><div className="overflow-x-auto"><table className="data-table min-w-[1050px]"><thead><tr><th>التاريخ والوقت</th><th>الصنف</th><th>نوع الحركة</th><th>الكمية</th><th>قبل</th><th>بعد</th><th>المسؤول</th><th>ملاحظات</th></tr></thead><tbody>{rows.map((movement) => <tr key={movement.id}><td className="whitespace-nowrap text-muted-foreground">{formatDate(movement.created_at)}</td><td className="font-semibold">{itemName(movement.item_id)}</td><td><Badge tone={movement.type === "in" ? "success" : movement.type === "adjustment" ? "info" : "warning"}>{movement.type === "in" ? <ArrowDownToLine className="size-3" /> : <ArrowUpFromLine className="size-3" />}{movementLabels[movement.type as MovementType]}</Badge></td><td className="font-bold">{formatQuantity(movement.quantity)}</td><td>{formatQuantity(movement.before_quantity)}</td><td className="font-semibold">{formatQuantity(movement.after_quantity)}</td><td>{actorName(movement.created_by)}</td><td className="max-w-64 text-xs leading-5 text-muted-foreground">{movement.notes ?? "—"}</td></tr>)}</tbody></table>{!rows.length && <EmptyState icon={<PackageOpen className="size-6" />} title="لا توجد حركات مطابقة" description="غيّر عوامل التصفية أو سجّل حركة جديدة إذا كانت لديك الصلاحية." />}</div></section><MovementDialog open={open} onClose={() => setOpen(false)} items={itemRows} /></div>;
}
