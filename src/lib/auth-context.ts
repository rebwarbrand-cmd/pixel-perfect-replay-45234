import { createContext, useContext } from "react";
import type { Profile, Role } from "@/lib/inventory";

export type CurrentUser = { id: string; email: string; profile: Profile | null; role: Role | null };
export const AuthContext = createContext<CurrentUser | null>(null);
export function useCurrentUser() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("يجب استخدام المستخدم داخل لوحة النظام");
  return value;
}
