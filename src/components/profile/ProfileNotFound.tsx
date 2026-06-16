"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { ProfileBackButton } from "@/components/profile/ProfileBackButton";

interface ProfileNotFoundProps {
  username: string;
  error?: string;
}

export function ProfileNotFound({ username, error }: ProfileNotFoundProps) {
  const [input, setInput] = useState("");
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (trimmed && /^[a-zA-Z0-9_]{3,20}$/.test(trimmed)) {
      router.push(`/preview/${trimmed}`);
    }
  };

  return (
    <main className="min-h-screen bg-surface flex items-center justify-center px-4">
      <ProfileBackButton />
      <div className="surface-card rounded-xl p-8 text-center max-w-md w-full">
        <h1 className="font-display font-bold text-2xl text-content-1 mb-2">
          User not found
        </h1>
        <p className="text-content-2 mb-1">
          Couldn&apos;t find <span className="font-mono text-accent">@{username}</span>
        </p>
        {error && <p className="text-sm text-content-3 mb-6">{error}</p>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Try another username"
            className="w-full h-10 px-3 rounded-lg bg-surface-subtle border border-line text-sm text-content-1 placeholder:text-content-3 focus:outline-none focus:border-content-3 font-mono"
          />
          <Button type="submit" className="w-full">
            Search
          </Button>
        </form>

        <Link
          href="/"
          className="inline-block mt-4 text-sm text-content-3 hover:text-content-2 transition-colors"
        >
          ← Back to home
        </Link>
      </div>
    </main>
  );
}
