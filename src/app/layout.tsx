import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/source-serif-4/index.css";
import "@/styles/base.css";
import "@/styles/home.css";
import "@/styles/prices.css";
import "@/styles/dialog.css";
import "@/styles/viewer.css";
import "@/styles/mobile.css";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Kilua Homes · Kuruwitu, Vipingo",
  description:
    "Explore three-bedroom villas in Vipingo, choose a plot and request a site visit.",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
