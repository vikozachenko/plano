import type { Metadata, Viewport } from "next";
import { Providers } from "@/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Plano",
  description: "Personal planner: goals, habits, projects, notes",
  appleWebApp: { capable: true, title: "Plano", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#e6f0fc",
};

// Applies the saved theme before the first paint, so there is no light/dark flash.
const themeScript = `try{var d=document.documentElement,m=localStorage.getItem('plano.theme')||'light',a=localStorage.getItem('plano.accent');
if(m==='auto')m=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
d.dataset.theme=m;if(a)d.style.setProperty('--accent',a)}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
