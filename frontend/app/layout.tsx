import '@/app/globals.css';
import { inter } from '@/app/ui/fonts';
import { AuthProvider } from '@/app/lib/auth-provider';
 
import type React from "react"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Laugh-It-Out App",
  description: "Your ultimate destination for comedy and laughter",
  generator: "v0.app",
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
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}
