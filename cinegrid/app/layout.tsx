import type { Metadata } from "next";
import { Michroma, Saira } from "next/font/google";
import "./globals.css";
import QueryProvider from "@/components/providers/QueryProvider";

const saira = Saira({
  variable: "--font-saira",
  subsets: ["latin"],
  display: "swap",
});

const michroma = Michroma({
  variable: "--font-michroma",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CineGrid - Track Your Movies",
  description: "Track your watched movies and visualize your viewing patterns over time.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${saira.variable} ${michroma.variable}`}>
      <body>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
