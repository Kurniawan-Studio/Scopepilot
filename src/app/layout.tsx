import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ScopePilot — Kelola scope, lindungi margin",
    template: "%s · ScopePilot",
  },
  description:
    "Platform manajemen kesepakatan dan revisi untuk freelancer. Kelola project, scope, revisi, change request, dan persetujuan klien dalam satu tempat.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  openGraph: {
    title: "ScopePilot",
    description:
      "Kelola scope, revisi, dan persetujuan klien tanpa drama scope creep.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('scopepilot-theme')||'system';document.documentElement.dataset.theme=t==='system'?(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):t}catch(e){}",
          }}
        />
        {children}
      </body>
    </html>
  );
}
