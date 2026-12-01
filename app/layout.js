import Script from 'next/script';
import './globals.css';
import EnquiryPopup from '@/components/EnquiryPopup';
import WhatsAppFloat from '@/components/WhatsAppFloat';
import { BUSINESS, SITE_URL } from '@/data/business';
import { HOME_META } from '@/data/seo';
import { mono, outfit } from '@/lib/fonts';
import { businessSchema, jsonLd, pageMeta } from '@/lib/seo';

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const SHARED = pageMeta(HOME_META);

export const metadata = {
  metadataBase: new URL(SITE_URL),

  // Pages without their own card use these.
  title: { default: SHARED.title.absolute, template: `%s | ${BUSINESS.name}` },
  description: SHARED.description,
  openGraph: { ...SHARED.openGraph, url: undefined },
  twitter: SHARED.twitter,
  authors: [{ name: BUSINESS.name, url: SITE_URL }],
  creator: BUSINESS.name,
  publisher: BUSINESS.name,
  category: 'travel',

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/favicon.ico', sizes: '16x16' },
    ],
    apple: '/favicon.ico',
    shortcut: '/favicon.ico',
  },

  verification: {
    // google: 'your-google-search-console-token',
  },
};

export const viewport = {
  themeColor: '#F5C518',
};

export default function RootLayout({ children }) {
  return (
    // Font variables on the root, so every page and the popup get them.
    <html lang="en" className={`${outfit.variable} ${mono.variable}`}>
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(businessSchema()) }} />
      </head>
      <body>
        <EnquiryPopup />
        <WhatsAppFloat />
        {children}

        {/* Google Analytics 4 */}
        {GA_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_ID}', { page_path: window.location.pathname });
              `}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
