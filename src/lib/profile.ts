import { z } from "zod";

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, "أدخل اسمًا من حرفين على الأقل").max(100),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,30}$/, "اسم المستخدم: ٣–٣٠ حرفًا إنجليزيًا أو رقمًا أو شرطة سفلية"),
  compact_tables: z.boolean(),
  show_help: z.boolean(),
});

export function validateProfilePhoto(file: Pick<File, "size" | "type">) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("اختر صورة PNG أو JPG أو WebP");
  if (file.size > 2 * 1024 * 1024) throw new Error("حجم الصورة يجب ألا يتجاوز ٢ ميغابايت");
  if (!file.size) throw new Error("الصورة فارغة");
}