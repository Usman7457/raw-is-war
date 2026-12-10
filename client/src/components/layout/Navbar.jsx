import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Menu,
  X,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RawIsWarLogo } from '../graphics/ArenaGraphics';
import { arenaAudio, BACKGROUND_TRACK_TITLE, isArenaThemeExcluded } from '../../utils/arenaAudio';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/superstars', label: 'Superstars' },
  { to: '/rivalries', label: 'Rivalries' },
  { to: '/events', label: 'Events' },
  { to: '/championships', label: 'Championships' },
  { to: '/stories', label: 'Stories' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [audioActive, setAudioActive] = useState(arenaAudio.isPlaying);
  const [themeSuppressed, setThemeSuppressed] = useState(arenaAudio.suppressed);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const hideBgMusicToggle = themeSuppressed || isArenaThemeExcluded(pathname);

  useEffect(() => {
    return arenaAudio.subscribe(({ isPlaying, suppressed }) => {
      setAudioActive(isPlaying);
      setThemeSuppressed(suppressed);
    });
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      navigate('/search');
    } else {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    }
    setMobileOpen(false);
  };

  const handleAudioToggle = () => {
    const playing = arenaAudio.toggle();
    setAudioActive(playing);
  };

  const linkClass = ({ isActive }) =>
    `px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] transition rounded-md ${
      isActive
        ? 'bg-red-600/20 text-red-400 border border-red-600/40'
        : 'text-zinc-300 hover:text-white hover:bg-white/5'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-arena-black/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-6 lg:px-8 xl:px-10">
        <Link to="/" className="min-w-0 shrink-0" onClick={() => setMobileOpen(false)}>
          <RawIsWarLogo className="h-8 w-auto sm:h-10" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main Navigation">
          {navLinks.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Utilities */}
        <div className="hidden items-center gap-2.5 md:flex">
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search archive..."
              aria-label="Search wrestling archive"
              className="w-44 rounded-lg border border-zinc-800 bg-arena-obsidian py-1.5 pl-8 pr-3 text-xs text-zinc-100 placeholder-zinc-500 transition focus:w-56 focus:border-red-600 focus:outline-none"
            />
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-500" />
          </form>

          {!hideBgMusicToggle && (
            <button
              type="button"
              onClick={handleAudioToggle}
              title={audioActive ? `Pause ${BACKGROUND_TRACK_TITLE}` : `Play ${BACKGROUND_TRACK_TITLE}`}
              aria-label={audioActive ? `Pause ${BACKGROUND_TRACK_TITLE}` : `Play ${BACKGROUND_TRACK_TITLE}`}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                audioActive
                  ? 'border-amber-500/70 bg-amber-950/50 text-amber-300'
                  : 'border-zinc-800 bg-arena-obsidian text-zinc-400 hover:border-zinc-700 hover:text-white'
              }`}
            >
              {audioActive ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span className="hidden xl:inline">{audioActive ? 'Theme Live' : 'Arena Theme'}</span>
            </button>
          )}
        </div>

        {/* Mobile Toggle */}
        <div className="flex items-center gap-2 lg:hidden">
          {!hideBgMusicToggle && (
            <button
              type="button"
              onClick={handleAudioToggle}
              aria-label={audioActive ? `Pause ${BACKGROUND_TRACK_TITLE}` : `Play ${BACKGROUND_TRACK_TITLE}`}
              className="rounded-lg border border-zinc-800 bg-arena-obsidian p-2 text-zinc-300"
            >
              {audioActive ? <Volume2 className="h-4 w-4 text-amber-400" /> : <VolumeX className="h-4 w-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close Menu' : 'Open Menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            className="rounded-lg border border-zinc-800 bg-arena-obsidian p-2 text-zinc-200"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-zinc-800 bg-arena-obsidian px-4 pb-5 pt-4 lg:hidden"
        >
          <form onSubmit={handleSearchSubmit} className="relative mb-4">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search superstars, rivalries, events..."
              aria-label="Search wrestling archive mobile"
              className="w-full rounded-lg border border-zinc-800 bg-arena-black py-2 pl-9 pr-3 text-sm text-white placeholder-zinc-400 focus:border-red-600 focus:outline-none"
            />
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          </form>

          <nav className="flex flex-col gap-1.5" aria-label="Mobile Navigation">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={linkClass}
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/search"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-zinc-300 hover:bg-white/5 hover:text-white"
            >
              Search Archive
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
