import type { Metadata, Viewport } from "next";
import { site } from "@/content/site";
import "@/styles/design.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Indian wedding invitations, made for you | InvitesIn3D", template: "%s | InvitesIn3D" },
  description: site.description,
  openGraph: { siteName: site.name, locale: "en_IN", type: "website", images: [{ url: "/images/share.jpg", width: 1200, height: 630 }] },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <a href="#main" className="btn btn-primary fixed left-4 top-4 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
