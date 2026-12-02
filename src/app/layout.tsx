import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { AuthModal } from "@/components/AuthModal";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata: Metadata = {
  title: "OLEA Kuzey Ege | Doğal Erken Hasat Zeytinyağı & Zeytin",
  description:
    "Kazdağları ve Ayvalık bahçelerinden 2026 erken hasat soğuk sıkım natürel sızma zeytinyağı ve kostiksiz doğal zeytin çeşitleri. Analizli, güvenilir, aynı gün kargo.",
  keywords: [
    "erken hasat zeytinyağı",
    "soğuk sıkım zeytinyağı",
    "Ayvalık zeytinyağı",
    "doğal siyah zeytin",
    "taş kırma yeşil zeytin",
    "OLEA Kuzey Ege",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className={`${jakarta.variable} ${cormorant.variable}`}>
      <body className="min-h-screen flex flex-col bg-ivory text-anthracite antialiased selection:bg-olive selection:text-ivory">
        <AuthProvider>
          <CartProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <CartDrawer />
            <AuthModal />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
