import Link from "next/link";

export function Watermark() {
  return (
    <div className="fixed bottom-4 right-4 z-20 hidden sm:block">
      <Link
        href="/"
        className="glass px-3 py-1.5 rounded-full text-[11px] text-slate-500 hover:text-teal transition-colors duration-200"
      >
        Create your <span className="text-slate-400 font-medium">DevFolio</span>
      </Link>
    </div>
  );
}
