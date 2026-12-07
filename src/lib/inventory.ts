import type { Database, Tables } from "@/integrations/supabase/types";

export type Role = Database["public"]["Enums"]["app_role"];
export type MovementType = Database["public"]["Enums"]["movement_type"];
export type CountStatus = Database["public"]["Enums"]["count_status"];
export type Item = Tables<"items">;
export type Movement = Tables<"movements">;
export type InventoryCount = Tables<"counts">;
export type CountItem = Tables<"count_items">;
export type Profile = Tables<"profiles">;
export type UserRole = Tables<"user_roles">;
export type AuditEntry = Tables<"audit_log">;

export const roleLabels: Record<Role, string> = {
  storekeeper: "أمين المخزن",
  accountant: "المحاسب الرئيسي",
  manager: "المدير العام",
};

export const movementLabels: Record<MovementType, string> = {
  in: "إدخال",
  out: "إخراج",
  damaged: "تالف",
  missing: "مفقود",
  adjustment: "تسوية جرد",
};

export const countStatusLabels: Record<CountStatus, string> = {
  pending_storekeeper: "بانتظار أمين المخزن",
  under_review: "قيد مراجعة المحاسب",
  pending_manager: "بانتظار اعتماد المدير",
  returned: "معاد للتدقيق",
  approved: "معتمد",
  rejected: "مرفوض",
};

export const quantityFormatter = new Intl.NumberFormat("ar", { maximumFractionDigits: 3 });
export const formatQuantity = (value: number | null) => value === null ? "—" : quantityFormatter.format(value);
export const formatDate = (value: string | null) => value ? new Intl.DateTimeFormat("ar", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "—";

export function movementResult(type: MovementType, before: number, quantity: number) {
  if (!Number.isFinite(quantity) || quantity <= 0) throw new Error("الكمية يجب أن تكون أكبر من صفر");
  const result = type === "in" ? before + quantity : before - quantity;
  if (result < 0) throw new Error("لا يمكن أن يصبح الرصيد أقل من صفر");
  return result;
}

export type CountComparison = { matched: boolean; difference: number | null; values: number[] };
export function compareCounts(values: Array<number | null>): CountComparison {
  const present = values.filter((value): value is number => value !== null);
  if (present.length < 2) return { matched: true, difference: null, values: present };
  const difference = Math.max(...present) - Math.min(...present);
  return { matched: difference === 0, difference, values: present };
}

export function approvedQuantity(entry: Pick<CountItem, "storekeeper_count" | "accountant_count" | "manager_count">) {
  return entry.manager_count ?? entry.accountant_count ?? entry.storekeeper_count;
}

export type Permission = "add_item" | "record_movement" | "request_count" | "surprise_count" | "record_physical" | "review_count" | "record_independent" | "approve_count" | "manage_users" | "view_audit" | "investigate";
const permissions: Record<Role, Permission[]> = {
  storekeeper: ["add_item", "record_movement", "record_physical"],
  accountant: ["request_count", "review_count", "investigate"],
  manager: ["add_item", "record_movement", "request_count", "surprise_count", "record_independent", "approve_count", "manage_users", "view_audit", "investigate"],
};
export const can = (role: Role, permission: Permission) => permissions[role].includes(permission);

export function csvDownload(filename: string, headers: string[], rows: Array<Array<string | number | null>>) {
  const escape = (value: string | number | null) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const content = "\uFEFF" + [headers, ...rows].map((row) => row.map(escape).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
