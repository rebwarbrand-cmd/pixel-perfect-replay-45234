import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ClipboardCheck } from "lucide-react";
import { countsQuery, itemsQuery } from "@/hooks/use-inventory";
import { can, countStatusLabels, formatDate } from "@/lib/inventory";
import { useCurrentUser } from "@/lib/auth-context";
import { pageMeta } from "@/lib/page-meta";
import { DataError, DataNotFound } from "@/components/route-feedback";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { CountRequestDialog } from "@/components/inventory-forms";

export const Route = createFileRoute("/_authenticated/counts/")({
  loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(countsQuery), context.queryClient.ensureQueryData(itemsQuery)]); },
  head: () => pageMeta("الجرد والمقارنة", "طلبات الجرد وحالتها ومقارنة العدّ الثلاثي."),
  errorComponent: DataError, notFoundComponent: DataNotFound, component: CountsPage,
});
function CountsPage() {
  const counts = useSuspenseQuery(countsQuery);
  const items = useSuspenseQuery(itemsQuery);
  const { role } = useCurrentUser();
  const [open, setOpen] = useState(false);
  return <div className="mx-auto max-w-6xl space-y-6"><div className="flex flex-wrap items-center justify-between gap-4"><h2 className="text-xl font-bold">طلبات الجرد</h2>{role && can(role, "request_count") && <Button onClick={() => setOpen(true)} disabled={!items.data.length}>طلب جرد جديد</Button>}</div><section className="surface-card overflow-hidden"><div className="overflow-x-auto"><table className="data-table"><thead><tr><th>المرجع</th><th>عنوان الجرد</th><th>النوع</th><th>الحالة</th><th>تاريخ الطلب</th></tr></thead><tbody>{counts.data.map((count) => <tr key={count.id}><td>{count.reference}</td><td><Link className="font-semibold text-primary" to="/counts/$countId" params={{ countId: count.id }}>{count.title}</Link></td><td>{count.kind === "surprise" ? "مفاجئ" : "دوري"}</td><td><Badge>{countStatusLabels[count.status]}</Badge></td><td>{formatDate(count.created_at)}</td></tr>)}</tbody></table></div>{!counts.data.length && <EmptyState icon={<ClipboardCheck />} title="لا توجد طلبات جرد بعد" description="ابدأ بتسجيل الأصناف ثم أرسل طلب جرد." />}</section><CountRequestDialog open={open} onClose={() => setOpen(false)} items={items.data} /></div>;
}