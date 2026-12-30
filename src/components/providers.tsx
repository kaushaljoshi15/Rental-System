'use client'

import { SessionProvider } from 'next-auth/react'
import { Toaster } from '@/components/ui/sonner'
import { ThemeProvider } from 'next-themes'
import { NotificationHandler } from '@/components/notification-handler'
import { CustomerProvider } from '@/context/customer-context'
import { AppConnection } from './app-connection'
import { AppInstallProvider } from './app-install'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <CustomerProvider>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          <AppInstallProvider>{children}</AppInstallProvider>
          <Toaster />
          <AppConnection />
          <NotificationHandler />
        </ThemeProvider>
      </CustomerProvider>
    </SessionProvider>
  )
}

