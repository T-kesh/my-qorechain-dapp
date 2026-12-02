import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  ),
  title: "QoreScan — Quantum Migration Lab",
  description:
    "Inspect classical cryptography privately, plan a post-quantum migration, and verify report fingerprints on QoreChain testnet. Independent community tooling.",
  icons: { icon: "/icon.svg" },
  openGraph: {
    title: "QoreScan — Find the risk. Prove the progress.",
    description:
      "Private code inspection. Actionable migration plans. Verifiable evidence.",
    images: ["/featured.png"],
  },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
