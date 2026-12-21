import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { WeddingMusicProvider } from "./MusicProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Isaiah & Theresa | Wedding Invitation",
  description:
    "Together with our families, we invite you to celebrate our special day.",

  openGraph: {
    title: "Isaiah & Theresa | Wedding Invitation",
    description:
      "Together with our families, we invite you to celebrate our special day.",
    url: "https://sai-theresa-wedding.vercel.app/",
    siteName: "Isaiah & Theresa",
    images: [
      {
        url: "https://sai-theresa-wedding.vercel.app/images/wedding-preview.png",
        width: 1200,
        height: 630,
        alt: "Isaiah & Theresa Wedding Invitation",
      },
    ],
    locale: "en_US",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "Isaiah & Theresa | Wedding Invitation",
    description:
      "Together with our families, we invite you to celebrate our special day.",
    images: [
      "https://sai-theresa-wedding.vercel.app/images/wedding-preview.png",
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
  <WeddingMusicProvider>
    {children}
  </WeddingMusicProvider>
</body>
    </html>
  );
}