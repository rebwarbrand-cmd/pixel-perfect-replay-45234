import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const inviteSchema = z.object({
  email: z.string().trim().email().max(255),
  fullName: z.string().trim().min(2).max(100),
  role: z.enum(["storekeeper", "accountant", "manager"]),
  origin: z.string().url().max(500),
});

export const inviteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inviteSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isManager } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "manager" });
    if (!isManager) throw new Error("إدارة المستخدمين متاحة للمدير العام فقط");
    const origin = new URL(data.origin);
    if (origin.origin !== data.origin || !["https:", "http:"].includes(origin.protocol)) throw new Error("عنوان العودة غير صالح");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: invited, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, { data: { full_name: data.fullName }, redirectTo: data.origin });
    if (error) throw new Error(error.message);
    if (!invited.user) throw new Error("تعذر إنشاء الدعوة");
    const { error: roleError } = await supabaseAdmin.from("user_roles").upsert({ user_id: invited.user.id, role: data.role }, { onConflict: "user_id" });
    if (roleError) throw new Error("أُرسلت الدعوة، لكن تعذر تعيين الصلاحية. حدّثها من قائمة المستخدمين.");
    return { id: invited.user.id };
  });
