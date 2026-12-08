import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/feedback";

export function DataError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return <div className="space-y-4"><ErrorState message={error instanceof Error ? error.message : "تعذر تحميل البيانات"} /><Button onClick={() => { void router.invalidate(); reset(); }}>إعادة المحاولة</Button></div>;
}
export function DataNotFound() {
  return <div className="surface-card p-8 text-center"><h2 className="text-xl font-bold">السجل غير موجود أو غير متاح لحسابك</h2><Link to="/dashboard" className="mt-5 inline-block text-primary">العودة للوحة المتابعة</Link></div>;
}