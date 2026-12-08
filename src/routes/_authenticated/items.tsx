import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Boxes, History, PackagePlus, Plus, Search, TriangleAlert } from "lucide-react";
import { useCurrentUser } from "@/lib/auth-context";
import { can, formatDate, formatQuantity, movementLabels, type Item } from "@/lib/inventory";
import { useInventoryData } from "@/hooks/use-inventory";
import { Badge, EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { ItemDialog, MovementDialog } from "@/components/inventory-forms";

export const Route = createFileRoute("/_authenticated/items")({ head: () => ({ meta: [{ title: "الأصناف والكميات | Brand koga" }, { name: "description", content: "سجل الأصناف والكميات الحالية وحدود التنبيه وحركات كل مادة." }, { property: "og:title", content: "الأصناف والكميات" }, { property: "og:description", content: "استعلام مباشر عن كل مادة في المخزن." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: ItemsPage });

function ItemsPage() {
  const { role } = useCurrentUser();
  const { items, movements } = useInventoryData();
  const [search, setSearch] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [movementItem, setMovementItem] = useState<string | undefined>();
  const [historyItem, setHistoryItem] = useState<Item | null>(null);
  const filtered = useMemo(() => (items.data ?? []).filter((item) => (!lowOnly || item.current_quantity <= item.min_quantity) && `${item.name} ${item.sku} ${item.category}`.toLowerCase().includes(search.toLowerCase())), [items.data, lowOnly, search]);
  if (items.isLoading || movements.isLoading) return <LoadingState />;
  if (items.error) return <ErrorState message={items.error.message} />;
  const allItems = items.data ?? [];
  return <div className="mx-auto max-w-[1500px] space-y-5">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h2 className="text-xl font-bold">دليل المواد والأصناف</h2><p className="mt-2 text-sm text-muted-foreground">كمية كل مادة محدثة من الحركات والتسويات المعتمدة.</p></div>{can(role!, "add_item") && <Button onClick={() => setAddOpen(true)}><Plus className="size-4" />إضافة صنف</Button>}</div>
    <section className="surface-card p-4"><div className="flex flex-col gap-3 md:flex-row"><div className="relative flex-1"><Search className="absolute right-3.5 top-3 size-4 text-muted-foreground" /><Input className="pr-10" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث بالاسم أو الرمز أو المجموعة…" aria-label="بحث في الأصناف" /></div><Button variant={lowOnly ? "secondary" : "outline"} onClick={() => setLowOnly(!lowOnly)}><TriangleAlert className="size-4" />عند الحد الأدنى{lowOnly && ` (${filtered.length})`}</Button></div></section>
    <section className="surface-card overflow-hidden"><div className="overflow-x-auto"><table className="data-table min-w-[900px]"><thead><tr><th>الصنف</th><th>المجموعة</th><th>الكمية الحالية</th><th>حد التنبيه</th><th>الحالة</th><th>آخر تحديث</th><th>إجراءات</th></tr></thead><tbody>{filtered.map((item) => { const low = item.current_quantity <= item.min_quantity; return <tr key={item.id}><td><div className="flex items-center gap-3"><div className="grid size-10 place-items-center rounded-lg bg-secondary text-primary"><Boxes className="size-5" /></div><div><div className="font-semibold">{item.name}</div><div className="mt-1 font-mono text-xs text-muted-foreground" dir="ltr">{item.sku}</div></div></div></td><td>{item.category}</td><td><span className="font-display text-lg font-bold">{formatQuantity(item.current_quantity)}</span><span className="mr-1.5 text-xs text-muted-foreground">{item.unit}</span></td><td>{formatQuantity(item.min_quantity)} {item.unit}</td><td><Badge tone={low ? "warning" : "success"}>{low ? "يحتاج متابعة" : "كمية مستقرة"}</Badge></td><td className="text-xs text-muted-foreground">{formatDate(item.updated_at)}</td><td><div className="flex gap-1"><Button variant="ghost" size="sm" onClick={() => setHistoryItem(item)}><History className="size-4" />السجل</Button>{can(role!, "record_movement") && <Button variant="outline" size="sm" onClick={() => setMovementItem(item.id)}><PackagePlus className="size-4" />حركة</Button>}</div></td></tr>; })}</tbody></table>{!filtered.length && <EmptyState icon={<Boxes className="size-6" />} title={allItems.length ? "لا توجد نتائج مطابقة" : "أضف أول صنف إلى المخزن"} description={allItems.length ? "غيّر عبارة البحث أو ألغِ تصفية الحد الأدنى." : "سجّل اسم المادة ورمزها ووحدتها، ثم أضف كميتها من حركة إدخال."} action={!allItems.length && can(role!, "add_item") ? <Button onClick={() => setAddOpen(true)}><Plus className="size-4" />إضافة صنف</Button> : undefined} />}</div></section>
    <ItemDialog open={addOpen} onClose={() => setAddOpen(false)} /><MovementDialog open={Boolean(movementItem)} onClose={() => setMovementItem(undefined)} items={allItems} {...(movementItem ? { defaultItem: movementItem } : {})} />
    <Dialog open={Boolean(historyItem)} onClose={() => setHistoryItem(null)} title={`سجل حركات ${historyItem?.name ?? ""}`} description={`الكمية الحالية: ${formatQuantity(historyItem?.current_quantity ?? 0)} ${historyItem?.unit ?? ""}`} wide><div className="space-y-3">{(movements.data ?? []).filter((m) => m.item_id === historyItem?.id).slice(0, 20).map((movement) => <div key={movement.id} className="flex items-center justify-between rounded-xl border border-border p-4"><div><Badge tone={movement.type === "in" ? "success" : "warning"}>{movementLabels[movement.type]}</Badge><p className="mt-2 text-xs text-muted-foreground">{formatDate(movement.created_at)}</p>{movement.notes && <p className="mt-2 text-sm">{movement.notes}</p>}</div><div className="text-left"><div className="font-bold">{formatQuantity(movement.quantity)}</div><div className="mt-1 text-xs text-muted-foreground">{formatQuantity(movement.before_quantity)} ← {formatQuantity(movement.after_quantity)}</div></div></div>)}{!(movements.data ?? []).some((m) => m.item_id === historyItem?.id) && <p className="py-8 text-center text-sm text-muted-foreground">لا توجد حركات مسجلة لهذا الصنف.</p>}</div></Dialog>
  </div>;
}
