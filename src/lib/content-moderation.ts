import {
  RegExpMatcher,
  englishDataset,
  englishRecommendedTransformers,
} from "obscenity";
import { prisma } from "@/lib/prisma";

const matcher = new RegExpMatcher({
  ...englishDataset.build(),
  ...englishRecommendedTransformers,
});

const SLUG_BLOCKLIST = [
  "nigger",
  "nigga",
  "faggot",
  "fag",
  "retard",
  "kike",
  "chink",
  "spic",
  "tranny",
  "rape",
  "nazi",
  "hitler",
];

export const CONTENT_REJECTED_MESSAGE =
  "This content isn't allowed, please revise";

function normalizeForSlugCheck(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function isSlugAllowed(slug: string): boolean {
  const normalized = normalizeForSlugCheck(slug);
  if (!normalized) return false;
  return !SLUG_BLOCKLIST.some(
    (term) => normalized.includes(term) || term.includes(normalized)
  );
}

export function isTextAllowed(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  return !matcher.hasMatch(trimmed);
}

export function validateUserText(
  text: string,
  options?: { slug?: boolean }
): { ok: true } | { ok: false; message: string } {
  if (options?.slug && !isSlugAllowed(text)) {
    return { ok: false, message: CONTENT_REJECTED_MESSAGE };
  }
  if (!isTextAllowed(text)) {
    return { ok: false, message: CONTENT_REJECTED_MESSAGE };
  }
  return { ok: true };
}

export async function logFlaggedContent(input: {
  userId: string;
  field: string;
  content: string;
}) {
  await prisma.flaggedContentLog.create({
    data: {
      userId: input.userId,
      field: input.field,
      content: input.content.slice(0, 2000),
    },
  });
}

export async function rejectIfFlagged(input: {
  userId: string;
  field: string;
  content: string;
  slug?: boolean;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const result = validateUserText(input.content, { slug: input.slug });
  if (!result.ok) {
    await logFlaggedContent({
      userId: input.userId,
      field: input.field,
      content: input.content,
    });
  }
  return result;
}

export function validateThemeContent(theme: {
  bio?: string;
  tagline?: string;
  customSections?: { title?: string; content?: string }[];
}): { ok: true } | { ok: false; field: string; message: string } {
  if (theme.bio !== undefined) {
    const r = validateUserText(theme.bio);
    if (!r.ok) return { ok: false, field: "bio", message: r.message };
  }
  if (theme.tagline !== undefined) {
    const r = validateUserText(theme.tagline);
    if (!r.ok) return { ok: false, field: "tagline", message: r.message };
  }
  for (const section of theme.customSections ?? []) {
    if (section.title) {
      const r = validateUserText(section.title);
      if (!r.ok) return { ok: false, field: "section.title", message: r.message };
    }
    if (section.content) {
      const r = validateUserText(section.content);
      if (!r.ok) return { ok: false, field: "section.content", message: r.message };
    }
  }
  return { ok: true };
}
