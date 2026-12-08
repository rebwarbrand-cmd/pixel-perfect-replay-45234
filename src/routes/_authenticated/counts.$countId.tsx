import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { itemsQuery } from "@/hooks/use-inventory";
import { compareCounts, countStatusLabels, formatQuantity } from "@/lib/inventory";
import { pageMeta } from "@/lib/page-meta";
import { DataError, DataNotFound } from "@/components/route-feedback";
import { Badge } from "@/components/ui/feedback";

const detailQuery = (id: string) => queryOptions({ queryKey: ["counts", id], queryFn: async () => {
  const [{ data: count, error }, { data: entries, error: entryError }] = await Promise.all([supabase.from("counts").select("*").eq("id", id).maybeSingle(), supabase.from("count_items").select("*").eq("count_id", id)]);
  if (error || entryError) throw new Error("تعذر تحميل تفاصيل الجرد");
  if (!count) throw notFound();
  return { count, entries: entries ?? [] };
} });
export const Route = createFileRoute("/_authenticated/counts/$countId")({
  loader: async ({ context, params }) => { if (!/^[0-9a-f-]{36}$/i.test(params.countId)) throw notFound(); await Promise.all([context.queryClient.ensureQueryData(detailQuery(params.countId)), context.queryClient.ensureQueryData(itemsQuery)]); },
  head: () => pageMeta("مقارنة الجرد", "عرض الكمية الدفترية وعدّ أمين المخزن والمحاسب والمدير."),
  errorComponent: DataError, notFoundComponent: DataNotFound, component: CountDetail,
});
function CountDetail() {
  const { countId } = Route.useParams();
  const { data } = useSuspenseQuery(detailQuery(countId));
  const items = useSuspenseQuery(itemsQuery);
  return <div className="space-y-6"><div className="flex flex-wrap items-center gap-4"><h2 className="text-xl font-bold">{data.count.title}</h2><Badge>{countStatusLabels[data.count.status]}</Badge></div><p className="text-sm text-muted-foreground">عرض المقارنة متاح. إدخال العدّ والمراجعة والاعتماد من هذه الشاشة لم يكتمل بعد.</p><section className="surface-card overflow-x-auto"><table className="data-table min-w-[800px]"><thead><tr><th>الصنف</th><th>الدفترية</th><th>أمين المخزن</th><th>المحاسب</th><th>المدير</th><th>فرق العدّ</th><th>سبب الفرق</th></tr></thead><tbody>{data.entries.map((entry) => { const comparison = compareCounts([entry.storekeeper_count, entry.accountant_count, entry.manager_count]); return <tr key={entry.id}><td>{items.data.find((item) => item.id === entry.item_id)?.name ?? "صنف غير متاح"}</td><td>{formatQuantity(entry.book_quantity)}</td><td>{formatQuantity(entry.storekeeper_count)}</td><td>{formatQuantity(entry.accountant_count)}</td><td>{formatQuantity(entry.manager_count)}</td><td><Badge tone={comparison.difference === null ? "muted" : comparison.matched ? "success" : "danger"}>{comparison.difference === null ? "عدّ غير مكتمل" : formatQuantity(comparison.difference)}</Badge></td><td>{entry.difference_reason ?? "—"}</td></tr>; })}</tbody></table></section></div>;
}