interface SectionLabelProps {
  children: string;
}

export function SectionLabel({ children }: SectionLabelProps) {
  return (
    <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-content-3 mb-3">
      {children}
    </p>
  );
}
