import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../components/navigation/Navbar';
import { Footer } from '../components/layout/Footer';
import { PageTransition } from '../components/common/MotionPrimitives';

export function PublicLayout() {
  const location = useLocation();
  return (
    <div className="min-h-screen flex flex-col bg-white text-[var(--color-ink)]">
      <Navbar />
      <main className="flex-1">
        <PageTransition key={location.pathname}>
          <Outlet />
        </PageTransition>
      </main>
      <Footer />
    </div>
  );
}
