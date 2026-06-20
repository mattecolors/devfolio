import { loadSessionUser } from "@/lib/admin-auth";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const result = await loadSessionUser();
  if (!result) redirect("/login?callbackUrl=/admin");

  return <AdminPanel actorRole={result.user.role} />;
}
