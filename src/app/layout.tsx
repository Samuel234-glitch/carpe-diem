import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Carpe Diem | Peluquería y Estética Integral",
  description: "Reservá tu turno online en Carpe Diem.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
