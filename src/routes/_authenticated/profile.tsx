import { createFileRoute } from "@tanstack/react-router";
import { useCurrentUser } from "@/lib/auth-context";
import { roleLabels } from "@/lib/inventory";
import { ProfileEditor } from "@/components/profile-editor";
import { Badge, ErrorState } from "@/components/ui/feedback";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "ملفي الشخصي | Brand koga" }, { name: "description", content: "بيانات المستخدم والصورة وتفضيلات مساحة العمل." }, { property: "og:title", content: "ملفي الشخصي | Brand koga" }, { property: "og:description", content: "إدارة بيانات الحساب وتفضيلاته بأمان." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const user = useCurrentUser();
  if (!user.profile) return <ErrorState message="تعذر العثور على ملف الحساب. أعد تسجيل الدخول." />;
  return <div className="mx-auto max-w-3xl space-y-6"><div><h2 className="text-xl font-bold">بياناتك وتفضيلاتك</h2><p className="mt-2 text-sm text-muted-foreground">ملف مستقل لكل مستخدم، مع بقاء الصلاحيات تحت إدارة المدير.</p></div><section className="surface-card p-5 sm:p-8"><div className="mb-7 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5"><span dir="ltr" className="break-all text-sm text-muted-foreground">{user.email}</span><Badge tone="primary">{user.role ? roleLabels[user.role] : "بانتظار تفعيل الصلاحية"}</Badge></div><ProfileEditor key={user.profile.id + user.profile.username + user.profile.avatar_path + user.profile.full_name} profile={user.profile} canUpload /></section></div>;
}