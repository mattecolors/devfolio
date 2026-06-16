import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-surface flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="font-display text-6xl font-extrabold text-content-1 mb-4">
          404
        </h1>
        <p className="text-content-2 mb-8">
          This profile doesn&apos;t exist or the username is invalid.
        </p>
        <Link href="/">
          <Button>Back to DevFolio</Button>
        </Link>
      </div>
    </main>
  );
}
