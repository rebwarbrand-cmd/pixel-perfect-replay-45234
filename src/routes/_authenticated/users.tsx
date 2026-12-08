import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Pencil, Users } from "lucide-react";
import { toast } from "sonner";
import { profilesQuery, rolesQuery } from "@/hooks/use-inventory";
import { useCurrentUser } from "@/lib/auth-context";
import { roleLabels, type Profile } from "@/lib/inventory";
import { pageMeta } from "@/lib/page-meta";
import { supabase } from "@/integrations/supabase/client";
import { ProfileAvatar, ProfileEditor } from "@/components/profile-editor";
import { DataError, DataNotFound } from "@/components/route-feedback";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Badge, EmptyState, ErrorState } from "@/components/ui/feedback";
import { Select } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/users")({
  loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(profilesQuery), context.queryClient.ensureQueryData(rolesQuery)]); },
  head: () => pageMeta("المستخدمون والصلاحيات", "ملفات الفريق ووظائفهم وصورهم وتفضيلاتهم."),
  errorComponent: DataError, notFoundComponent: DataNotFound, component: UsersPage,
});

function UsersPage() {
  const current = useCurrentUser();
  const profiles = useSuspenseQuery(profilesQuery);
  const roles = useSuspenseQuery(rolesQuery);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Profile | null>(null);
  const [roleChange, setRoleChange] = useState<{ profile: Profile; role: string } | null>(null);
  const mutation = useMutation({
    mutationFn: async () => {
      if (!roleChange) return;
      const next = roleChange.role;
      const result = next === "none" ? await supabase.rpc("remove_user_role", { p_user_id: roleChange.profile.id }) : next === "manager" || next === "accountant" || next === "storekeeper" ? await supabase.rpc("assign_user_role", { p_user_id: roleChange.profile.id, p_role: next }) : null;
      if (!result || result.error) throw new Error(result?.error?.message ?? "وظيفة غير صالحة");
    },
    onSuccess: async () => { await Promise.all([queryClient.invalidateQueries({ queryKey: ["roles"] }), queryClient.invalidateQueries({ queryKey: ["current-user"] })]); toast.success("تم تحديث الصلاحية"); setRoleChange(null); },
    onError: (error) => toast.error(error.message),
  });
  if (current.role !== "manager") return <ErrorState message="إدارة المستخدمين متاحة للمدير العام فقط" />;
  return <div className="mx-auto max-w-6xl space-y-6"><div><h2 className="text-xl font-bold">ملفات فريق العمل</h2><p className="mt-2 text-sm text-muted-foreground">البيانات الشخصية مستقلة عن الوظيفة. يرفع كل مستخدم صورته من ملفه الشخصي.</p></div><section className="surface-card overflow-hidden"><div className="overflow-x-auto"><table className="data-table min-w-[700px]"><thead><tr><th>المستخدم</th><th>اسم المستخدم</th><th>الوظيفة والصلاحيات</th><th>الملف الشخصي</th></tr></thead><tbody>{profiles.data.map((profile) => { const role = roles.data.find((entry) => entry.user_id === profile.id)?.role; return <tr key={profile.id}><td><div className="flex items-center gap-3"><ProfileAvatar profile={profile} /><div><p className="font-semibold">{profile.full_name}</p>{current.id === profile.id && <Badge>حسابك</Badge>}</div></div></td><td dir="ltr">{profile.username ?? "لم يُحدد بعد"}</td><td><Select aria-label={`وظيفة ${profile.full_name}`} value={role ?? "none"} disabled={mutation.isPending} onChange={(e) => setRoleChange({ profile, role: e.target.value })}><option value="none">بدون صلاحية</option>{Object.entries(roleLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</Select></td><td><Button variant="outline" size="sm" onClick={() => setEditing(profile)}><Pencil className="size-4" />تعديل الملف</Button></td></tr>; })}</tbody></table></div>{!profiles.data.length && <EmptyState icon={<Users />} title="لا توجد ملفات مستخدمين" description="تظهر ملفات الحسابات المسجلة هنا." />}</section><Dialog open={Boolean(editing)} title="تعديل ملف المستخدم" onClose={() => setEditing(null)} wide>{editing && <ProfileEditor key={editing.id} profile={editing} canUpload={editing.id === current.id} onSaved={() => setEditing(null)} />}</Dialog><Dialog open={Boolean(roleChange)} title="تأكيد تغيير الصلاحية" onClose={() => { if (!mutation.isPending) setRoleChange(null); }}><p className="mb-5 text-sm leading-7">ستتغير صلاحية {roleChange?.profile.full_name} إلى {roleChange?.role === "none" ? "بدون صلاحية" : roleLabels[roleChange?.role as keyof typeof roleLabels]}. يغيّر ذلك الوصول إلى شاشات وعمليات النظام.</p><Button disabled={mutation.isPending} onClick={() => mutation.mutate()}>تأكيد التغيير</Button></Dialog></div>;
}