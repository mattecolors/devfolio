import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { LogoMark } from "@/components/ui/LogoMark";

export default function NotFound() {
  return (
    <main className="relative min-h-[calc(100dvh-3.5rem)] bg-surface flex items-center justify-center px-4 overflow-hidden">
      <div className="absolute inset-0 blueprint pointer-events-none" aria-hidden />
      <div
        className="absolute left-1/2 top-1/2 w-[800px] h-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(closest-side, var(--glow), transparent)" }}
        aria-hidden
      />
      <div className="relative text-center df-rise">
        <LogoMark className="w-12 h-12 mx-auto mb-6 -rotate-6" />
        <h1 className="font-display font-semibold tracking-[-0.06em] leading-none text-[clamp(6rem,18vw,11rem)] text-gradient-accent">
          404
        </h1>
        <p className="mt-4 text-content-2 text-[15px] max-w-sm mx-auto">
          This profile doesn&apos;t exist or the username is invalid.
        </p>
        <Link href="/" className="inline-block mt-8">
          <Button size="lg">Back to DevFolio</Button>
        </Link>
      </div>
    </main>
  );
}
