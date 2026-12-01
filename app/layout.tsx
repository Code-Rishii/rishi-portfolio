import type { Metadata, Viewport } from 'next'
import { Chakra_Petch, Share_Tech_Mono } from 'next/font/google'
import './globals.css'

const chakra = Chakra_Petch({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-chakra',
})

const techMono = Share_Tech_Mono({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-tech-mono',
})

export const metadata: Metadata = {
  title: 'GLYPH OPS — Tactical Maze',
  description:
    'A tactical cyberpunk maze shooter featuring a 360° 3D lobby, dynamic skies, security gates, nearest-target auto-aim, and first-person raycast gameplay.',
  icons: {
    icon: [
      { url: './icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: './icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: './icon.svg', type: 'image/svg+xml' },
    ],
    apple: './apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#070b10',
  width: 'device-width',
  initialScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${chakra.variable} ${techMono.variable} bg-background`}>
      <body className="antialiased overscroll-none">{children}</body>
    </html>
  )
}
