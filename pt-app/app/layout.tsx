import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PT Sessions",
  description: "Group personal training: workouts, attendance and billing",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
