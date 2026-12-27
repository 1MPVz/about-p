import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { SITE_CONFIG } from "@/data/content";
import logoDark from "@/assets/logo-dark.png";
import logoLight from "@/assets/logo-light.png";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: SITE_CONFIG.metaTitle,
  description: SITE_CONFIG.metaDescription,
  icons: {
    icon: [
      {
        url: logoLight.src,
        media: "(prefers-color-scheme: light)",
        type: "image/png",
      },
      {
        url: logoDark.src,
        media: "(prefers-color-scheme: dark)",
        type: "image/png",
      },
    ],
    apple: logoDark.src,
  },
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('about-p-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (stored === 'dark' || (!stored && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
