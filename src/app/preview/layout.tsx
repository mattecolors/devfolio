import type { Metadata } from "next";

export const metadata: Metadata = {
  icons: {
    icon: "/favicon.svg",
  },
};

export default function PreviewLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
