import Link from "next/link";

export function ProfileBackButton() {
  return (
    <Link
      href="/"
      className="fixed top-4 left-4 z-50 px-3 py-1.5 rounded-lg bg-surface-raised/90 border border-line text-sm text-content-2 hover:text-content-1 backdrop-blur-sm transition-colors duration-150"
    >
      ← DevFolio
    </Link>
  );
}
