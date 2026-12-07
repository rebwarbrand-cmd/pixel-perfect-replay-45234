import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { KeyRound, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "كلمة مرور جديدة | ميزان المخزون" }, { name: "description", content: "تعيين كلمة مرور جديدة لحساب ميزان المخزون." }, { property: "og:title", content: "إعادة تعيين كلمة المرور" }, { property: "og:description", content: "استعادة آمنة للوصول إلى حسابك." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [valid, setValid] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    setValid(params.get("type") === "recovery");
  }, []);
  async function submit(event: FormEvent) {
    event.preventDefault(); setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    toast.success("تم تحديث كلمة المرور"); await navigate({ to: "/dashboard" });
  }
  return <main className="grid min-h-screen place-items-center bg-background p-5"><section className="surface-card w-full max-w-md p-8"><div className="grid size-12 place-items-center rounded-xl bg-secondary text-primary"><KeyRound className="size-6" /></div><h1 className="mt-6 text-xl font-bold">تعيين كلمة مرور جديدة</h1>{valid === null ? <LoaderCircle className="mt-6 size-5 animate-spin" /> : valid ? <form onSubmit={submit} className="mt-6"><label className="form-label" htmlFor="new-password">كلمة المرور الجديدة</label><Input id="new-password" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /><p className="mt-2 text-xs text-muted-foreground">استخدم ٨ أحرف على الأقل.</p><Button type="submit" className="mt-5 w-full" disabled={loading}>{loading && <LoaderCircle className="size-4 animate-spin" />}حفظ كلمة المرور</Button></form> : <div><p className="mt-4 text-sm leading-7 text-muted-foreground">رابط الاستعادة غير صالح أو منتهي. اطلب رابطًا جديدًا من صفحة الدخول.</p><Button variant="outline" className="mt-5" onClick={() => void navigate({ to: "/auth" })}>العودة لتسجيل الدخول</Button></div>}</section></main>;
}
