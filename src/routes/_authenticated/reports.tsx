import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { itemsQuery } from "@/hooks/use-inventory";
import { formatQuantity } from "@/lib/inventory";
import { pageMeta } from "@/lib/page-meta";
import { DataError, DataNotFound } from "@/components/route-feedback";

export const Route = createFileRoute("/_authenticated/reports")({
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(itemsQuery); },
  head: () => pageMeta("تقرير الكميات", "رصيد كل صنف ووحدته وحد التنبيه دون بيانات مالية."),
  errorComponent: DataError, notFoundComponent: DataNotFound, component: Reports,
});
function Reports() {
  const { data } = useSuspenseQuery(itemsQuery);
  return <section className="surface-card overflow-hidden"><div className="p-6"><h2 className="text-xl font-bold">تقرير أرصدة الأصناف</h2><p className="mt-2 text-sm text-muted-foreground">كل صنف بوحدته المستقلة؛ لا تُجمع وحدات مختلفة في رصيد واحد.</p></div><div className="overflow-x-auto"><table className="data-table"><thead><tr><th>الصنف</th><th>الرمز</th><th>الوحدة</th><th>الكمية</th><th>حد التنبيه</th></tr></thead><tbody>{data.map((item) => <tr key={item.id}><td>{item.name}</td><td>{item.sku}</td><td>{item.unit}</td><td>{formatQuantity(item.current_quantity)}</td><td>{formatQuantity(item.min_quantity)}</td></tr>)}</tbody></table></div>{!data.length && <p className="p-8 text-center text-muted-foreground">لا توجد أصناف لإعداد التقرير.</p>}</section>;
}