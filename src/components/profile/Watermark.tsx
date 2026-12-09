import Link from "next/link";
import { LogoMark } from "@/components/ui/LogoMark";

export function Watermark() {
  return (
    <div className="fixed bottom-5 right-5 z-20 hidden sm:block">
      <Link
        href="/"
        className="group inline-flex items-center gap-2 h-10 pl-2 pr-4 rounded-full glass border border-line text-[12px] text-content-2 hover:text-content-1 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.5)] transition-all duration-300 hover:-translate-y-0.5"
      >
        <LogoMark className="w-6 h-6 transition-transform duration-500 group-hover:-rotate-6" />
        Make your own <span className="font-semibold text-content-1">DevFolio</span>
      </Link>
    </div>
  );
}
