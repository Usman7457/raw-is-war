import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Calendar, User, BookMarked } from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';
import { LoadingState, ErrorState } from '../components/common/StatusStates';
import Badge from '../components/common/Badge';
import { formatDate } from '../utils/formatters';

function sanitizeHtml(rawHtml = '') {
  return String(rawHtml)
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/javascript:/gi, '');
}

export default function StoryDetailsPage() {
  const { slug } = useParams();
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/stories/${slug}`);
      setStory(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Story could not be found.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStory();
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <LoadingState label="Loading editorial feature..." rows={2} />
      </div>
    );
  }

  if (error || !story) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <ErrorState message={error} onRetry={fetchStory} />
      </div>
    );
  }

  const isHtmlContent = /<[a-z][\s\S]*>/i.test(story.content || '');

  return (
    <article className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoMeta
        title={story.title}
        description={story.excerpt}
        canonicalPath={`/stories/${story.slug}`}
        ogType="article"
        ogImage={story.cover_image || '/images/arena-hero.svg'}
        noIndex={story.status === 'draft'}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: story.title,
          description: story.excerpt,
          author: { '@type': 'Person', name: story.author || 'RAW IS WAR Editorial' },
          datePublished: story.published_at,
          url: `https://rawiswar.com/stories/${story.slug}`,
        }}
      />

      <Link
        to="/stories"
        className="mb-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Stories
      </Link>

      <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-arena-charcoal/90 shadow-arena">
        {story.cover_image && (
          <div className="relative h-64 w-full bg-arena-obsidian sm:h-80">
            <img
              src={story.cover_image}
              alt={story.title}
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-arena-charcoal via-black/30 to-transparent" />
          </div>
        )}

        <div className="p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="crimson">{story.category}</Badge>
            {story.status === 'draft' && <Badge variant="gold">Draft Preview</Badge>}
          </div>

          <h1 className="mt-4 font-arena text-4xl tracking-wider text-white sm:text-6xl">
            {story.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-5 border-b border-zinc-800 pb-5 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-red-500" />
              {story.author}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-amber-400" />
              {formatDate(story.published_at)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-zinc-400" />
              {story.read_time_minutes} min read
            </span>
          </div>

          <p className="mt-6 text-lg font-medium leading-relaxed text-amber-200/90">
            {story.excerpt}
          </p>

          {isHtmlContent ? (
            <div
              className="prose prose-invert mt-6 max-w-none space-y-4 text-base leading-relaxed text-zinc-300 [&_blockquote]:border-l-4 [&_blockquote]:border-red-600 [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:font-arena [&_h2]:text-3xl [&_h2]:text-white [&_h3]:font-arena [&_h3]:text-2xl [&_h3]:text-amber-300 [&_ul]:list-disc [&_ul]:pl-6"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(story.content) }}
            />
          ) : (
            <div className="mt-6 space-y-4 text-base leading-relaxed text-zinc-300">
              {(story.content || '').split('\n').map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          )}

          {story.source_references && (
            <div className="mt-10 rounded-2xl border border-zinc-800 bg-arena-obsidian/80 p-5">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-400">
                <BookMarked className="h-4 w-4" /> Source References
              </p>
              <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-zinc-400">
                {story.source_references}
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
