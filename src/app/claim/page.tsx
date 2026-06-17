import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function ClaimPage() {
  const session = await auth();
  if (session?.user) {
    redirect("/dashboard");
  }
  redirect("/login");
}
