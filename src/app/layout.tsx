// layout.tsx — src/app/layout.tsx
import type { Metadata, Viewport } from "next";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "DiXe · Đi xe riêng. Trọn đường an tâm.",
  description: "DiXe — xe riêng với chauffeur nói tiếng Việt tại Orange County và khắp California. Private rides with Vietnamese-speaking chauffeurs.",
  applicationName: "DiXe",
  appleWebApp: { capable: true, title: "DiXe", statusBarStyle: "black" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0d1b1e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
