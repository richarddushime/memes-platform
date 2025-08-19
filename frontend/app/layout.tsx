import '@/app/globals.css';
import { inter } from '@/app/ui/fonts';
import { AuthProvider } from '@/app/lib/auth-provider';
import { ToastProvider } from '@/app/ui/common/toast';
 
import type React from "react"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Laugh-It-Out",
  description: "Your ultimate destination for comedy and laughter",
  generator: "v0.app",
  icons: {
    icon: [
      { url: '/weblogo.png', type: 'image/png' },
    ],
    shortcut: '/weblogo.png',
    apple: '/weblogo.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={inter.className}>
      <body className={`${inter.className} antialiased`}>
        <AuthProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
