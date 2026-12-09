import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import SeoMeta from '../components/common/SeoMeta';
import { WrestlingRingGraphic } from '../components/graphics/ArenaGraphics';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      <SeoMeta title="Page Not Found" />
      <WrestlingRingGraphic className="mx-auto h-44 w-full max-w-md opacity-80" />
      <h1 className="mt-4 font-arena text-6xl tracking-wider text-white">
        404 &bull; RING OUT
      </h1>
      <p className="mt-2 text-sm text-zinc-400">
        The archive record or arena route you requested could not be found.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-crimson hover:bg-red-500"
      >
        <ArrowLeft className="h-4 w-4" /> Return to Arena Home
      </Link>
    </div>
  );
}
