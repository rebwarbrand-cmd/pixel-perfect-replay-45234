import { useState } from "react";
import { Outlet, Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Archive, Bell, Boxes, ChevronLeft, ClipboardCheck, FileBarChart, History, LayoutDashboard, LogOut, Menu, PackageOpen, ShieldCheck, Users, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthContext, type CurrentUser } from "@/lib/auth-context";
import { roleLabels, type Role } from "@/lib/inventory";
import { useInventoryRealtime, useInventoryData } from "@/hooks/use-inventory";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";
import { ProfileAvatar } from "@/components/profile-editor";

const navigation: Array<{ to: string; label: string; icon: typeof Boxes; roles?: Role[] }> = [
  { to: "/dashboard", label: "لوحة المتابعة", icon: LayoutDashboard },
  { to: "/items", label: "الأصناف والكميات", icon: Boxes },
  { to: "/movements", label: "سجل الحركات", icon: PackageOpen },
  { to: "/counts", label: "الجرد والمقارنة", icon: ClipboardCheck },
  { to: "/reports", label: "التقارير", icon: FileBarChart },
  { to: "/users", label: "المستخدمون والصلاحيات", icon: Users, roles: ["manager"] },
  { to: "/audit", label: "سجل التدقيق", icon: History, roles: ["manager"] },
  { to: "/profile", label: "ملفي الشخصي", icon: Users },
];

