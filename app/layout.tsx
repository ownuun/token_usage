import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LifeToken - AI Token Usage Tracking',
  description: 'Track your AI token usage across multiple services',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
