import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { AuthProvider } from '@/components/auth/AuthProvider';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'ScribeAI - AI-Powered Transcription',
  description: 'Transform your audio recordings into accurate transcriptions and intelligent summaries with ScribeAI.',
  keywords: ['transcription', 'AI', 'audio', 'speech-to-text', 'summarization'],
  authors: [{ name: 'ScribeAI Team' }],
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}