import './globals.css';
import { Inter, Instrument_Serif } from 'next/font/google';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/sonner';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', variable: '--font-serif', display: 'swap' });

export const metadata = {
  title: 'FounderMatch — Pitch. Match. Build.',
  description: 'AI-powered matching for founders, technical co-founders, designers, and investors. A Deserta Lab company.',
  keywords: 'co-founder, technical co-founder, startup, founder matching, AI, Deserta Lab, FounderMatch',
  openGraph: {
    title: 'FounderMatch — Pitch. Match. Build.',
    description: 'Find your co-founder through AI-powered matching and curated founder events.',
    type: 'website',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${serif.variable}`}>
      <body className="font-sans antialiased bg-background text-foreground">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
          {children}
          <Toaster position="top-center" richColors />
        </ThemeProvider>
      </body>
    </html>
  );
}
