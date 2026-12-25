
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bechedaw | Give good things another home",
  description: "A community marketplace for pre-owned goods.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className="font-sans"
        style={{
          fontFamily: "Arial, Helvetica, sans-serif",
          margin: 0,
        }}
      >
        {children}
      </body>
    </html>
  );
}
