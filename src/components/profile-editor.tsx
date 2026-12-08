import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, LoaderCircle, Save, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "@/lib/inventory";
import { profileSchema, validateProfilePhoto } from "@/lib/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/ui/feedback";

export function ProfileAvatar({ profile, large = false }: { profile: Profile | null; large?: boolean }) {
  const photo = useQuery({
    queryKey: ["profile-photo", profile?.avatar_path],
    enabled: Boolean(profile?.avatar_path),
    staleTime: 45 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("profile-photos").createSignedUrl(profile?.avatar_path ?? "", 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return <div className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-secondary font-bold text-primary ${large ? "size-24 text-3xl" : "size-10 text-sm"}`}>
    {photo.data && photo.data !== failedUrl ? <img className="h-full w-full object-cover" src={photo.data} width={large ? 96 : 40} height={large ? 96 : 40} alt={`صورة ${profile?.full_name ?? "المستخدم"}`} onError={() => setFailedUrl(photo.data ?? null)} /> : profile?.full_name.slice(0, 1) || <UserRound className="size-5" />}
  </div>;
}

export function ProfileEditor({ profile, canUpload, onSaved }: { profile: Profile; canUpload: boolean; onSaved?: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(profile.full_name);
  const [username, setUsername] = useState(profile.username ?? "");
  const [compact, setCompact] = useState(profile.compact_tables);
  const [help, setHelp] = useState(profile.show_help);
  const [file, setFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [error, setError] = useState("");
  const mutation = useMutation({
    mutationFn: async () => {
      const input = profileSchema.safeParse({ full_name: name, username, compact_tables: compact, show_help: help });
      if (!input.success) throw new Error(input.error.issues[0]?.message ?? "راجع بيانات الملف");
      let path = removePhoto ? null : profile.avatar_path;
      let uploadedPath: string | null = null;
      if (file) {
        validateProfilePhoto(file);
        const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
        uploadedPath = `${profile.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from("profile-photos").upload(uploadedPath, file, { contentType: file.type });
        if (uploadError) throw new Error("تعذر رفع الصورة. حاول مجددًا.");
        path = uploadedPath;
      }
      const { data, error: saveError } = await supabase.from("profiles").update({ ...input.data, avatar_path: path }).eq("id", profile.id).select("id").single();
      if (saveError || !data) {
        if (uploadedPath) await supabase.storage.from("profile-photos").remove([uploadedPath]);
        throw new Error(saveError?.code === "23505" ? "اسم المستخدم مستخدم بالفعل؛ اختر اسمًا آخر" : "تعذر حفظ الملف. حاول مجددًا.");
      }
      if (canUpload && profile.avatar_path && path !== profile.avatar_path) await supabase.storage.from("profile-photos").remove([profile.avatar_path]);
    },
    onSuccess: async () => {
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["current-user"] }), queryClient.invalidateQueries({ queryKey: ["profiles"] })]);
      setFile(null); setError(""); toast.success("تم حفظ الملف الشخصي والتفضيلات"); onSaved?.();
    },
    onError: (cause) => setError(cause.message),
  });
  function submit(event: FormEvent) { event.preventDefault(); setError(""); mutation.mutate(); }
  return <form onSubmit={submit} className="space-y-6">
    <div className="flex items-center gap-5"><ProfileAvatar profile={removePhoto ? { ...profile, avatar_path: null } : profile} large /><div className="min-w-0"><h3 className="font-bold">الصورة الشخصية</h3><p className="mt-1 text-xs leading-6 text-muted-foreground">الصورة خاصة بك وبالمدير. PNG أو JPG أو WebP، حتى ٢ ميغابايت.</p>{canUpload && <><label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-input px-3 py-2 text-sm font-semibold"><Camera className="size-4" />اختيار صورة<input aria-label="اختيار صورة" className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" disabled={mutation.isPending} onChange={(event) => { const next = event.target.files?.[0]; if (!next) return; try { validateProfilePhoto(next); setFile(next); setRemovePhoto(false); setError(""); } catch (cause) { setError(cause instanceof Error ? cause.message : "صورة غير صالحة"); event.target.value = ""; } }} /></label>{(file || profile.avatar_path) && <Button variant="ghost" size="sm" disabled={mutation.isPending} onClick={() => { setFile(null); setRemovePhoto(true); }}>إزالة الصورة</Button>}{file && <p className="mt-2 break-all text-xs text-primary">جاهزة للحفظ: {file.name}</p>}</>}</div></div>
    <div className="grid gap-5 sm:grid-cols-2"><div><label htmlFor="profile-name" className="form-label">الاسم الكامل</label><Input id="profile-name" autoComplete="name" required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></div><div><label htmlFor="profile-username" className="form-label">اسم المستخدم</label><Input id="profile-username" required minLength={3} maxLength={30} dir="ltr" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="ahmed_mohamed" /><p className="mt-2 text-xs leading-6 text-muted-foreground">حروف إنجليزية وأرقام وشرطة سفلية؛ لا يغيّر طريقة الدخول بالبريد الإلكتروني.</p></div></div>
    <fieldset className="rounded-xl border border-border p-5"><legend className="px-2 text-sm font-bold">تفضيلات مساحة العمل</legend><div className="space-y-4"><label className="flex cursor-pointer items-center gap-3"><input type="checkbox" checked={compact} onChange={(e) => setCompact(e.target.checked)} className="size-4" /><span className="text-sm">عرض الجداول بشكل مدمج</span></label><label className="flex cursor-pointer items-center gap-3"><input type="checkbox" checked={help} onChange={(e) => setHelp(e.target.checked)} className="size-4" /><span className="text-sm">إظهار النص الإرشادي أعلى مساحة العمل</span></label></div><p className="mt-4 text-xs text-muted-foreground">تُحفظ لحسابك وتُطبّق بعد الحفظ، ولا تغيّر وظيفتك أو صلاحياتك.</p></fieldset>
    {error && <ErrorState message={error} />}<Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}حفظ الملف والتفضيلات</Button>
  </form>;
}