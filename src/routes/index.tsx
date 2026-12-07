import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Archive, LoaderCircle } from "lucide-react";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "ميزان المخزون | إدارة المخازن والجرد" }, { name: "description", content: "نظام عربي لإدارة كميات المخزون والجرد الثلاثي والرقابة على الحركات." }, { property: "og:title", content: "ميزان المخزون" }, { property: "og:description", content: "إدارة كميات المخزون والجرد والرقابة في نظام عربي مترابط." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: HomeRedirect,
});

function HomeRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => void navigate({ to: data.session ? "/dashboard" : "/auth", replace: true }));
  }, [navigate]);
  return <main className="grid min-h-screen place-items-center bg-background"><div className="text-center"><div className="mx-auto grid size-16 place-items-center rounded-2xl bg-primary text-primary-foreground"><Archive className="size-8" /></div><h1 className="mt-5 text-xl font-bold">ميزان المخزون</h1><p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />جارٍ فتح مساحة العمل…</p></div></main>;
}
