import { JetBrains_Mono, Outfit } from 'next/font/google';

// Body and headings on every page. Variable font: one file covers every weight.
export const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit', display: 'swap' });

// Mono labels (coordinates, altitudes, km) on the home, North and South pages.
export const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono', display: 'swap' });
