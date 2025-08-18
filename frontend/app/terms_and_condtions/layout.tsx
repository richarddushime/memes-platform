import { ReactNode } from 'react';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';

interface TermsLayoutProps {
  children: ReactNode;
}

export default function TermsLayout({ children }: TermsLayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
