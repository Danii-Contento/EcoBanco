import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "./providers/ThemeProvider";

export const metadata: Metadata = {
  title: "EcoBanco Bolivia | Comercio de Barrio sin Comisiones",
  description:
    "Plataforma de comercio barrial y economía circular en Bolivia: ventas directas con 0% de comisión, retiro gratis en el puesto, ahorro comunitario con MOTES, valoración para crédito y entregas ecológicas.",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('ecobanco_theme');var m=t==='dark'?'dark':'light';document.documentElement.dataset.theme=m;if(m==='dark'){document.documentElement.classList.add('dark');}else{document.documentElement.classList.remove('dark');}}catch(e){document.documentElement.dataset.theme='light';}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" data-theme="light" suppressHydrationWarning>
      <body className="min-h-screen eco-page font-sans text-base antialiased flex flex-col">
        <script
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
          suppressHydrationWarning
        />
        <ThemeProvider>
          <div className="aguayo-thread" aria-hidden="true" />
          <div className="flex-1 flex flex-col">{children}</div>
        </ThemeProvider>
      </body>
    </html>
  );
}
