import type { Metadata } from 'next';
import { ReactNode } from 'react';
import { QueryProvider } from '@/lib/query-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Maritime Talent & Technical Services Hub',
  description:
    'Specialised maritime marketplace connecting maritime organisations with vetted talent, training providers, and authorised technical service providers.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}

