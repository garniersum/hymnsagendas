import type { Metadata } from 'next'
import { Comfortaa, Courgette, Geist, Geist_Mono, Great_Vibes } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { AuthProvider } from '../lib/auth-context'
import { PreferencesProvider } from '../lib/preferences-context'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });
const comfortaa = Comfortaa({
  subsets: ["latin"],
  variable: "--font-comfortaa",
  display: "swap",
});
const courgette = Courgette({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-courgette",
  display: "swap",
});
const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-great-vibes",
  display: "swap",
});

export const metadata: Metadata = {
  title: 'Gestor de Himnos y Discursantes',
  description: 'Aplicación para gestionar himnos y discursantes de reuniones religiosas',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`font-sans antialiased ${comfortaa.variable} ${courgette.variable} ${greatVibes.variable}`}>
        <AuthProvider>
          <PreferencesProvider>
            {children}
            {process.env.NODE_ENV === 'production' && <Analytics />}
          </PreferencesProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
