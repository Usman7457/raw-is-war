import SeoMeta from '../components/common/SeoMeta';

export default function CopyrightDisclaimerPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <SeoMeta
        title="Copyright Disclaimer"
        description="Copyright and original artwork disclaimer for RAW IS WAR (rawiswar.com)."
      />
      <div className="rounded-3xl border border-zinc-800 bg-arena-charcoal/90 p-8 sm:p-12">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-400">
          Intellectual Property Notice
        </p>
        <h1 className="mt-2 font-arena text-5xl tracking-wider text-white">
          COPYRIGHT DISCLAIMER
        </h1>
        <p className="mt-2 text-xs text-zinc-500">rawiswar.com &bull; Independent Editorial Archive</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-zinc-300">
          <section>
            <h2 className="font-arena text-2xl text-red-400">1. Non-Affiliation Statement</h2>
            <p className="mt-2">
              RAW IS WAR (rawiswar.com) is an independent historical and editorial wrestling
              archive. This project is not affiliated with, endorsed by, sponsored by, or
              connected to World Wrestling Entertainment (WWE), TKO Group Holdings, or any
              commercial wrestling promotion.
            </p>
          </section>

          <section>
            <h2 className="font-arena text-2xl text-red-400">2. Original Visuals &amp; Audio</h2>
            <p className="mt-2">
              All arena backdrops, championship belt graphics, steel cage illustrations, portraits,
              brand emblems, and synthesized Web Audio entrance themes displayed on this platform
              are 100% original creations authored specifically for RAW IS WAR. Zero official WWE,
              RAW, or SmackDown logos, broadcast footage, or copyrighted entrance themes are used.
            </p>
          </section>

          <section>
            <h2 className="font-arena text-2xl text-red-400">3. Historical Commentary &amp; Fair Use</h2>
            <p className="mt-2">
              Biographical summaries, match histories, and rivalry chronologies are presented for
              historical reference, journalism, and educational commentary. For attribution or
              takedown inquiries, please reach out via our Contact page.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
