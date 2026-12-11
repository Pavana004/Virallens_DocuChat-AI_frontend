'use client';

import { Loader2, Menu } from 'lucide-react';
import { useState } from 'react';
import { Logo } from '@/components/logo';
import { Sidebar } from '@/components/sidebar';
import { useRequireSession } from '@/hooks/use-session';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { session, loading } = useRequireSession();
  const [menuOpen, setMenuOpen] = useState(false);

  if (loading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background px-4 lg:hidden">
          <button onClick={() => setMenuOpen(true)} className="rounded-md p-1.5 hover:bg-accent" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <Logo />
        </header>
        <main className="animate-fade-in">{children}</main>
      </div>
    </div>
  );
}
