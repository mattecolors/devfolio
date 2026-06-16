import { prisma } from "@/lib/prisma";
import { getUserById, getUserGroupRoles, getGroupInfo } from "@/lib/roblox";
import { assessGroupRoleTrust } from "@/lib/group-roles";

export async function verifyGameForUser(
  userId: string,
  gameId: string
): Promise<{ status: string; score?: number; reason?: string }> {
  const [user, game] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.game.findFirst({ where: { id: gameId, userId } }),
  ]);

  if (!user || !game) {
    throw new Error("NOT_FOUND");
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    await prisma.game.update({
      where: { id: gameId },
      data: {
        verificationStatus: game.isGroupGame ? "claimed" : "verified",
        verificationScore: game.isGroupGame ? 40 : 85,
        verificationReason: "Auto-verified (AI key not configured)",
      },
    });
    return { status: "skipped", reason: "No API key" };
  }

  let robloxUser;
  let groups: Awaited<ReturnType<typeof getUserGroupRoles>> = [];

  try {
    robloxUser = await getUserById(parseInt(user.robloxId, 10));
    groups = await getUserGroupRoles(parseInt(user.robloxId, 10));
  } catch {
    throw new Error("ROBLOX_UNAVAILABLE");
  }

  const gameDetailsRes = await fetch(
    `https://games.roblox.com/v1/games?universeIds=${game.universeId}`,
    { headers: { Accept: "application/json" } }
  );
  const gameDetails = gameDetailsRes.ok
    ? ((await gameDetailsRes.json()) as {
        data?: {
          name: string;
          description?: string;
          creator?: { id: number; name: string; type: string };
          created?: string;
        }[];
      })
    : { data: [] };
  const detail = gameDetails.data?.[0];

  let groupContext = "";
  if (game.isGroupGame) {
    const userRole = game.groupName
      ? groups.find((g) => g.group.name === game.groupName)
      : groups[0];
    const groupId = game.groupId
      ? parseInt(game.groupId, 10)
      : userRole?.group.id;

    if (groupId && userRole) {
      const groupInfo = await getGroupInfo(groupId);
      if (groupInfo) {
        const trust = assessGroupRoleTrust({
          roleName: userRole.role.name,
          roleRank: userRole.role.rank,
          userId: parseInt(user.robloxId, 10),
          groupOwnerId: groupInfo.owner.userId,
        });
        groupContext = `
Group verification context:
- Group owner userId: ${groupInfo.owner.userId}
- Group member count: ${groupInfo.memberCount}
- User's role name: ${userRole.role.name}
- User's role rank: ${userRole.role.rank} (0-255 scale; rank 1 is default member)
- Trust assessment: ${trust.trustLevel}
- Include in verification: ${trust.includeInVerification}
NOTE: A "rank 1 Owner" in a large group is almost certainly a joke-rename of the default member rank.`;
      }
    }
  }

  const prompt = `You are verifying whether a Roblox developer genuinely contributed to a game.

User info:
- Username: ${user.robloxUsername}
- Roblox ID: ${user.robloxId}
- Account created: ${robloxUser.created}
- Groups and roles: ${JSON.stringify(groups.map((g) => ({ group: g.group.name, role: g.role.name, rank: g.role.rank })))}
${groupContext}
Game info:
- Title: ${game.title}
- Universe ID: ${game.universeId}
- Creator type: ${detail?.creator?.type ?? "Unknown"}
- Creator ID: ${detail?.creator?.id ?? "Unknown"}
- Creator name: ${detail?.creator?.name ?? "Unknown"}
- Game created: ${detail?.created ?? "Unknown"}
- Description: ${detail?.description?.slice(0, 200) ?? ""}
- Is group game in portfolio: ${game.isGroupGame}
- Group name: ${game.groupName ?? "N/A"}

Determine if this user genuinely contributed to this game.
Respond ONLY with valid JSON:
{
  "score": <0-100>,
  "confidence": "<high|medium|low>",
  "verified": <true|false>,
  "reason": "<one sentence explanation>"
}`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 500,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    throw new Error(`Anthropic API ${res.status}`);
  }

  const json = (await res.json()) as {
    content?: { type: string; text: string }[];
  };
  const text = json.content?.[0]?.text ?? "";
  const match = text.match(/\{[\s\S]*\}/);
  const parsed = match
    ? (JSON.parse(match[0]) as {
        score: number;
        verified: boolean;
        reason: string;
      })
    : { score: 50, verified: false, reason: "Could not parse AI response" };

  const score = Math.min(100, Math.max(0, parsed.score ?? 50));
  let status = "claimed";
  if (score >= 70) status = "verified";
  else if (score >= 50) status = "contributor";

  await prisma.game.update({
    where: { id: gameId },
    data: {
      verificationScore: score,
      verificationStatus: status,
      verificationReason: parsed.reason ?? "",
    },
  });

  return { status, score, reason: parsed.reason };
}

export async function triggerPendingVerifications(userId: string): Promise<void> {
  const pending = await prisma.game.findMany({
    where: { userId, verificationStatus: "pending" },
    select: { id: true },
    take: 20,
  });

  for (const game of pending) {
    try {
      await verifyGameForUser(userId, game.id);
    } catch (err) {
      console.error("[verify-game]", game.id, err);
    }
  }
}
