import SeoMeta from '../components/common/SeoMeta';

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <SeoMeta
        title="Privacy Policy"
        description="Privacy Policy for RAW IS WAR (rawiswar.com) professional wrestling history archive."
      />
      <div className="rounded-3xl border border-zinc-800 bg-arena-charcoal/90 p-8 sm:p-12">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-500">
          Legal &amp; Governance
        </p>
        <h1 className="mt-2 font-arena text-5xl tracking-wider text-white">PRIVACY POLICY</h1>
        <p className="mt-2 text-xs text-zinc-500">Last Updated: December 2026 &bull; rawiswar.com</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-zinc-300">
          <section>
            <h2 className="font-arena text-2xl text-amber-300">1. Information We Collect</h2>
            <p className="mt-2">
              RAW IS WAR collects only the information you voluntarily submit through our Contact
              and Archive Submission forms (such as your name, email address, subject, and message)
              and standard authentication tokens stored locally in your browser when administrators
              log into the Archivist Control Room.
            </p>
          </section>

          <section>
            <h2 className="font-arena text-2xl text-amber-300">2. How Information Is Used</h2>
            <p className="mt-2">
              Submitted messages are stored securely in our PostgreSQL database exclusively to
              review historical corrections, rivalry suggestions, and editorial inquiries. We never
              sell, rent, or distribute visitor email addresses to third parties.
            </p>
          </section>

          <section>
            <h2 className="font-arena text-2xl text-amber-300">3. Security &amp; Data Protection</h2>
            <p className="mt-2">
              All administrative endpoints are protected via JWT authentication, bcrypt password
              hashing, parameterized database queries, HTTP security headers (Helmet), and request
              rate limiting.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
