import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import { arenaAudio } from '../../utils/arenaAudio';

export default function MainLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    arenaAudio.setRoute(pathname);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-arena-black text-zinc-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-amber-400 focus:bg-arena-black focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:uppercase focus:tracking-wider focus:text-amber-300"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
