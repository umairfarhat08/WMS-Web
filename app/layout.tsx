import { cookies } from "next/headers";
import { Vazirmatn } from "next/font/google";
import Providers from "@/components/Providers";
import { locales, type Locale } from "@/lib/messages";
import "./globals.css";

const vazirmatn = Vazirmatn({ subsets: ["arabic", "latin"] });

export const metadata = { title: "Nabmaya.co WMS" };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const saved = (await cookies()).get("nabmaya-lang")?.value;
  const locale: Locale = locales.includes(saved as Locale) ? saved as Locale : "en";
  return (
    <html lang={locale} dir={locale === "fa" ? "rtl" : "ltr"} className={vazirmatn.className} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var l=localStorage.getItem("nabmaya-lang");if(l==="fa"||l==="en"){document.documentElement.lang=l;document.documentElement.dir=l==="fa"?"rtl":"ltr";document.cookie="nabmaya-lang="+l+";path=/;max-age=31536000;samesite=lax"}}catch(e){}` }} />
      </head>
      <body><Providers initialLocale={locale}>{children}</Providers></body>
    </html>
  );
}
