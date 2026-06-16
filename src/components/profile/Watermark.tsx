import Link from "next/link";

export function Watermark() {
  return (
    <div className="fixed bottom-4 right-4 z-20 hidden sm:block">
      <Link
        href="/"
        className="surface-card px-3 py-1.5 rounded-lg text-[11px] text-content-3 hover:text-content-2 transition-colors duration-150"
      >
        Create your <span className="text-content-2 font-medium">DevFolio</span>
      </Link>
    </div>
  );
}
