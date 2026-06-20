import { AdminPanel } from "@/components/admin/AdminPanel";
import { requireProtectedSession } from "@/lib/require-protected-session";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { user } = await requireProtectedSession("admin/page");
  return <AdminPanel actorRole={user.role} />;
}
