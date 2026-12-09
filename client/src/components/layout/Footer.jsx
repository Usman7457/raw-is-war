import { Link } from 'react-router-dom';
import { RawIsWarLogo } from '../graphics/ArenaGraphics';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-zinc-800/90 bg-arena-obsidian/95">
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <RawIsWarLogo className="h-10 w-auto" />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-400">
              RAW IS WAR (rawiswar.com) is an independent professional wrestling history,
              championship lineage, and rivalry chronicle built with original arena artwork
              and zero third-party trademarked logos or broadcast footage.
            </p>
          </div>

          <div>
            <h4 className="font-editorial text-sm font-bold uppercase tracking-[0.18em] text-amber-400">
              Archive
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-zinc-400">
              <li>
                <Link to="/about" className="transition hover:text-white">
                  About
                </Link>
              </li>
              <li>
                <Link to="/superstars" className="transition hover:text-white">
                  Superstars
                </Link>
              </li>
              <li>
                <Link to="/rivalries" className="transition hover:text-white">
                  Rivalries
                </Link>
              </li>
              <li>
                <Link to="/events" className="transition hover:text-white">
                  Events
                </Link>
              </li>
              <li>
                <Link to="/championships" className="transition hover:text-white">
                  Championships
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-editorial text-sm font-bold uppercase tracking-[0.18em] text-amber-400">
              Editorial &amp; Legal
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-zinc-400">
              <li>
                <Link to="/stories" className="transition hover:text-white">
                  Latest Stories
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition hover:text-white">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="transition hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/copyright-disclaimer" className="transition hover:text-white">
                  Copyright Disclaimer
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-zinc-800/80 pt-6 text-xs text-zinc-400 sm:flex-row">
          <p>&copy; {year} RAW IS WAR (rawiswar.com). All Original Content Preserved.</p>
          <p>Independent Wrestling History Archive &bull; Zero Official WWE Branding</p>
        </div>
      </div>
    </footer>
  );
}