const pageNames: Record<string, string> = { "/dashboard": "لوحة المتابعة", "/items": "الأصناف والكميات", "/movements": "سجل الحركات", "/counts": "الجرد والمقارنة", "/reports": "التقارير", "/users": "المستخدمون والصلاحيات", "/audit": "سجل التدقيق" };

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const current = useQuery<CurrentUser>({
    queryKey: ["current-user"],
    queryFn: async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) throw new Error("انتهت الجلسة، سجّل الدخول مجددًا");
      const [{ data: profile }, { data: userRole }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("user_roles").select("*").eq("user_id", user.id).maybeSingle(),
      ]);
      return { id: user.id, email: user.email ?? "", profile, role: userRole?.role ?? null };
    },
  });
  useInventoryRealtime(Boolean(current.data?.role));
  const { counts, countItems } = useInventoryData();
  const alerts = (countItems.data ?? []).filter((entry) => {
    const values = [entry.storekeeper_count, entry.accountant_count, entry.manager_count].filter((v): v is number => v !== null);
    return values.length > 1 && Math.max(...values) !== Math.min(...values);
  }).length;

  async function signOut() {
    await supabase.auth.signOut();
    toast.success("تم تسجيل الخروج");
    void navigate({ to: "/auth" });
  }

  if (current.isLoading) return <div className="min-h-screen bg-background"><LoadingState label="جارٍ تجهيز لوحة التحكم…" /></div>;
  if (current.error || !current.data) return <div className="min-h-screen p-8"><LoadingState label="تعذر تحميل الحساب" /><Button onClick={() => void signOut()}>العودة لتسجيل الدخول</Button></div>;
  if (!current.data.role && location.pathname === "/profile") return <AuthContext.Provider value={current.data}><main className="min-h-screen p-5 sm:p-10"><div className="mx-auto mb-6 flex max-w-3xl items-center justify-between"><Link to="/dashboard" className="font-bold text-primary">Brand koga</Link><Button variant="outline" onClick={() => void signOut()}>تسجيل الخروج</Button></div><Outlet /></main></AuthContext.Provider>;
  if (!current.data.role) return (
    <main className="grid min-h-screen place-items-center p-6">
      <section className="surface-card max-w-lg p-8 text-center"><ShieldCheck className="mx-auto mb-5 size-12 text-primary" /><h1 className="text-2xl font-bold">حسابك بانتظار تفعيل الصلاحية</h1><p className="mt-4 leading-7 text-muted-foreground">أنشئ حسابك بنجاح. اطلب من المدير العام تعيين وظيفتك لتتمكن من الوصول إلى بيانات المخزن.</p><Link to="/profile" className="mt-5 block font-semibold text-primary">تجهيز ملفي الشخصي</Link><Button variant="outline" className="mt-6" onClick={() => void signOut()}><LogOut className="size-4" />تسجيل الخروج</Button></section>
    </main>
  );

  const role = current.data.role;
  const pageName = location.pathname === "/profile" ? "ملفي الشخصي" : location.pathname.startsWith("/counts/") ? "تفاصيل الجرد والمقارنة" : pageNames[location.pathname] ?? "Brand koga";
  return (
    <AuthContext.Provider value={current.data}>
      <div className={cn("min-h-screen lg:pr-72", current.data.profile?.compact_tables && "compact-tables")}>
        {mobileOpen && <button aria-label="إغلاق القائمة" className="fixed inset-0 z-30 bg-foreground/30 lg:hidden" onClick={() => setMobileOpen(false)} />}
        <aside className={cn("fixed inset-y-0 right-0 z-40 flex w-72 flex-col bg-sidebar text-sidebar-foreground transition-transform lg:translate-x-0", mobileOpen ? "translate-x-0" : "translate-x-full")}>
          <div className="flex h-24 items-center gap-3 border-b border-sidebar-border px-6">
            <div className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground"><Archive className="size-6" /></div>
            <div><div className="font-display text-lg font-bold">Brand koga</div><div className="mt-1 text-xs text-sidebar-muted">دقة العدّ. وضوح الرقابة.</div></div>
            <Button variant="ghost" size="icon" className="mr-auto text-sidebar-foreground hover:bg-sidebar-accent lg:hidden" onClick={() => setMobileOpen(false)}><X className="size-5" /></Button>
          </div>
          <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 py-6" aria-label="التنقل الرئيسي">
            <p className="mb-3 px-3 text-[11px] font-semibold text-sidebar-muted">مساحة العمل</p>
            {navigation.filter((item) => !item.roles || item.roles.includes(role)).map((item) => <Link key={item.to} to={item.to} onClick={() => setMobileOpen(false)} activeOptions={{ exact: item.to === "/dashboard" }} activeProps={{ className: "bg-sidebar-accent text-sidebar-foreground" }} className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-sidebar-muted transition hover:bg-sidebar-accent hover:text-sidebar-foreground"><item.icon className="size-5" /><span>{item.label}</span></Link>)}
          </nav>
          <div className="m-4 rounded-xl border border-sidebar-border bg-sidebar-accent/50 p-4">
            <div className="flex items-center gap-2 text-xs text-sidebar-muted"><span className="size-2 rounded-full bg-accent" />البيانات متزامنة مباشرة</div>
            <div className="mt-4 flex items-center gap-3"><Link to="/profile" aria-label="فتح ملفي الشخصي"><ProfileAvatar profile={current.data.profile} /></Link><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{current.data.profile?.full_name}</div><div className="mt-0.5 text-xs text-sidebar-muted">{roleLabels[role]}</div></div><button onClick={() => void signOut()} aria-label="تسجيل الخروج" className="text-sidebar-muted hover:text-sidebar-foreground"><LogOut className="size-4" /></button></div>
          </div>
        </aside>
        <header className="sticky top-0 z-20 flex h-20 items-center border-b border-border bg-background/90 px-4 backdrop-blur-lg sm:px-8">
          <Button variant="ghost" size="icon" className="ml-2 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="فتح القائمة"><Menu className="size-5" /></Button>
          <div><h1 className="text-lg font-bold sm:text-xl">{pageName}</h1>{current.data.profile?.show_help !== false && <p className="mt-1 hidden text-xs text-muted-foreground sm:block">إدارة كمية فقط، دون أي بيانات مالية</p>}</div>
          <div className="mr-auto flex items-center gap-2 sm:gap-4">
            <Link to="/counts" className="relative grid size-10 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="تنبيهات فروقات الجرد"><Bell className="size-5" />{alerts > 0 && <span className="absolute left-0 top-0 grid size-5 place-items-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">{alerts}</span>}</Link>
            <div className="hidden h-8 w-px bg-border sm:block" /><span className="hidden text-sm font-semibold text-primary sm:block">{roleLabels[role]}</span>
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8"><Outlet /></main>
        <footer className="flex items-center justify-center gap-2 pb-6 text-xs text-muted-foreground">Brand koga <ChevronLeft className="size-3" /> سجل واضح لكل حركة وعدّ</footer>
      </div>
    </AuthContext.Provider>
  );
}
