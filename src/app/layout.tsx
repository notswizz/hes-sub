import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Horizon Energy South - Sub Portal",
  description: "Subcontractor job management portal",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Horizon Sub",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0a0f1a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#0a0f1a] text-gray-100">
        {children}
      </body>
    </html>
  );
}
