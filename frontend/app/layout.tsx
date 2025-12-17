import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers/Providers";
import { AppLayout } from "@/components/layout/AppLayout";

const manrope = Manrope({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NLCIS | Neuro-Linguistic Complaint Intelligence System",
  description: "Advanced AI-powered complaint analysis for GovTech.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={manrope.className}>
        <Providers>
          <AppLayout>
            {children}
          </AppLayout>
        </Providers>
      </body>
    </html>
  );
}
