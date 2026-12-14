import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Edit3,
  LogOut,
  Users,
  Swords,
  Calendar,
  Trophy,
  Mail,
  Check,
  Archive,
  ExternalLink,
  LayoutDashboard,
  FileText,
  Image as ImageIcon,
  Award,
  Clock,
  Search,
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SeoMeta from '../components/common/SeoMeta';
import Badge from '../components/common/Badge';
import { LoadingState, ErrorState } from '../components/common/StatusStates';
import AdminFormsModal from '../components/admin/AdminFormsModal';
import MaleSuperstarsSection from '../components/admin/superstars/male/MaleSuperstarsSection';
import FemaleSuperstarsSection from '../components/admin/superstars/female/FemaleSuperstarsSection';
import { formatDate } from '../utils/formatters';

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [eras, setEras] = useState([]);
  const [superstars, setSuperstars] = useState([]);
  const [rivalries, setRivalries] = useState([]);
  const [matches, setMatches] = useState([]);
  const [events, setEvents] = useState([]);
  const [championships, setChampionships] = useState([]);
  const [articles, setArticles] = useState([]);
  const [mediaRecords, setMediaRecords] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [superstarDivisionView, setSuperstarDivisionView] = useState('split');
  const [superstarSearch, setSuperstarSearch] = useState('');

  // Modal state
  const [modalMode, setModalMode] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formState, setFormState] = useState({});
  const [timelineMoments, setTimelineMoments] = useState([]);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [
        statsRes,
        erasRes,
        supRes,
        rivRes,
        matchRes,
        evRes,
        chRes,
        artRes,
        medRes,
        msgRes,
      ] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/eras'),
        api.get('/superstars', { params: { limit: 100, include_unverified: 'true' } }),
        api.get('/rivalries', { params: { limit: 50, include_unverified: 'true' } }),
        api.get('/matches', { params: { limit: 50, include_unverified: 'true' } }),
        api.get('/events', { params: { limit: 50, include_unverified: 'true' } }),
        api.get('/championships', { params: { include_unverified: 'true' } }),
        api.get('/stories', { params: { limit: 50, include_drafts: 'true' } }),
        api.get('/media', { params: { limit: 50 } }),
        api.get('/contact', { params: { limit: 50 } }),
      ]);
      setStats(statsRes.data.data);
      setEras(erasRes.data.data || []);
      setSuperstars(supRes.data.data || []);
      setRivalries(rivRes.data.data || []);
      setMatches(matchRes.data.data || []);
      setEvents(evRes.data.data || []);
      setChampionships(chRes.data.data || []);
      setArticles(artRes.data.data || []);
      setMediaRecords(medRes.data.data || []);
      setMessages(msgRes.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin control room.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const closeModal = () => {
    setModalMode(null);
    setEditingId(null);
    setFormState({});
    setTimelineMoments([]);
    setFormError('');
  };

  // --- Open Modal Helpers ---
  const openSuperstarModal = (item = null, defaultGender = 'Male') => {
    const resolvedDefaultGender = defaultGender === 'Female' ? 'Female' : 'Male';
    setEditingId(item ? item.id : null);
    setFormState(
      item
        ? {
            name: item.name,
            full_name: item.full_name || '',
            moniker: item.moniker || '',
            wrestling_style: item.wrestling_style || 'All-Rounder',
            nationality: item.nationality || '',
            alignment: item.alignment,
            gender: item.gender || (item.division === "Women's" ? 'Female' : 'Male'),
            status: item.status,
            era_id: item.era_id || '',
            debut_date: item.debut_date ? String(item.debut_date).slice(0, 10) : '',
            last_match_date: item.last_match_date
              ? String(item.last_match_date).slice(0, 10)
              : '',
            debut_year: item.debut_year,
            finisher: item.finisher,
            image_url: item.image_url || '',
            banner_image_url: item.banner_image_url || '',
            bio: item.bio || '',
            early_career: item.early_career || '',
            major_achievements: item.major_achievements || '',
            featured: item.featured,
            source_references: item.source_references || '',
            verification_status: item.verification_status || 'verified',
            is_published: item.is_published !== undefined ? Boolean(item.is_published) : true,
          }
        : {
            name: '',
            full_name: '',
            moniker: '',
            wrestling_style: 'Brawler / Striker',
            nationality: 'American',
            alignment: 'Face',
            gender: resolvedDefaultGender,
            division: resolvedDefaultGender === 'Female' ? "Women's" : 'Heavyweight',
            status: 'Active',
            era_id: eras[0]?.id || '',
            debut_date: '2020-01-15',
            last_match_date: '',
            debut_year: 2020,
            finisher: '',
            image_url: '',
            banner_image_url: '',
            bio: '',
            early_career: '',
            major_achievements: '',
            featured: false,
            source_references: '',
            verification_status: 'verified',
            is_published: true,
          }
    );
    setFormError('');
    setModalMode('superstar');
  };

  const openRivalryModal = (item = null) => {
    setEditingId(item ? item.id : null);
    setFormState(
      item
        ? {
            title: item.title,
            subtitle: item.subtitle || '',
            start_date: item.start_date ? String(item.start_date).slice(0, 10) : '',
            end_date: item.end_date ? String(item.end_date).slice(0, 10) : '',
            start_year: item.start_year,
            end_year: item.end_year || '',
            status: item.status,
            intensity_rating: item.intensity_rating,
            summary: item.summary,
            how_it_started: item.how_it_started || '',
            how_it_ended: item.how_it_ended || '',
            outcome: item.outcome || '',
            participants: (item.participants || []).map((p) => ({
              superstar_id: p.id,
              side: p.side || 'A',
              role_label: p.role_label || 'Rival',
            })),
            source_references: item.source_references || '',
            verification_status: item.verification_status || 'verified',
            is_published: item.is_published !== undefined ? Boolean(item.is_published) : true,
          }
        : {
            title: '',
            subtitle: '',
            start_date: '2024-01-01',
            end_date: '',
            start_year: 2024,
            end_year: '',
            status: 'Ongoing',
            intensity_rating: 9,
            summary: '',
            how_it_started: '',
            how_it_ended: '',
            outcome: '',
            participants: [],
            source_references: '',
            verification_status: 'verified',
            is_published: true,
          }
    );
    setFormError('');
    setModalMode('rivalry');
  };

  const openTimelineModal = async (rivalry) => {
    setEditingId(rivalry.id);
    setFormState({
      rivalryTitle: rivalry.title,
      moment_date: new Date().toISOString().slice(0, 10),
      moment_title: '',
      moment_description: '',
      event_id: '',
      significance_order: 1,
    });
    setFormError('');
    setModalMode('timeline');
    try {
      const res = await api.get(`/rivalries/${rivalry.slug}/timeline`);
      setTimelineMoments(res.data.data || []);
    } catch {
      setTimelineMoments([]);
    }
  };

  const openMatchModal = (item = null, presetEvent = null) => {
    setEditingId(item ? item.id : null);
    setFormState(
      item
        ? {
            event_id: item.event_id,
            rivalry_id: item.rivalry_id || '',
            championship_id: item.championship_id || '',
            match_type: item.match_type,
            stipulation: item.stipulation,
            match_date: item.match_date
              ? String(item.match_date).slice(0, 10)
              : item.event_date
                ? String(item.event_date).slice(0, 10)
                : '',
            winner_id: item.winner_id || '',
            participant_ids: (item.participants || []).map((p) => p.id),
            rating: item.rating,
            duration_minutes: item.duration_minutes,
            title_on_line: item.title_on_line,
            summary: item.summary || '',
            source_references: item.source_references || '',
            verification_status: item.verification_status || 'verified',
            is_published: item.is_published !== undefined ? Boolean(item.is_published) : true,
          }
        : {
            event_id: presetEvent?.id || events[0]?.id || '',
            rivalry_id: '',
            championship_id: '',
            match_type: 'Singles',
            stipulation: 'Standard Arena Rules',
            match_date: presetEvent?.event_date
              ? String(presetEvent.event_date).slice(0, 10)
              : '',
            winner_id: superstars[0]?.id || '',
            participant_ids: superstars.slice(0, 2).map((s) => s.id),
            rating: 4.5,
            duration_minutes: 18,
            title_on_line: false,
            summary: '',
            source_references: '',
            verification_status: 'verified',
            is_published: true,
          }
    );
    setFormError('');
    setModalMode('match');
  };

  const openEventModal = (item = null) => {
    setEditingId(item ? item.id : null);
    setFormState(
      item
        ? {
            name: item.name,
            event_date: item.event_date ? String(item.event_date).slice(0, 10) : '',
            venue: item.venue,
            city: item.city,
            country: item.country || 'USA',
            event_type: item.event_type,
            attendance: item.attendance,
            poster_url: item.poster_url || '',
            summary: item.summary,
            historical_significance: item.historical_significance || '',
            source_references: item.source_references || '',
            verification_status: item.verification_status || 'verified',
            is_published: item.is_published !== undefined ? Boolean(item.is_published) : true,
          }
        : {
            name: '',
            event_date: new Date().toISOString().slice(0, 10),
            venue: '',
            city: '',
            country: 'USA',
            event_type: 'Pay-Per-View',
            attendance: 18000,
            poster_url: '',
            summary: '',
            historical_significance: '',
            source_references: '',
            verification_status: 'verified',
            is_published: true,
          }
    );
    setFormError('');
    setModalMode('event');
  };

  const openChampionshipModal = (item = null) => {
    setEditingId(item ? item.id : null);
    setFormState(
      item
        ? {
            name: item.name,
            division: item.division,
            status: item.status,
            belt_tier: item.belt_tier,
            established_year: item.established_year,
            prestige_score: item.prestige_score,
            description: item.description,
            championship_history: item.championship_history || '',
            source_references: item.source_references || '',
            verification_status: item.verification_status || 'verified',
            is_published: item.is_published !== undefined ? Boolean(item.is_published) : true,
          }
        : {
            name: '',
            division: 'Heavyweight',
            status: 'Active',
            belt_tier: 'world',
            established_year: 2025,
            prestige_score: 90,
            description: '',
            championship_history: '',
            source_references: '',
            verification_status: 'verified',
            is_published: true,
          }
    );
    setFormError('');
    setModalMode('championship');
  };

  const openReignModal = (champItem) => {
    setEditingId(champItem.id);
    setFormState({
      champName: champItem.name,
      superstar_id: superstars[0]?.id || '',
      won_date: new Date().toISOString().slice(0, 10),
      lost_date: '',
      won_at_event_name: '',
      reign_number: 1,
      is_current: true,
    });
    setFormError('');
    setModalMode('reign');
  };

  const openArticleModal = (item = null) => {
    setEditingId(item ? item.id : null);
    setFormState(
      item
        ? {
            title: item.title,
            category: item.category,
            status: item.status || 'published',
            author: item.author,
            read_time_minutes: item.read_time_minutes,
            cover_image: item.cover_image || '',
            excerpt: item.excerpt,
            content: item.content || '',
            source_references: item.source_references || '',
          }
        : {
            title: '',
            category: 'Rivalry Feature',
            status: 'published',
            author: user?.username || 'RAW IS WAR Editorial',
            read_time_minutes: 5,
            cover_image: '',
            excerpt: '',
            content: '<p></p>',
            source_references: '',
          }
    );
    setFormError('');
    setModalMode('article');
  };

  const openMediaModal = (item = null) => {
    setEditingId(item ? item.id : null);
    setFormState(
      item
        ? {
            title: item.title,
            alt_text: item.alt_text || '',
            entity_type: item.entity_type || 'general',
            license_notes: item.license_notes || '',
            is_licensed: item.is_licensed,
          }
        : {
            title: '',
            alt_text: '',
            entity_type: 'general',
            gender: 'Male',
            license_notes: 'Original or authorized RAW IS WAR archive media',
            is_licensed: true,
            file: null,
          }
    );
    setFormError('');
    setModalMode('media');
  };

  // --- Frontend Form Validation ---
  const validateAdminForm = () => {
    if (
      ['superstar', 'rivalry', 'match', 'event', 'championship'].includes(modalMode) &&
      formState.verification_status === 'pending_verification' &&
      Boolean(formState.is_published)
    ) {
      return 'Records marked pending_verification cannot be published publicly.';
    }
    if (modalMode === 'superstar') {
      if ((formState.name || '').trim().length < 2) return 'Ring name must be at least 2 characters.';
      if ((formState.finisher || '').trim().length < 2) return 'Finisher must be at least 2 characters.';
      if ((formState.bio || '').trim().length < 10) return 'Biography must be at least 10 characters.';
    } else if (modalMode === 'rivalry') {
      if ((formState.title || '').trim().length < 3) return 'Rivalry title must be at least 3 characters.';
      if ((formState.summary || '').trim().length < 10) return 'Summary must be at least 10 characters.';
    } else if (modalMode === 'match') {
      if (!formState.event_id) return 'Please select an event.';
      if (!(formState.match_type || '').trim()) return 'Match type is required.';
    } else if (modalMode === 'event') {
      if ((formState.name || '').trim().length < 3) return 'Event name must be at least 3 characters.';
      if (!formState.event_date) return 'Event date is required.';
      if (!(formState.venue || '').trim() || !(formState.city || '').trim()) {
        return 'Venue and city are required.';
      }
      if ((formState.summary || '').trim().length < 10) return 'Event summary must be at least 10 characters.';
    } else if (modalMode === 'championship') {
      if ((formState.name || '').trim().length < 3) return 'Championship name must be at least 3 characters.';
      if ((formState.description || '').trim().length < 10) {
        return 'Championship description must be at least 10 characters.';
      }
    }
    return '';
  };

  // --- Save Handlers ---
  const handleSave = async (e, overrideStatus = null) => {
    if (e) e.preventDefault();
    setFormError('');

    const validationMsg = validateAdminForm();
    if (validationMsg) {
      setFormError(validationMsg);
      return;
    }

    setSaving(true);

    try {
      if (modalMode === 'superstar') {
        const normalizedVerification = formState.verification_status || 'verified';
        const payload = {
          ...formState,
          verification_status: normalizedVerification,
          is_published:
            normalizedVerification === 'pending_verification'
              ? false
              : Boolean(formState.is_published),
          debut_year: formState.debut_date
            ? Number(formState.debut_date.slice(0, 4))
            : Number(formState.debut_year || 2000),
        };
        if (editingId) {
          await api.put(`/superstars/${editingId}`, payload);
          showToast('Superstar updated in PostgreSQL.');
        } else {
          await api.post('/superstars', payload);
          showToast('New superstar saved to PostgreSQL.');
        }
      } else if (modalMode === 'rivalry') {
        const normalizedVerification = formState.verification_status || 'verified';
        const payload = {
          ...formState,
          verification_status: normalizedVerification,
          is_published:
            normalizedVerification === 'pending_verification'
              ? false
              : Boolean(formState.is_published),
        };
        if (editingId) {
          await api.put(`/rivalries/${editingId}`, payload);
          showToast('Rivalry updated.');
        } else {
          await api.post('/rivalries', payload);
          showToast('Rivalry created.');
        }
      } else if (modalMode === 'match') {
        const normalizedVerification = formState.verification_status || 'verified';
        const payload = {
          ...formState,
          verification_status: normalizedVerification,
          is_published:
            normalizedVerification === 'pending_verification'
              ? false
              : Boolean(formState.is_published),
        };
        if (editingId) {
          await api.put(`/matches/${editingId}`, payload);
          showToast('Match updated.');
        } else {
          await api.post('/matches', payload);
          showToast('Match saved.');
        }
      } else if (modalMode === 'event') {
        const normalizedVerification = formState.verification_status || 'verified';
        const payload = {
          ...formState,
          verification_status: normalizedVerification,
          is_published:
            normalizedVerification === 'pending_verification'
              ? false
              : Boolean(formState.is_published),
        };
        if (editingId) {
          await api.put(`/events/${editingId}`, payload);
          showToast('Event updated.');
        } else {
          await api.post('/events', payload);
          showToast('Event created.');
        }
      } else if (modalMode === 'championship') {
        const normalizedVerification = formState.verification_status || 'verified';
        const payload = {
          ...formState,
          verification_status: normalizedVerification,
          is_published:
            normalizedVerification === 'pending_verification'
              ? false
              : Boolean(formState.is_published),
        };
        if (editingId) {
          await api.put(`/championships/${editingId}`, payload);
          showToast('Championship updated.');
        } else {
          await api.post('/championships', payload);
          showToast('Championship created.');
        }
      } else if (modalMode === 'reign') {
        await api.post(`/championships/${editingId}/reigns`, formState);
        showToast('Championship reign saved.');
      } else if (modalMode === 'article') {
        const payload = {
          ...formState,
          status: overrideStatus || formState.status || 'published',
        };
        if (editingId) {
          await api.put(`/articles/${editingId}`, payload);
          showToast(`Article saved (${payload.status}).`);
        } else {
          await api.post('/articles', payload);
          showToast(`Article ${payload.status === 'draft' ? 'saved as draft' : 'published'}.`);
        }
      } else if (modalMode === 'media') {
        if (editingId) {
          await api.put(`/media/${editingId}`, formState);
          showToast('Media metadata updated.');
        } else {
          if (!formState.file) {
            setFormError('Please select a valid image or audio file.');
            setSaving(false);
            return;
          }
          const fd = new FormData();
          fd.append('title', formState.title);
          fd.append('alt_text', formState.alt_text || '');
          fd.append('entity_type', formState.entity_type || 'general');
          if ((formState.entity_type || 'general') === 'superstar') {
            fd.append('gender', formState.gender || 'Male');
          }
          fd.append('license_notes', formState.license_notes || '');
          fd.append('is_licensed', String(Boolean(formState.is_licensed)));
          fd.append('file', formState.file);
          await api.post('/media', fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          showToast('Media file uploaded and saved.');
        }
      }

      closeModal();
      fetchAll();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Unable to save record.'));
    } finally {
      setSaving(false);
    }
  };

  const handleAddTimelineMoment = async () => {
    setFormError('');
    setSaving(true);
    try {
      const res = await api.post(`/rivalries/${editingId}/timeline`, {
        moment_date: formState.moment_date,
        title: formState.moment_title,
        description: formState.moment_description,
        event_id: formState.event_id || null,
        significance_order: Number(formState.significance_order || 1),
      });
      setTimelineMoments((prev) => [...prev, res.data.data]);
      setFormState((prev) => ({
        ...prev,
        moment_title: '',
        moment_description: '',
        significance_order: (prev.significance_order || 1) + 1,
      }));
      showToast('Timeline chapter added.');
      fetchAll();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Failed to add chapter.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTimelineMoment = async (momentId) => {
    try {
      await api.delete(`/rivalry-timeline/${momentId}`);
      setTimelineMoments((prev) => prev.filter((m) => m.id !== momentId));
      showToast('Timeline chapter deleted.');
      fetchAll();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Failed to delete chapter.'));
    }
  };

  const handleDelete = async (endpoint, label) => {
    if (!window.confirm(`Delete ${label}? This action cannot be undone.`)) return;
    try {
      await api.delete(endpoint);
      showToast(`${label} deleted.`);
      fetchAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Delete failed.'));
    }
  };

  const handleToggleArticlePublish = async (article) => {
    const nextStatus = article.status === 'published' ? 'draft' : 'published';
    try {
      await api.put(`/articles/${article.id}`, { status: nextStatus });
      showToast(`Article marked as ${nextStatus}.`);
      fetchAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update status.'));
    }
  };

  const handleMessageStatus = async (id, status) => {
    try {
      await api.patch(`/contact/${id}`, { status });
      showToast(`Message marked as ${status}.`);
      fetchAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update message.'));
    }
  };

  const filteredSuperstars = useMemo(() => {
    const q = superstarSearch.trim().toLowerCase();
    if (!q) return superstars;
    return superstars.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.full_name?.toLowerCase().includes(q) ||
        s.moniker?.toLowerCase().includes(q) ||
        s.finisher?.toLowerCase().includes(q)
    );
  }, [superstars, superstarSearch]);

  const maleSuperstars = useMemo(
    () => filteredSuperstars.filter((s) => (s.gender || (s.division === "Women's" ? 'Female' : 'Male')) !== 'Female'),
    [filteredSuperstars]
  );

  const femaleSuperstars = useMemo(
    () => filteredSuperstars.filter((s) => (s.gender || (s.division === "Women's" ? 'Female' : 'Male')) === 'Female'),
    [filteredSuperstars]
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <LoadingState label="Opening RAW IS WAR Admin Control Room..." rows={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <ErrorState message={error} onRetry={fetchAll} />
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'superstars', label: 'Superstars', icon: Users, count: stats?.superstars },
    { id: 'rivalries', label: 'Rivalries', icon: Swords, count: stats?.rivalries },
    { id: 'matches', label: 'Matches', icon: Award, count: stats?.matches },
    { id: 'events', label: 'Events', icon: Calendar, count: stats?.events },
    { id: 'championships', label: 'Championships', icon: Trophy, count: stats?.championships },
    { id: 'articles', label: 'Articles', icon: FileText, count: stats?.stories },
    { id: 'media', label: 'Media', icon: ImageIcon, count: stats?.media },
    { id: 'messages', label: 'Inbox', icon: Mail, count: stats?.unread_messages },
  ];

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 lg:px-8 xl:px-10">
      <SeoMeta
        title="Admin Control Room"
        description="Manage RAW IS WAR superstars, rivalries, matches, events, championships, articles, and licensed media."
        noIndex
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-amber-500/60 bg-arena-charcoal px-4 py-3 text-xs font-bold uppercase tracking-wider text-amber-300 shadow-gold">
          {toast}
        </div>
      )}

      {/* Control Room Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-500">
            Authenticated as {user?.username} ({user?.email})
          </p>
          <h1 className="mt-1 font-arena text-5xl tracking-wider text-white">
            RAW IS WAR <span className="gold-shimmer-text">ADMIN CONTROL ROOM</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-arena-charcoal px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-200 transition hover:border-red-600 hover:text-white"
        >
          <LogOut className="h-4 w-4 text-red-500" /> Sign Out
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition ${
                active
                  ? 'bg-red-600 text-white shadow-crimson'
                  : 'border border-zinc-800 bg-arena-charcoal text-zinc-300 hover:border-zinc-600'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="rounded-full bg-black/35 px-2 py-0.5 text-[10px]">{tab.count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* 2. DASHBOARD OVERVIEW */}
      {activeTab === 'overview' && stats && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Superstars', val: stats.superstars, tab: 'superstars', division: 'split', icon: Users, color: 'text-red-400' },
              { label: 'Male Superstars', val: stats.male_superstars ?? maleSuperstars.length, tab: 'superstars', division: 'Male', icon: Users, color: 'text-sky-400' },
              { label: 'Female Superstars', val: stats.female_superstars ?? femaleSuperstars.length, tab: 'superstars', division: 'Female', icon: Users, color: 'text-pink-400' },
              { label: 'Total Rivalries', val: stats.rivalries, tab: 'rivalries', icon: Swords, color: 'text-amber-400' },
              { label: 'Total Events', val: stats.events, tab: 'events', icon: Calendar, color: 'text-red-400' },
              { label: 'Total Matches', val: stats.matches, tab: 'matches', icon: Award, color: 'text-amber-400' },
              { label: 'Total Championships', val: stats.championships, tab: 'championships', icon: Trophy, color: 'text-amber-300' },
              { label: 'Total Articles', val: stats.stories, tab: 'articles', icon: FileText, color: 'text-red-400' },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => {
                    if (card.division) setSuperstarDivisionView(card.division);
                    setActiveTab(card.tab);
                  }}
                  className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-arena-charcoal/90 p-6 text-left transition hover:border-red-600/70 hover:shadow-crimson"
                >
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400">
                      {card.label}
                    </p>
                    <p className="mt-2 font-arena text-5xl text-white">{card.val}</p>
                  </div>
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-800 bg-arena-obsidian">
                    <Icon className={`h-7 w-7 ${card.color}`} />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-arena-obsidian/80 p-6">
            <h2 className="font-arena text-3xl text-white">QUICK CREATE ACTIONS</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => openSuperstarModal()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500"
              >
                <Plus className="h-4 w-4" /> New Superstar
              </button>
              <button
                type="button"
                onClick={() => openRivalryModal()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/60 bg-amber-950/30 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-amber-300 hover:bg-amber-500 hover:text-black"
              >
                <Plus className="h-4 w-4" /> New Rivalry
              </button>
              <button
                type="button"
                onClick={() => openMatchModal()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-arena-charcoal px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-red-500"
              >
                <Plus className="h-4 w-4" /> New Match
              </button>
              <button
                type="button"
                onClick={() => openEventModal()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-arena-charcoal px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-red-500"
              >
                <Plus className="h-4 w-4" /> New Event
              </button>
              <button
                type="button"
                onClick={() => openArticleModal()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-arena-charcoal px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-amber-400"
              >
                <Plus className="h-4 w-4" /> Write Article
              </button>
              <button
                type="button"
                onClick={() => openMediaModal()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-arena-charcoal px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-amber-400"
              >
                <Plus className="h-4 w-4" /> Upload Media
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. SUPERSTAR MANAGEMENT (SEPARATE MALE & FEMALE DIVISIONS) */}
      {activeTab === 'superstars' && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-arena text-3xl text-white">SUPERSTAR MANAGEMENT</h2>
              <p className="text-xs text-zinc-400">
                Male and Female rosters are managed separately with dedicated division folders.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <input
                  type="search"
                  value={superstarSearch}
                  onChange={(e) => setSuperstarSearch(e.target.value)}
                  placeholder="Filter superstars..."
                  aria-label="Filter superstars in admin"
                  className="rounded-xl border border-zinc-700 bg-arena-black py-2 pl-8 pr-3 text-xs text-white placeholder-zinc-500 focus:border-red-600 focus:outline-none"
                />
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
              </div>
              {[
                { id: 'split', label: 'Separate Both', count: filteredSuperstars.length },
                { id: 'Male', label: 'Male Division', count: maleSuperstars.length },
                { id: 'Female', label: 'Female Division', count: femaleSuperstars.length },
              ].map((view) => {
                const active = superstarDivisionView === view.id;
                return (
                  <button
                    key={view.id}
                    type="button"
                    onClick={() => setSuperstarDivisionView(view.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold uppercase tracking-wider transition ${
                      active
                        ? view.id === 'Female'
                          ? 'border-pink-500/80 bg-pink-600/25 text-pink-200'
                          : view.id === 'Male'
                            ? 'border-sky-500/80 bg-sky-600/25 text-sky-200'
                            : 'border-red-600 bg-red-600 text-white'
                        : 'border-zinc-700 bg-arena-charcoal text-zinc-400 hover:border-zinc-500 hover:text-white'
                    }`}
                  >
                    <span>{view.label}</span>
                    <span className="rounded-full bg-black/35 px-1.5 py-0.5 text-[10px]">
                      {view.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {(superstarDivisionView === 'split' || superstarDivisionView === 'Male') && (
            <MaleSuperstarsSection
              superstars={maleSuperstars}
              onAdd={(div) => openSuperstarModal(null, div)}
              onEdit={openSuperstarModal}
              onDelete={handleDelete}
            />
          )}

          {(superstarDivisionView === 'split' || superstarDivisionView === 'Female') && (
            <FemaleSuperstarsSection
              superstars={femaleSuperstars}
              onAdd={(div) => openSuperstarModal(null, div)}
              onEdit={openSuperstarModal}
              onDelete={handleDelete}
            />
          )}
        </div>
      )}

      {/* 4. RIVALRY MANAGEMENT */}
      {activeTab === 'rivalries' && (
        <div className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-arena text-3xl text-white">RIVALRY MANAGEMENT</h2>
            <button
              type="button"
              onClick={() => openRivalryModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500"
            >
              <Plus className="h-4 w-4" /> Add Rivalry
            </button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-arena-charcoal/85">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-arena-obsidian text-[11px] uppercase tracking-widest text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Rivalry</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">Chapters</th>
                  <th className="px-4 py-3">Matches</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {rivalries.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-semibold text-white">
                      <Link to={`/rivalries/${r.slug}`} className="hover:text-amber-300">
                        {r.title}
                      </Link>
                      <p className="text-xs text-zinc-500">
                        {(r.participants || []).map((p) => p.name).join(' vs. ')}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">
                      {r.start_year}–{r.end_year || 'Present'}
                    </td>
                    <td className="px-4 py-3 text-amber-300 font-semibold">{r.moment_count}</td>
                    <td className="px-4 py-3 text-zinc-300">{r.match_count}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => openTimelineModal(r)}
                          className="rounded-lg border border-zinc-700 px-2.5 py-1 text-xs font-bold text-amber-300 hover:border-amber-400"
                        >
                          <Clock className="mr-1 inline h-3 w-3" /> Chapters
                        </button>
                        <button
                          type="button"
                          onClick={() => openRivalryModal(r)}
                          className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-amber-400 hover:text-amber-300"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(`/rivalries/${r.id}`, r.title)}
                          className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-red-500 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. MATCH MANAGEMENT */}
      {activeTab === 'matches' && (
        <div className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-arena text-3xl text-white">MATCH MANAGEMENT</h2>
            <button
              type="button"
              onClick={() => openMatchModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500"
            >
              <Plus className="h-4 w-4" /> Create Match
            </button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-arena-charcoal/85">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-arena-obsidian text-[11px] uppercase tracking-widest text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Match &amp; Participants</th>
                  <th className="px-4 py-3">Event &amp; Date</th>
                  <th className="px-4 py-3">Winner</th>
                  <th className="px-4 py-3">Rivalry</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {matches.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">
                        {m.match_type}: {m.stipulation}
                      </p>
                      <p className="text-xs text-zinc-400">
                        {(m.participants || []).map((p) => p.name).join(' vs. ') || 'Unassigned'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-300">
                      <Link to={`/events/${m.event_slug}`} className="font-semibold hover:text-amber-300">
                        {m.event_name}
                      </Link>
                      <p className="text-zinc-500">
                        {formatDate(m.effective_match_date || m.event_date)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-emerald-400">
                      {m.winner_name || 'Draw'}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-400">
                      {m.rivalry_title || '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => openMatchModal(m)}
                          className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-amber-400 hover:text-amber-300"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(`/matches/${m.id}`, `match #${m.id}`)}
                          className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-red-500 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. EVENT MANAGEMENT */}
      {activeTab === 'events' && (
        <div className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-arena text-3xl text-white">EVENT MANAGEMENT</h2>
            <button
              type="button"
              onClick={() => openEventModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500"
            >
              <Plus className="h-4 w-4" /> Add Event
            </button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-arena-charcoal/85">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-arena-obsidian text-[11px] uppercase tracking-widest text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Matches</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="px-4 py-3 font-semibold text-white">
                      <Link to={`/events/${ev.slug}`} className="hover:text-amber-300">
                        {ev.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">{formatDate(ev.event_date)}</td>
                    <td className="px-4 py-3 text-zinc-400">
                      {ev.venue}, {ev.city}
                    </td>
                    <td className="px-4 py-3 text-amber-400 font-semibold">{ev.match_count}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => openMatchModal(null, ev)}
                          className="rounded-lg border border-zinc-700 px-2.5 py-1 text-xs font-bold text-amber-300 hover:border-amber-400"
                        >
                          + Match
                        </button>
                        <button
                          type="button"
                          onClick={() => openEventModal(ev)}
                          className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-amber-400 hover:text-amber-300"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(`/events/${ev.id}`, ev.name)}
                          className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-red-500 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. CHAMPIONSHIP MANAGEMENT */}
      {activeTab === 'championships' && (
        <div className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-arena text-3xl text-white">CHAMPIONSHIP MANAGEMENT</h2>
            <button
              type="button"
              onClick={() => openChampionshipModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500"
            >
              <Plus className="h-4 w-4" /> Add Championship
            </button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-arena-charcoal/85">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-arena-obsidian text-[11px] uppercase tracking-widest text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Current Champion</th>
                  <th className="px-4 py-3">Reigns</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {championships.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-semibold text-white">
                      <Link to={`/championships/${c.slug}`} className="hover:text-amber-300">
                        {c.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={c.status === 'Active' ? 'gold' : 'retired'}>{c.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">
                      {c.current_champion_name || 'Vacant / Retired'}
                    </td>
                    <td className="px-4 py-3 text-amber-400 font-semibold">{c.total_reigns}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => openReignModal(c)}
                          className="rounded-lg border border-zinc-700 px-2.5 py-1 text-xs font-bold text-amber-300 hover:border-amber-400"
                        >
                          + Reign
                        </button>
                        <button
                          type="button"
                          onClick={() => openChampionshipModal(c)}
                          className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-amber-400 hover:text-amber-300"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(`/championships/${c.id}`, c.name)}
                          className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-red-500 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. ARTICLE MANAGEMENT */}
      {activeTab === 'articles' && (
        <div className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-arena text-3xl text-white">ARTICLE MANAGEMENT</h2>
            <button
              type="button"
              onClick={() => openArticleModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500"
            >
              <Plus className="h-4 w-4" /> Write Article
            </button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-arena-charcoal/85">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-arena-obsidian text-[11px] uppercase tracking-widest text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Article</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Published</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {articles.map((art) => (
                  <tr key={art.id}>
                    <td className="px-4 py-3 font-semibold text-white">
                      <Link to={`/stories/${art.slug}`} className="hover:text-amber-300">
                        {art.title}
                      </Link>
                      <p className="text-xs text-zinc-500">{art.author}</p>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">{art.category}</td>
                    <td className="px-4 py-3">
                      <Badge variant={art.status === 'published' ? 'face' : 'gold'}>
                        {art.status || 'published'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-400">
                      {formatDate(art.published_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleArticlePublish(art)}
                          className="rounded-lg border border-zinc-700 px-2.5 py-1 text-xs font-bold text-amber-300 hover:border-amber-400"
                        >
                          {art.status === 'published' ? 'Move to Draft' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openArticleModal(art)}
                          className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-amber-400 hover:text-amber-300"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(`/articles/${art.id}`, art.title)}
                          className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-red-500 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 9. MEDIA MANAGEMENT */}
      {activeTab === 'media' && (
        <div className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-arena text-3xl text-white">LICENSED MEDIA LIBRARY</h2>
            <button
              type="button"
              onClick={() => openMediaModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500"
            >
              <Plus className="h-4 w-4" /> Upload Media
            </button>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {mediaRecords.map((m) => (
              <div
                key={m.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800 bg-arena-charcoal/90"
              >
                <div>
                  <div className="flex h-40 items-center justify-center overflow-hidden bg-arena-obsidian">
                    {m.media_type === 'image' ? (
                      <img
                        src={m.public_url}
                        alt={m.alt_text || m.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <audio controls src={m.public_url} className="w-11/12" />
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={m.is_licensed ? 'face' : 'crimson'}>
                        {m.is_licensed ? 'Licensed / Original' : 'Unverified'}
                      </Badge>
                      <Badge>{m.entity_type}</Badge>
                    </div>
                    <h3 className="mt-2 font-arena text-2xl text-white">{m.title}</h3>
                    {m.alt_text && (
                      <p className="mt-1 text-xs text-zinc-400">{m.alt_text}</p>
                    )}
                    <p className="mt-2 text-[11px] text-amber-300/90">
                      License: {m.license_notes}
                    </p>
                  </div>
                </div>
                <div className="flex justify-end gap-2 border-t border-zinc-800 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => openMediaModal(m)}
                    className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-amber-400 hover:text-amber-300"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(`/media/${m.id}`, m.title)}
                    className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-red-500 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* INBOX MESSAGES */}
      {activeTab === 'messages' && (
        <div className="mt-6 space-y-4">
          <h2 className="font-arena text-3xl text-white">SUBMISSIONS &amp; INQUIRIES</h2>
          {messages.length === 0 ? (
            <p className="text-sm text-zinc-500">No messages in the inbox.</p>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="rounded-2xl border border-zinc-800 bg-arena-charcoal/85 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={msg.status === 'unread' ? 'crimson' : 'default'}>
                      {msg.status}
                    </Badge>
                    <Badge variant="gold">{msg.category}</Badge>
                    <span className="text-xs text-zinc-400">
                      {msg.name} ({msg.email}) &bull; {formatDate(msg.created_at)}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {msg.status !== 'read' && (
                      <button
                        type="button"
                        onClick={() => handleMessageStatus(msg.id, 'read')}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1 text-xs text-emerald-300 hover:border-emerald-500"
                      >
                        <Check className="h-3.5 w-3.5" /> Mark Read
                      </button>
                    )}
                    {msg.status !== 'archived' && (
                      <button
                        type="button"
                        onClick={() => handleMessageStatus(msg.id, 'archived')}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:border-amber-400"
                      >
                        <Archive className="h-3.5 w-3.5" /> Archive
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(`/contact/${msg.id}`, `message #${msg.id}`)}
                      className="rounded-lg border border-zinc-700 p-1.5 text-zinc-400 hover:border-red-500 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="mt-2 font-arena text-2xl text-white">{msg.subject}</h3>
                <p className="mt-1 text-sm text-zinc-300">{msg.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      <AdminFormsModal
        modalMode={modalMode}
        editingId={editingId}
        formState={formState}
        setFormState={setFormState}
        formError={formError}
        saving={saving}
        onClose={closeModal}
        onSave={handleSave}
        eras={eras}
        superstars={superstars}
        rivalries={rivalries}
        events={events}
        championships={championships}
        timelineMoments={timelineMoments}
        onAddTimelineMoment={handleAddTimelineMoment}
        onDeleteTimelineMoment={handleDeleteTimelineMoment}
        onRefreshMedia={fetchAll}
      />
    </div>
  );
}
