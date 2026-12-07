import { useEffect } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

async function unwrap<T>(promise: PromiseLike<{ data: T | null; error: { message: string } | null }>) {
  const { data, error } = await promise;
  if (error) throw new Error(error.message);
  return data ?? ([] as unknown as T);
}

export const itemsQuery = queryOptions({ queryKey: ["items"], queryFn: () => unwrap(supabase.from("items").select("*").order("name")) });
export const movementsQuery = queryOptions({ queryKey: ["movements"], queryFn: () => unwrap(supabase.from("movements").select("*").order("created_at", { ascending: false }).limit(1000)) });
export const countsQuery = queryOptions({ queryKey: ["counts"], queryFn: () => unwrap(supabase.from("counts").select("*").order("created_at", { ascending: false }).limit(500)) });
export const countItemsQuery = queryOptions({ queryKey: ["count_items"], queryFn: () => unwrap(supabase.from("count_items").select("*").order("updated_at", { ascending: false }).limit(1000)) });
export const profilesQuery = queryOptions({ queryKey: ["profiles"], queryFn: () => unwrap(supabase.from("profiles").select("*").order("full_name")) });
export const rolesQuery = queryOptions({ queryKey: ["roles"], queryFn: () => unwrap(supabase.from("user_roles").select("*")) });
export const auditQuery = queryOptions({ queryKey: ["audit"], queryFn: () => unwrap(supabase.from("audit_log").select("*").order("created_at", { ascending: false }).limit(500)) });

export function useInventoryData() {
  return {
    items: useQuery(itemsQuery),
    movements: useQuery(movementsQuery),
    counts: useQuery(countsQuery),
    countItems: useQuery(countItemsQuery),
  };
}

export function useInventoryRealtime(enabled: boolean) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    let channel = supabase.channel(`inventory-${Math.random().toString(36).slice(2)}`);
    for (const table of ["items", "movements", "counts", "count_items", "profiles", "user_roles"] as const) {
      const key = table === "user_roles" ? "roles" : table;
      channel = channel.on("postgres_changes", { event: "*", schema: "public", table }, () => {
        queryClient.invalidateQueries({ queryKey: [key] });
        if (table === "user_roles" || table === "profiles") queryClient.invalidateQueries({ queryKey: ["current-user"] });
      });
    }
    channel.subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [enabled, queryClient]);
}
