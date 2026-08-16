import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sahay.ai",
  description: "Inclusive AI language learning tutor",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
