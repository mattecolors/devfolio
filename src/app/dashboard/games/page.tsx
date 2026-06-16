import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { serializeGame } from "@/lib/game-sync";
import { GamesManager } from "@/components/dashboard/GamesManager";
import { redirect } from "next/navigation";

export default async function DashboardGamesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const games = await prisma.game.findMany({
    where: { userId: session.user.id },
    orderBy: { sortOrder: "asc" },
  });

  return (
    <GamesManager initialGames={games.map(serializeGame)} />
  );
}
