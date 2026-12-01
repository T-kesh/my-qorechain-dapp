import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QoreScan — Post-Quantum Security Intelligence",
  description:
    "Enterprise-grade static analysis for detecting cryptographic vulnerabilities vulnerable to Shor's algorithm in Solidity, Rust, and TypeScript/JavaScript smart contracts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen flex flex-col font-sans bg-charcoal-950 text-zinc-100">
        {children}
      </body>
    </html>
  );
}
