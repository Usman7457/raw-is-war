import { useState } from 'react';
import { Send, CheckCircle2, Mail, MessageSquare } from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';

const initialForm = {
  name: '',
  email: '',
  subject: '',
  category: 'Rivalry Submission',
  message: '',
};

export default function ContactPage() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState(null);

  const validate = () => {
    const nextErrors = {};
    if (form.name.trim().length < 2) nextErrors.name = 'Please enter at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (form.subject.trim().length < 3) {
      nextErrors.subject = 'Subject must be at least 3 characters.';
    }
    if (form.message.trim().length < 10) {
      nextErrors.message = 'Message must be at least 10 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await api.post('/contact', form);
      setSubmittedRecord(res.data.data);
      setForm(initialForm);
      setErrors({});
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Failed to submit contact form.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
      <SeoMeta
        title="Contact & Archive Submissions"
        description="Submit rivalry notes, historical corrections, or editorial inquiries to the RAW IS WAR archiving team."
      />

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-500">
            Archivist Desk
          </p>
          <h1 className="mt-1 font-arena text-5xl tracking-wider text-white">
            CONTACT RAW IS WAR
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-zinc-400">
            Spot a missing title defense, want to propose an iconic rivalry timeline, or
            request archival citation rights? Every transmission is logged directly into our
            editorial queue.
          </p>

          <div className="mt-8 space-y-4">
            <div className="rounded-2xl border border-zinc-800 bg-arena-charcoal/80 p-5">
              <div className="flex items-center gap-3 text-amber-400">
                <Mail className="h-5 w-5" />
                <h2 className="font-arena text-xl text-white">Editorial Desk</h2>
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                editorial@rawiswar.com &bull; Verified within 48 hours
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-arena-charcoal/80 p-5">
              <div className="flex items-center gap-3 text-red-400">
                <MessageSquare className="h-5 w-5" />
                <h2 className="font-arena text-xl text-white">Submission Guidelines</h2>
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                Include event dates, venue names, or championship stipulations when proposing
                additions to the archive.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-zinc-800 bg-arena-charcoal/90 p-6 shadow-arena sm:p-8">
            {submittedRecord ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-400" />
                <h2 className="mt-4 font-arena text-4xl text-white">
                  TRANSMISSION LOGGED
                </h2>
                <p className="mt-2 text-sm text-zinc-300">
                  Thank you, <strong>{submittedRecord.name}</strong>. Reference ID #
                  {submittedRecord.id} has been saved for archivist review.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedRecord(null)}
                  className="mt-6 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-500"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {serverError && (
                  <div className="rounded-xl border border-red-700 bg-red-950/60 p-3 text-xs text-red-200">
                    {serverError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Alex Mercer"
                      className="w-full rounded-xl border border-zinc-700 bg-arena-black px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-red-600 focus:outline-none"
                    />
                    {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name}</p>}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@domain.com"
                      className="w-full rounded-xl border border-zinc-700 bg-arena-black px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-red-600 focus:outline-none"
                    />
                    {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Category
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full rounded-xl border border-zinc-700 bg-arena-black px-3.5 py-2.5 text-sm text-zinc-200 focus:border-red-600 focus:outline-none"
                    >
                      <option value="Rivalry Submission">Rivalry Submission</option>
                      <option value="Archival Correction">Archival Correction</option>
                      <option value="Media & Licensing">Media &amp; Licensing</option>
                      <option value="General Inquiry">General Inquiry</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Subject
                    </label>
                    <input
                      type="text"
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      placeholder="1998 Steel Cage Match Note"
                      className="w-full rounded-xl border border-zinc-700 bg-arena-black px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-red-600 focus:outline-none"
                    />
                    {errors.subject && (
                      <p className="mt-1 text-xs text-red-400">{errors.subject}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Message
                  </label>
                  <textarea
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Share your historical note, event verification, or inquiry..."
                    className="w-full rounded-xl border border-zinc-700 bg-arena-black px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-red-600 focus:outline-none"
                  />
                  {errors.message && (
                    <p className="mt-1 text-xs text-red-400">{errors.message}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-bold uppercase tracking-wider text-white shadow-crimson transition hover:bg-red-500 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? 'Transmitting...' : 'Submit to Archive'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
