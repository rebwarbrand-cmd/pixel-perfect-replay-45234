import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Archive, ArrowLeft, CheckCircle2, ClipboardCheck, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "تسجيل الدخول | ميزان المخزون" }, { name: "description", content: "ادخل إلى لوحة إدارة المخزون والجرد بحسابك وصلاحياتك." }, { property: "og:title", content: "الدخول إلى ميزان المخزون" }, { property: "og:description", content: "حساب مستقل وصلاحيات واضحة لكل مستخدم." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AuthPage,
});

function GoogleMark() {
  return <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;
}

type Mode = "signin" | "signup" | "forgot";
function friendlyError(message: string) {
  if (message.includes("Invalid login")) return "البريد الإلكتروني أو كلمة المرور غير صحيحة";
  if (message.includes("already registered")) return "هذا البريد مسجل بالفعل، جرّب تسجيل الدخول";
  if (message.includes("Password")) return "كلمة المرور يجب أن تكون ٨ أحرف على الأقل";
  return message;
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  useEffect(() => { void supabase.auth.getUser().then(({ data }) => { if (data.user) void navigate({ to: "/dashboard", replace: true }); }); }, [navigate]);

  async function submit(event: FormEvent) {
    event.preventDefault(); setLoading(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        toast.success("أرسلنا رابط إعادة التعيين إلى بريدك"); setMode("signin"); return;
      }
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: window.location.origin } });
        if (error) throw error;
        setConfirmation(true); return;
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await navigate({ to: "/dashboard" });
    } catch (error) { toast.error(friendlyError(error instanceof Error ? error.message : "تعذر إكمال العملية")); }
    finally { setLoading(false); }
  }

  async function social(provider: "google" | "lovable") {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) { toast.error(result.error.message); setLoading(false); return; }
    if (result.redirected) return;
    await navigate({ to: "/dashboard" });
  }

  return <main className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
    <section className="auth-pattern relative hidden overflow-hidden p-12 text-sidebar-foreground lg:flex lg:flex-col lg:justify-between">
      <div className="relative z-10 flex items-center gap-3"><div className="grid size-12 place-items-center rounded-xl bg-accent text-accent-foreground"><Archive className="size-7" /></div><div><div className="font-display text-xl font-bold">ميزان المخزون</div><div className="mt-1 text-xs text-sidebar-muted">نظام المخازن والجرد الكمي</div></div></div>
      <div className="relative z-10 max-w-xl"><p className="mb-5 text-sm font-semibold text-accent">كل كمية لها أثر. وكل قرار له مسؤول.</p><h1 className="font-display text-4xl font-bold leading-[1.6]">مخزونك واضح،<br />وجردك بلا مساحات رمادية.</h1><p className="mt-6 max-w-lg text-base leading-8 text-sidebar-muted">ثلاث لوحات مترابطة لأمين المخزن والمحاسب والمدير، مع مقارنة تلقائية وسجل تدقيق لا يترك تعديلًا دون أثر.</p>
        <div className="mt-10 grid grid-cols-3 gap-3">{[{ icon: ClipboardCheck, text: "جرد ثلاثي" }, { icon: ShieldCheck, text: "صلاحيات دقيقة" }, { icon: CheckCircle2, text: "اعتماد موثّق" }].map((item) => <div key={item.text} className="rounded-xl border border-sidebar-border bg-sidebar-accent/50 p-4"><item.icon className="mb-3 size-5 text-accent" /><span className="text-sm font-medium">{item.text}</span></div>)}</div>
      </div>
      <p className="relative z-10 text-xs text-sidebar-muted">للأعداد والكميات فقط — لا أسعار ولا حسابات مالية</p>
      <div className="absolute -left-32 -top-32 size-96 rounded-full border-[60px] border-sidebar-accent/50" /><div className="absolute -bottom-44 -right-24 size-[30rem] rounded-full border-[90px] border-sidebar-accent/40" />
    </section>
    <section className="flex items-center justify-center px-5 py-10 sm:px-10">
      <div className="w-full max-w-md animate-rise">
        <div className="mb-8 flex items-center gap-3 lg:hidden"><div className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground"><Archive className="size-6" /></div><div className="font-display text-lg font-bold">ميزان المخزون</div></div>
        {confirmation ? <div className="surface-card p-8 text-center"><div className="mx-auto grid size-16 place-items-center rounded-full bg-success text-success-foreground"><Mail className="size-7" /></div><h2 className="mt-6 text-xl font-bold">تحقق من بريدك الإلكتروني</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">أرسلنا رابط التأكيد إلى <strong className="text-foreground">{email}</strong>. افتح الرابط ثم عد لتسجيل الدخول.</p><Button className="mt-6 w-full" onClick={() => { setConfirmation(false); setMode("signin"); }}>العودة لتسجيل الدخول<ArrowLeft className="size-4" /></Button></div> : <>
          <p className="text-sm font-semibold text-primary">{mode === "signup" ? "ابدأ بإدارة مخزنك" : mode === "forgot" ? "استعادة الوصول" : "مرحبًا بعودتك"}</p>
          <h2 className="mt-2 text-2xl font-bold">{mode === "signup" ? "إنشاء حساب جديد" : mode === "forgot" ? "إعادة تعيين كلمة المرور" : "تسجيل الدخول إلى حسابك"}</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{mode === "signup" ? "أول حساب في النظام يتولى صلاحية المدير العام ليتمكن من دعوة بقية الفريق." : mode === "forgot" ? "أدخل بريدك وسنرسل لك رابطًا آمنًا لإعادة التعيين." : "استخدم بيانات حسابك للوصول إلى لوحة المهام والصلاحيات الخاصة بك."}</p>
          <form onSubmit={submit} className="mt-8 space-y-5">
            {mode === "signup" && <div><label htmlFor="name" className="form-label">الاسم الكامل</label><Input id="name" required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: أحمد محمد" autoComplete="name" /></div>}
            <div><label htmlFor="email" className="form-label">البريد الإلكتروني</label><div className="relative"><Mail className="pointer-events-none absolute right-3.5 top-3 size-4 text-muted-foreground" /><Input id="email" type="email" required maxLength={255} dir="ltr" className="pr-10 text-left" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" autoComplete="email" /></div></div>
            {mode !== "forgot" && <div><div className="flex items-center justify-between"><label htmlFor="password" className="form-label">كلمة المرور</label>{mode === "signin" && <button type="button" className="mb-2 text-xs font-semibold text-primary" onClick={() => setMode("forgot")}>نسيت كلمة المرور؟</button>}</div><div className="relative"><LockKeyhole className="pointer-events-none absolute right-3.5 top-3 size-4 text-muted-foreground" /><Input id="password" type={showPassword ? "text" : "password"} required minLength={8} dir="ltr" className="px-10 text-left" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete={mode === "signup" ? "new-password" : "current-password"} /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"} className="absolute left-3 top-3 text-muted-foreground">{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div></div>}
            <Button type="submit" size="lg" className="w-full" disabled={loading}>{loading && <LoaderCircle className="size-4 animate-spin" />}{mode === "signup" ? "إنشاء الحساب" : mode === "forgot" ? "إرسال رابط الاستعادة" : "دخول إلى النظام"}<ArrowLeft className="size-4" /></Button>
          </form>
          {mode !== "forgot" && <><div className="my-6 flex items-center gap-4"><span className="h-px flex-1 bg-border" /><span className="text-xs text-muted-foreground">أو تابع باستخدام</span><span className="h-px flex-1 bg-border" /></div><div className="grid gap-3 sm:grid-cols-2"><Button variant="oauth" size="lg" onClick={() => void social("google")} disabled={loading}><GoogleMark />المتابعة عبر Google</Button><Button variant="oauth" size="lg" onClick={() => void social("lovable")} disabled={loading}><LovableMark className="size-[18px]" />المتابعة عبر Lovable</Button></div></>}
          <p className="mt-7 text-center text-sm text-muted-foreground">{mode === "signin" ? "لا تملك حسابًا؟" : "لديك حساب بالفعل؟"} <button className="font-semibold text-primary hover:underline" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>{mode === "signin" ? "إنشاء حساب" : "تسجيل الدخول"}</button></p>
        </>}
      </div>
    </section>
  </main>;
}
