import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Alsari Capital OS',
  description: 'Sistema operativo corporativo del holding Alsari Capital',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
