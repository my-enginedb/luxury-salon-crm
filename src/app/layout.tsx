import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BranchProvider } from "@/components/providers/branch-provider";
import { SidebarProvider } from "@/components/providers/sidebar-provider";
import { ToastProvider } from "@/components/providers/toast-provider";
import { Shell } from "@/components/layout/shell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Luxury Salon CRM",
  description: "Salon management system for appointments, billing, and more",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en-IN"
      className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} h-full`}
    >
      <body className="min-h-full font-sans antialiased">
        <TooltipProvider>
          <ToastProvider>
            <SidebarProvider>
              <Shell>
                <Suspense>
                  <BranchProvider>{children}</BranchProvider>
                </Suspense>
              </Shell>
            </SidebarProvider>
          </ToastProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
