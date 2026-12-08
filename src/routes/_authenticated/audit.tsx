import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { auditQuery, profilesQuery } from "@/hooks/use-inventory";
import { useCurrentUser } from "@/lib/auth-context";
import { formatDate } from "@/lib/inventory";
import { pageMeta } from "@/lib/page-meta";
import { DataError, DataNotFound } from "@/components/route-feedback";
import { ErrorState } from "@/components/ui/feedback";

export const Route = createFileRoute("/_authenticated/audit")({
  loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(auditQuery), context.queryClient.ensureQueryData(profilesQuery)]); },
  head: () => pageMeta("سجل التدقيق", "آخر عمليات المخزون بأسماء المسؤولين وتوقيتها."),
  errorComponent: DataError, notFoundComponent: DataNotFound, component: Audit,
});
function Audit() {
  const { role } = useCurrentUser();
  const audit = useSuspenseQuery(auditQuery);
  const profiles = useSuspenseQuery(profilesQuery);
  if (role !== "manager") return <ErrorState message="سجل التدقيق متاح للمدير العام فقط" />;
  return <section className="surface-card overflow-hidden"><div className="p-6"><h2 className="text-xl font-bold">آخر ٥٠٠ عملية موثقة</h2></div><div className="overflow-x-auto"><table className="data-table"><thead><tr><th>العملية</th><th>نوع السجل</th><th>المسؤول</th><th>الوقت</th></tr></thead><tbody>{audit.data.map((entry) => <tr key={entry.id}><td>{entry.action}</td><td>{entry.entity_type}</td><td>{profiles.data.find((profile) => profile.id === entry.actor_id)?.full_name ?? "النظام / مستخدم غير متاح"}</td><td>{formatDate(entry.created_at)}</td></tr>)}</tbody></table></div>{!audit.data.length && <p className="p-8 text-center text-muted-foreground">لا توجد عمليات مسجلة بعد.</p>}</section>;
}