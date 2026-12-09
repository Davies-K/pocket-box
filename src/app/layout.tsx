import type { Metadata, Viewport } from "next";
import RegisterServiceWorker from "@/components/RegisterServiceWorker";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const sans = Space_Grotesk({
  variable: "--font-sans",
  subsets: ["latin"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Pocketbox: your number one beatbox online",
  description: "Your number one beatbox online. A nine-pad drum kit for your keyboard, with grooves to learn and timing feedback on every hit.",
  applicationName: "Pocketbox",
  appleWebApp: { capable: true, title: "Pocketbox", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#080808",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        {children}
        <RegisterServiceWorker />
        <Analytics />
      </body>
    </html>
  );
}
