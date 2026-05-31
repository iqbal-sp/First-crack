import type { Metadata } from 'next';
import { Ysabeau_Infant, Plus_Jakarta_Sans } from 'next/font/google';
import SmoothScroll from '@/components/SmoothScroll';
import './globals.css';

const ysabeauInfant = Ysabeau_Infant({
  subsets: ['latin'],
  variable: '--font-heading',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'First Crack',
  description: 'A library of Indonesian coffee beans worth knowing.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${ysabeauInfant.variable} ${plusJakartaSans.variable}`}>
      <body>
        <SmoothScroll>
          {children}
        </SmoothScroll>
      </body>
    </html>
  );
}
