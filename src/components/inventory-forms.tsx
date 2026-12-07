import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { movementLabels, type Item, type MovementType } from "@/lib/inventory";
import { useCurrentUser } from "@/lib/auth-context";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";

export function ItemDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ sku: "", name: "", category: "", unit: "قطعة", min: "0" });
  const mutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("create_item", { p_sku: form.sku, p_name: form.name, p_category: form.category, p_unit: form.unit, p_min_quantity: Number(form.min) });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["items"] }); toast.success("تمت إضافة الصنف"); setForm({ sku: "", name: "", category: "", unit: "قطعة", min: "0" }); onClose(); },
    onError: (error) => toast.error(error.message),
  });
  function submit(event: FormEvent) { event.preventDefault(); mutation.mutate(); }
  return <Dialog open={open} onClose={onClose} title="إضافة صنف جديد" description="سجّل بيانات التعريف والوحدة والحد الأدنى. يبدأ الرصيد بصفر وتُبنى الكمية من الحركات."><form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
    <div><label className="form-label" htmlFor="item-name">اسم الصنف</label><Input id="item-name" required minLength={2} maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="مثال: ورق تغليف" /></div>
    <div><label className="form-label" htmlFor="item-sku">رمز الصنف</label><Input id="item-sku" required minLength={2} maxLength={40} dir="ltr" className="text-left" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="PKG-001" /></div>
    <div><label className="form-label" htmlFor="item-category">المجموعة</label><Input id="item-category" required minLength={2} maxLength={80} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="مواد التغليف" /></div>
    <div><label className="form-label" htmlFor="item-unit">وحدة القياس</label><Input id="item-unit" required maxLength={30} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="قطعة، كرتونة، كغم" /></div>
    <div className="sm:col-span-2"><label className="form-label" htmlFor="item-min">حد التنبيه الأدنى</label><Input id="item-min" type="number" required min="0" step="0.001" value={form.min} onChange={(e) => setForm({ ...form, min: e.target.value })} /><p className="mt-2 text-xs text-muted-foreground">يظهر تنبيه عندما تصل الكمية الحالية إلى هذا الحد أو أقل.</p></div>
    <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={mutation.isPending}>{mutation.isPending && <LoaderCircle className="size-4 animate-spin" />}حفظ الصنف</Button><Button variant="outline" onClick={onClose}>إلغاء</Button></div>
  </form></Dialog>;
}

export function MovementDialog({ open, onClose, items, defaultItem }: { open: boolean; onClose: () => void; items: Item[]; defaultItem?: string }) {
  const queryClient = useQueryClient();
  const [itemId, setItemId] = useState(defaultItem ?? "");
  const [type, setType] = useState<Exclude<MovementType, "adjustment">>("in");
  const [quantity, setQuantity] = useState("1");
  const [notes, setNotes] = useState("");
  useEffect(() => { if (open) { setItemId(defaultItem ?? items[0]?.id ?? ""); setQuantity("1"); setNotes(""); } }, [open, defaultItem, items]);
  const mutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("record_movement", { p_item_id: itemId, p_type: type, p_quantity: Number(quantity), p_notes: notes });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["items"] }); void queryClient.invalidateQueries({ queryKey: ["movements"] }); toast.success("سُجلت الحركة وتحدثت الكمية فورًا"); onClose(); },
    onError: (error) => toast.error(error.message),
  });
  function submit(event: FormEvent) { event.preventDefault(); mutation.mutate(); }
  return <Dialog open={open} onClose={onClose} title="تسجيل حركة كمية" description="تُحفظ الحركة باسمك ووقتها، ولا يمكن تعديلها أو حذفها بعد تسجيلها."><form onSubmit={submit} className="space-y-4">
    <div><label className="form-label" htmlFor="movement-item">الصنف</label><Select id="movement-item" required value={itemId} onChange={(e) => setItemId(e.target.value)}><option value="" disabled>اختر الصنف</option>{items.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.sku}</option>)}</Select></div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{(["in", "out", "damaged", "missing"] as const).map((value) => <button type="button" key={value} onClick={() => setType(value)} className={`rounded-xl border px-2 py-3 text-sm font-semibold transition ${type === value ? "border-primary bg-secondary text-primary" : "border-input bg-card text-muted-foreground hover:bg-muted"}`}>{movementLabels[value]}</button>)}</div>
    <div><label className="form-label" htmlFor="movement-quantity">الكمية</label><Input id="movement-quantity" type="number" required min="0.001" step="0.001" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></div>
    <div><label className="form-label" htmlFor="movement-notes">ملاحظات الحركة</label><Textarea id="movement-notes" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="المصدر أو الجهة أو سبب التالف والمفقود…" /></div>
    <div className="flex gap-2"><Button type="submit" disabled={mutation.isPending || !itemId}>{mutation.isPending && <LoaderCircle className="size-4 animate-spin" />}تسجيل الحركة</Button><Button variant="outline" onClick={onClose}>إلغاء</Button></div>
  </form></Dialog>;
}

