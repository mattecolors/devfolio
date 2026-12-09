interface SectionLabelProps {
  children: string;
}

export function SectionLabel({ children }: SectionLabelProps) {
  return (
    <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.22em] text-content-3 mb-4">
      <span className="w-1.5 h-1.5 rounded-[2px] bg-accent rotate-45" aria-hidden />
      {children}
    </p>
  );
}
