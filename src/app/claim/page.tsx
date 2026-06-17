import { auth } from "@/auth";
import { ClientRedirect } from "@/components/navigation/ClientRedirect";

export default async function ClaimPage() {
  const session = await auth();
  if (session?.user) {
    return <ClientRedirect href="/dashboard" />;
  }
  return <ClientRedirect href="/login" />;
}