export function CountRequestDialog({ open, onClose, items }: { open: boolean; onClose: () => void; items: Item[] }) {
  const { role } = useCurrentUser();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<"regular" | "surprise">("regular");
  const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => { if (open) { setTitle(""); setSelected([]); setKind("regular"); } }, [open]);
  const mutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("create_count", { p_title: title, p_kind: kind, p_item_ids: selected });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["counts"] }); void queryClient.invalidateQueries({ queryKey: ["count_items"] }); toast.success("أُرسل طلب الجرد إلى أمين المخزن"); onClose(); },
    onError: (error) => toast.error(error.message),
  });
  function submit(event: FormEvent) { event.preventDefault(); if (!selected.length) { toast.error("اختر صنفًا واحدًا على الأقل"); return; } mutation.mutate(); }
  return <Dialog open={open} onClose={onClose} title={kind === "surprise" ? "إنشاء جرد مفاجئ" : "طلب جرد جديد"} description="اختر مادة أو مجموعة مواد. تُحفظ الكمية الدفترية الحالية للمقارنة عند بدء الجرد." wide><form onSubmit={submit} className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2"><div><label className="form-label" htmlFor="count-title">عنوان الجرد</label><Input id="count-title" required minLength={3} maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="جرد مواد التغليف — ديسمبر" /></div><div><label className="form-label" htmlFor="count-kind">نوع الجرد</label><Select id="count-kind" value={kind} onChange={(e) => setKind(e.target.value as "regular" | "surprise")}><option value="regular">جرد دوري مخطط</option>{role === "manager" && <option value="surprise">جرد مفاجئ</option>}</Select></div></div>
    <div><div className="mb-3 flex items-center justify-between"><label className="form-label mb-0">الأصناف المشمولة</label><button type="button" className="text-xs font-semibold text-primary" onClick={() => setSelected(selected.length === items.length ? [] : items.map((item) => item.id))}>{selected.length === items.length ? "إلغاء تحديد الكل" : "تحديد كل الأصناف"}</button></div><div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-border p-3">{items.map((item) => <label key={item.id} className="flex cursor-pointer items-center gap-3 rounded-lg p-2 hover:bg-muted"><input type="checkbox" className="size-4 accent-[var(--color-primary)]" checked={selected.includes(item.id)} onChange={() => setSelected(selected.includes(item.id) ? selected.filter((id) => id !== item.id) : [...selected, item.id])} /><span className="flex-1 text-sm font-medium">{item.name}</span><span className="text-xs text-muted-foreground">{item.sku}</span></label>)}</div></div>
    <div className="flex gap-2"><Button type="submit" disabled={mutation.isPending}>{mutation.isPending && <LoaderCircle className="size-4 animate-spin" />}إرسال طلب الجرد</Button><Button variant="outline" onClick={onClose}>إلغاء</Button></div>
  </form></Dialog>;
}
