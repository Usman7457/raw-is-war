import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, ArrowRight } from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';
import { LoadingState, ErrorState, EmptyState } from '../components/common/StatusStates';
import Badge from '../components/common/Badge';
import { formatDate } from '../utils/formatters';

export default function StoriesPage() {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/stories', { params: { limit: 20 } });
      setStories(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load editorial stories.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStories();
  }, [fetchStories]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
      <SeoMeta
        title="Latest Stories & Editorial Features"
        description="Read deep-dive wrestling history articles, rivalry retrospectives, and championship chronicles on RAW IS WAR."
      />

      <div className="border-b border-zinc-800 pb-8">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-500">
          Editorial Chronicles
        </p>
        <h1 className="mt-1 font-arena text-5xl tracking-wider text-white sm:text-6xl">
          LATEST STORIES
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-400">
          Long-form historical retrospectives examining the rivalries, matches, and title
          reigns that defined professional wrestling.
        </p>
      </div>

      {loading ? (
        <LoadingState label="Retrieving editorial dispatches..." rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchStories} />
      ) : stories.length === 0 ? (
        <EmptyState
          title="No Stories Published Yet"
          message="Check back soon for new wrestling history articles."
        />
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {stories.map((story) => (
            <Link
              key={story.id}
              to={`/stories/${story.slug}`}
              className="group overflow-hidden rounded-2xl border border-zinc-800 bg-arena-charcoal/90 transition hover:-translate-y-1 hover:border-red-600/70 hover:shadow-crimson"
            >
              {story.cover_image && (
                <div className="relative h-48 overflow-hidden bg-arena-obsidian">
                  <img
                    src={story.cover_image}
                    alt={story.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-arena-charcoal via-transparent to-transparent" />
                </div>
              )}
              <div className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <Badge variant="crimson">{story.category}</Badge>
                  <span className="inline-flex items-center gap-1 text-zinc-400">
                    <Clock className="h-3.5 w-3.5 text-amber-400" />
                    {story.read_time_minutes} min read
                  </span>
                </div>
                <h2 className="mt-3 font-arena text-3xl tracking-wider text-white group-hover:text-amber-300">
                  {story.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{story.excerpt}</p>
                <div className="mt-5 flex items-center justify-between border-t border-zinc-800 pt-3 text-xs text-zinc-500">
                  <span>
                    {story.author} &bull; {formatDate(story.published_at)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-red-400 group-hover:text-amber-300">
                    <BookOpen className="h-3.5 w-3.5" /> Read Article{' '}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
