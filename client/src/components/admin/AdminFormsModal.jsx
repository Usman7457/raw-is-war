import Modal from '../common/Modal';
import RichTextEditor from './RichTextEditor';
import ImageUploaderField from './ImageUploaderField';
import { Trash2, Plus, Calendar } from 'lucide-react';
import { formatDate } from '../../utils/formatters';

export const inputClass =
  'w-full rounded-xl border border-zinc-700 bg-arena-black px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-red-600 focus:outline-none';
export const labelClass =
  'mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-400';

function ArchiveVerificationControls({ formState, setFormState, idPrefix }) {
  const verificationStatus = formState.verification_status || 'verified';
  const isPending = verificationStatus === 'pending_verification';
  const isPublished = isPending ? false : Boolean(formState.is_published);

  return (
    <div className="space-y-3 rounded-xl border border-zinc-800 bg-arena-black/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
          Archival Verification &amp; Publication
        </span>
        <span className="text-[11px] text-zinc-400">
          {isPending
            ? 'Pending records stay hidden from the public archive.'
            : isPublished
              ? 'Live on public RAW IS WAR pages.'
              : 'Verified but currently unpublished.'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}_verification_status`} className={labelClass}>
            Verification Status
          </label>
          <select
            id={`${idPrefix}_verification_status`}
            className={inputClass}
            value={verificationStatus}
            onChange={(e) => {
              const nextStatus = e.target.value;
              setFormState({
                ...formState,
                verification_status: nextStatus,
                is_published:
                  nextStatus === 'pending_verification'
                    ? false
                    : formState.is_published !== undefined
                      ? Boolean(formState.is_published)
                      : true,
              });
            }}
          >
            <option value="verified">verified</option>
            <option value="pending_verification">pending_verification</option>
          </select>
        </div>

        <div className="flex items-center gap-2.5 pt-5">
          <input
            id={`${idPrefix}_is_published`}
            type="checkbox"
            disabled={isPending}
            checked={isPublished}
            onChange={(e) =>
              setFormState({ ...formState, is_published: e.target.checked })
            }
          />
          <label
            htmlFor={`${idPrefix}_is_published`}
            className={`text-xs font-bold ${isPending ? 'text-zinc-500' : 'text-emerald-300'}`}
          >
            Publish to Public Archive ({isPublished ? 'Published' : 'Unpublished'})
          </label>
        </div>
      </div>

      <div>
        <label htmlFor={`${idPrefix}_source_references`} className={labelClass}>
          Source References
        </label>
        <textarea
          id={`${idPrefix}_source_references`}
          rows={2}
          placeholder="Cite primary sources, Wikipedia, Cagematch, ProFightDB, or broadcast dates..."
          className={inputClass}
          value={formState.source_references || ''}
          onChange={(e) =>
            setFormState({ ...formState, source_references: e.target.value })
          }
        />
      </div>
    </div>
  );
}

export default function AdminFormsModal({
  modalMode,
  editingId,
  formState,
  setFormState,
  formError,
  saving,
  onClose,
  onSave,
  eras,
  superstars,
  rivalries,
  events,
  championships,
  timelineMoments,
  onAddTimelineMoment,
  onDeleteTimelineMoment,
  onRefreshMedia,
}) {
  const modalTitleMap = {
    superstar: editingId ? 'Edit Superstar' : 'Create Superstar',
    rivalry: editingId ? 'Edit Rivalry' : 'Create Rivalry',
    timeline: `Rivalry Timeline & Chapters: ${formState.rivalryTitle || ''}`,
    event: editingId ? 'Edit Event' : 'Create Event',
    match: editingId ? 'Edit Match' : 'Create Match',
    championship: editingId ? 'Edit Championship' : 'Create Championship',
    reign: `Log Championship Reign: ${formState.champName || ''}`,
    article: editingId ? 'Edit Article' : 'Create Article',
    media: editingId ? 'Edit Media Record' : 'Upload Licensed Media',
  };

  const toggleMatchParticipant = (id) => {
    const current = Array.isArray(formState.participant_ids) ? formState.participant_ids : [];
    const exists = current.includes(id);
    const next = exists ? current.filter((x) => x !== id) : [...current, id];
    setFormState({ ...formState, participant_ids: next });
  };

  const toggleRivalryParticipant = (superstarId, side) => {
    const current = Array.isArray(formState.participants) ? formState.participants : [];
    const existing = current.find((p) => Number(p.superstar_id) === superstarId);
    let next;
    if (existing && existing.side === side) {
      next = current.filter((p) => Number(p.superstar_id) !== superstarId);
    } else if (existing) {
      next = current.map((p) =>
        Number(p.superstar_id) === superstarId ? { ...p, side } : p
      );
    } else {
      next = [
        ...current,
        {
          superstar_id: superstarId,
          side,
          role_label: side === 'A' ? 'Side A Rival' : 'Side B Rival',
        },
      ];
    }
    setFormState({ ...formState, participants: next });
  };

  return (
    <Modal
      isOpen={Boolean(modalMode)}
      onClose={onClose}
      title={modalTitleMap[modalMode] || 'Admin Form'}
      maxWidth={modalMode === 'article' || modalMode === 'rivalry' || modalMode === 'superstar' ? 'max-w-3xl' : 'max-w-2xl'}
    >
      {modalMode === 'timeline' ? (
        <div className="space-y-5">
          {formError && (
            <div className="rounded-xl border border-red-700 bg-red-950/60 p-3 text-xs text-red-200">
              {formError}
            </div>
          )}

          {/* Existing Timeline Chapters */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-amber-400">
              Recorded Storyline Chapters ({timelineMoments.length})
            </h4>
            {timelineMoments.length === 0 ? (
              <p className="text-xs text-zinc-500">No chapters logged for this rivalry yet.</p>
            ) : (
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {timelineMoments.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-zinc-800 bg-arena-black p-3"
                  >
                    <div>
                      <p className="text-[11px] font-bold text-amber-300">
                        <Calendar className="mr-1 inline h-3 w-3" />
                        {formatDate(m.moment_date)} {m.event_name ? `• ${m.event_name}` : ''}
                      </p>
                      <p className="text-sm font-semibold text-white">{m.title}</p>
                      <p className="mt-0.5 text-xs text-zinc-400">{m.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteTimelineMoment(m.id)}
                      className="rounded-lg border border-zinc-700 p-1.5 text-zinc-400 hover:border-red-500 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add New Chapter Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onAddTimelineMoment();
            }}
            className="space-y-3 border-t border-zinc-800 pt-4"
          >
            <h4 className="text-xs font-bold uppercase tracking-widest text-red-400">
              Add Timeline Chapter
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className={labelClass}>Date</label>
                <input
                  type="date"
                  required
                  className={inputClass}
                  value={formState.moment_date || ''}
                  onChange={(e) => setFormState({ ...formState, moment_date: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Order #</label>
                <input
                  type="number"
                  min="1"
                  className={inputClass}
                  value={formState.significance_order ?? timelineMoments.length + 1}
                  onChange={(e) =>
                    setFormState({ ...formState, significance_order: e.target.value })
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Connected Event</label>
                <select
                  className={inputClass}
                  value={formState.event_id || ''}
                  onChange={(e) => setFormState({ ...formState, event_id: e.target.value })}
                >
                  <option value="">None / Weekly TV</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={labelClass}>Chapter Title</label>
              <input
                required
                className={inputClass}
                value={formState.moment_title || ''}
                onChange={(e) => setFormState({ ...formState, moment_title: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Chapter Description</label>
              <textarea
                rows={2}
                required
                className={inputClass}
                value={formState.moment_description || ''}
                onChange={(e) =>
                  setFormState({ ...formState, moment_description: e.target.value })
                }
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-bold uppercase text-zinc-300"
              >
                Done
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold uppercase text-white hover:bg-red-500 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" /> Add Chapter
              </button>
            </div>
          </form>
        </div>
      ) : (
        <form onSubmit={onSave} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-red-700 bg-red-950/60 p-3 text-xs text-red-200">
              {formError}
            </div>
          )}

          {/* SUPERSTAR FORM */}
          {modalMode === 'superstar' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Ring Name *</label>
                  <input
                    required
                    className={inputClass}
                    value={formState.name || ''}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Real / Full Name</label>
                  <input
                    className={inputClass}
                    value={formState.full_name || ''}
                    onChange={(e) => setFormState({ ...formState, full_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Nickname / Moniker</label>
                  <input
                    className={inputClass}
                    value={formState.moniker || ''}
                    onChange={(e) => setFormState({ ...formState, moniker: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Wrestling Style</label>
                  <input
                    className={inputClass}
                    value={formState.wrestling_style || ''}
                    onChange={(e) =>
                      setFormState({ ...formState, wrestling_style: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelClass}>Career Status</label>
                  <select
                    className={inputClass}
                    value={formState.status}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                  >
                    <option value="Active">Active</option>
                    <option value="Legend">Legend</option>
                    <option value="Hall of Fame">Hall of Fame</option>
                    <option value="Retired">Retired</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Alignment</label>
                  <select
                    className={inputClass}
                    value={formState.alignment}
                    onChange={(e) => setFormState({ ...formState, alignment: e.target.value })}
                  >
                    <option value="Face">Face</option>
                    <option value="Heel">Heel</option>
                    <option value="Tweener">Tweener</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Division / Gender</label>
                  <select
                    className={inputClass}
                    value={formState.gender || 'Male'}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        gender: e.target.value,
                        division: e.target.value === 'Female' ? "Women's" : formState.division === "Women's" ? 'Heavyweight' : formState.division,
                      })
                    }
                  >
                    <option value="Male">Male Division</option>
                    <option value="Female">Female Division</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Career Debut Date</label>
                  <input
                    type="date"
                    className={inputClass}
                    value={formState.debut_date || ''}
                    onChange={(e) => setFormState({ ...formState, debut_date: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Last Match Date</label>
                  <input
                    type="date"
                    className={inputClass}
                    value={formState.last_match_date || ''}
                    onChange={(e) =>
                      setFormState({ ...formState, last_match_date: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelClass}>Finisher *</label>
                  <input
                    required
                    className={inputClass}
                    value={formState.finisher || ''}
                    onChange={(e) => setFormState({ ...formState, finisher: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Era</label>
                  <select
                    className={inputClass}
                    value={formState.era_id || ''}
                    onChange={(e) => setFormState({ ...formState, era_id: e.target.value })}
                  >
                    <option value="">Select Era</option>
                    {eras.map((er) => (
                      <option key={er.id} value={er.id}>
                        {er.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Nationality</label>
                  <input
                    className={inputClass}
                    value={formState.nationality || ''}
                    onChange={(e) => setFormState({ ...formState, nationality: e.target.value })}
                  />
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <input
                    id="sup_featured"
                    type="checkbox"
                    checked={Boolean(formState.featured)}
                    onChange={(e) => setFormState({ ...formState, featured: e.target.checked })}
                  />
                  <label htmlFor="sup_featured" className="text-xs font-bold text-amber-300">
                    Mark as Featured Wrestler
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <ImageUploaderField
                  label="Profile Image"
                  value={formState.image_url}
                  entityType="superstar"
                  gender={formState.gender || 'Male'}
                  onChange={(url) => setFormState({ ...formState, image_url: url })}
                  onMediaCreated={onRefreshMedia}
                />
                <ImageUploaderField
                  label="Cover / Banner Image"
                  value={formState.banner_image_url}
                  entityType="superstar"
                  gender={formState.gender || 'Male'}
                  onChange={(url) => setFormState({ ...formState, banner_image_url: url })}
                  onMediaCreated={onRefreshMedia}
                />
              </div>

              <div>
                <label className={labelClass}>Short Summary Biography *</label>
                <textarea
                  rows={2}
                  required
                  className={inputClass}
                  value={formState.bio || ''}
                  onChange={(e) => setFormState({ ...formState, bio: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Early Career</label>
                  <textarea
                    rows={2}
                    className={inputClass}
                    value={formState.early_career || ''}
                    onChange={(e) => setFormState({ ...formState, early_career: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Championship Achievements</label>
                  <textarea
                    rows={2}
                    className={inputClass}
                    value={formState.major_achievements || ''}
                    onChange={(e) =>
                      setFormState({ ...formState, major_achievements: e.target.value })
                    }
                  />
                </div>
              </div>

              <ArchiveVerificationControls
                formState={formState}
                setFormState={setFormState}
                idPrefix="sup"
              />
            </div>
          )}

          {/* RIVALRY FORM */}
          {modalMode === 'rivalry' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Rivalry Title *</label>
                  <input
                    required
                    className={inputClass}
                    value={formState.title || ''}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Start Date</label>
                  <input
                    type="date"
                    className={inputClass}
                    value={formState.start_date || ''}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        start_date: e.target.value,
                        start_year: e.target.value ? e.target.value.slice(0, 4) : formState.start_year,
                      })
                    }
                  />
                </div>
                <div>
                  <label className={labelClass}>End Date</label>
                  <input
                    type="date"
                    className={inputClass}
                    value={formState.end_date || ''}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        end_date: e.target.value,
                        end_year: e.target.value ? e.target.value.slice(0, 4) : formState.end_year,
                      })
                    }
                  />
                </div>
                <div>
                  <label className={labelClass}>Start Year *</label>
                  <input
                    type="number"
                    required
                    className={inputClass}
                    value={formState.start_year || ''}
                    onChange={(e) => setFormState({ ...formState, start_year: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Status &amp; Intensity</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      className={inputClass}
                      value={formState.status}
                      onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                    >
                      <option value="Classic">Classic</option>
                      <option value="Ongoing">Ongoing</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      className={inputClass}
                      value={formState.intensity_rating ?? 9}
                      onChange={(e) =>
                        setFormState({ ...formState, intensity_rating: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Multi-Wrestler Selector */}
              <div>
                <label className={labelClass}>
                  Select Rivalry Participants (Side A / Side B)
                </label>
                <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-zinc-800 bg-arena-black p-3">
                  {superstars.map((s) => {
                    const p = (formState.participants || []).find(
                      (x) => Number(x.superstar_id) === s.id
                    );
                    return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-medium text-zinc-200">{s.name}</span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleRivalryParticipant(s.id, 'A')}
                            className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                              p?.side === 'A'
                                ? 'bg-amber-500 text-black'
                                : 'border border-zinc-700 text-zinc-400'
                            }`}
                          >
                            Side A
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleRivalryParticipant(s.id, 'B')}
                            className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                              p?.side === 'B'
                                ? 'bg-red-600 text-white'
                                : 'border border-zinc-700 text-zinc-400'
                            }`}
                          >
                            Side B
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className={labelClass}>Storyline Summary *</label>
                <textarea
                  rows={2}
                  required
                  className={inputClass}
                  value={formState.summary || ''}
                  onChange={(e) => setFormState({ ...formState, summary: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>How It Started</label>
                  <textarea
                    rows={2}
                    className={inputClass}
                    value={formState.how_it_started || ''}
                    onChange={(e) => setFormState({ ...formState, how_it_started: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>How It Ended &amp; Conclusion</label>
                  <textarea
                    rows={2}
                    className={inputClass}
                    value={formState.how_it_ended || ''}
                    onChange={(e) => setFormState({ ...formState, how_it_ended: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Final Outcome &amp; Legacy</label>
                <textarea
                  rows={2}
                  className={inputClass}
                  value={formState.outcome || ''}
                  onChange={(e) => setFormState({ ...formState, outcome: e.target.value })}
                />
              </div>

              <ArchiveVerificationControls
                formState={formState}
                setFormState={setFormState}
                idPrefix="riv"
              />
            </div>
          )}

          {/* MATCH FORM */}
          {modalMode === 'match' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Event *</label>
                  <select
                    required
                    className={inputClass}
                    value={formState.event_id || ''}
                    onChange={(e) => setFormState({ ...formState, event_id: e.target.value })}
                  >
                    <option value="">Select Event</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Match Date</label>
                  <input
                    type="date"
                    className={inputClass}
                    value={formState.match_date || ''}
                    onChange={(e) => setFormState({ ...formState, match_date: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Match Type *</label>
                  <input
                    required
                    className={inputClass}
                    value={formState.match_type || ''}
                    onChange={(e) => setFormState({ ...formState, match_type: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Stipulation *</label>
                  <input
                    required
                    className={inputClass}
                    value={formState.stipulation || ''}
                    onChange={(e) => setFormState({ ...formState, stipulation: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Connect to Rivalry</label>
                  <select
                    className={inputClass}
                    value={formState.rivalry_id || ''}
                    onChange={(e) => setFormState({ ...formState, rivalry_id: e.target.value })}
                  >
                    <option value="">None</option>
                    {rivalries.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Championship on the Line</label>
                  <select
                    className={inputClass}
                    value={formState.championship_id || ''}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        championship_id: e.target.value,
                        title_on_line: Boolean(e.target.value),
                      })
                    }
                  >
                    <option value="">Non-Title Bout</option>
                    {championships.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Winner</label>
                  <select
                    className={inputClass}
                    value={formState.winner_id || ''}
                    onChange={(e) => setFormState({ ...formState, winner_id: e.target.value })}
                  >
                    <option value="">Draw / No Contest</option>
                    {superstars.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelClass}>Rating (0–5)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="5"
                      className={inputClass}
                      value={formState.rating ?? 4.5}
                      onChange={(e) => setFormState({ ...formState, rating: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Mins</label>
                    <input
                      type="number"
                      min="1"
                      className={inputClass}
                      value={formState.duration_minutes ?? 18}
                      onChange={(e) =>
                        setFormState({ ...formState, duration_minutes: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Multi-select Match Participants */}
              <div>
                <label className={labelClass}>Select Match Participants</label>
                <div className="grid max-h-36 grid-cols-2 gap-2 overflow-y-auto rounded-xl border border-zinc-800 bg-arena-black p-3 sm:grid-cols-3">
                  {superstars.map((s) => {
                    const checked = (formState.participant_ids || []).includes(s.id);
                    return (
                      <label
                        key={s.id}
                        className="flex cursor-pointer items-center gap-2 text-xs text-zinc-200"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMatchParticipant(s.id)}
                        />
                        <span className="truncate">{s.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className={labelClass}>Result &amp; Match Summary</label>
                <textarea
                  rows={2}
                  className={inputClass}
                  value={formState.summary || ''}
                  onChange={(e) => setFormState({ ...formState, summary: e.target.value })}
                />
              </div>

              <ArchiveVerificationControls
                formState={formState}
                setFormState={setFormState}
                idPrefix="match"
              />
            </div>
          )}

          {/* EVENT FORM */}
          {modalMode === 'event' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Event Name *</label>
                  <input
                    required
                    className={inputClass}
                    value={formState.name || ''}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Event Date *</label>
                  <input
                    type="date"
                    required
                    className={inputClass}
                    value={formState.event_date || ''}
                    onChange={(e) => setFormState({ ...formState, event_date: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Venue *</label>
                  <input
                    required
                    className={inputClass}
                    value={formState.venue || ''}
                    onChange={(e) => setFormState({ ...formState, venue: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>City *</label>
                  <input
                    required
                    className={inputClass}
                    value={formState.city || ''}
                    onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Event Type</label>
                  <select
                    className={inputClass}
                    value={formState.event_type}
                    onChange={(e) => setFormState({ ...formState, event_type: e.target.value })}
                  >
                    <option value="Pay-Per-View">Pay-Per-View</option>
                    <option value="Arena Special">Arena Special</option>
                    <option value="Tournament">Tournament</option>
                    <option value="Weekly Showdown">Weekly Showdown</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Attendance</label>
                  <input
                    type="number"
                    min="0"
                    className={inputClass}
                    value={formState.attendance ?? 18000}
                    onChange={(e) => setFormState({ ...formState, attendance: e.target.value })}
                  />
                </div>
              </div>
              <ImageUploaderField
                label="Event Poster Artwork"
                value={formState.poster_url}
                entityType="event"
                onChange={(url) => setFormState({ ...formState, poster_url: url })}
                onMediaCreated={onRefreshMedia}
              />
              <div>
                <label className={labelClass}>Event Description *</label>
                <textarea
                  rows={2}
                  required
                  className={inputClass}
                  value={formState.summary || ''}
                  onChange={(e) => setFormState({ ...formState, summary: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Historical Significance</label>
                <textarea
                  rows={2}
                  className={inputClass}
                  value={formState.historical_significance || ''}
                  onChange={(e) =>
                    setFormState({ ...formState, historical_significance: e.target.value })
                  }
                />
              </div>

              <ArchiveVerificationControls
                formState={formState}
                setFormState={setFormState}
                idPrefix="ev"
              />
            </div>
          )}

          {/* CHAMPIONSHIP FORM */}
          {modalMode === 'championship' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Championship Name *</label>
                  <input
                    required
                    className={inputClass}
                    value={formState.name || ''}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Division *</label>
                  <input
                    required
                    className={inputClass}
                    value={formState.division || ''}
                    onChange={(e) => setFormState({ ...formState, division: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Status</label>
                  <select
                    className={inputClass}
                    value={formState.status}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                  >
                    <option value="Active">Active</option>
                    <option value="Retired">Retired</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Belt Tier</label>
                  <select
                    className={inputClass}
                    value={formState.belt_tier}
                    onChange={(e) => setFormState({ ...formState, belt_tier: e.target.value })}
                  >
                    <option value="world">World</option>
                    <option value="secondary">Secondary</option>
                    <option value="tag">Tag Team</option>
                    <option value="womens">Women's</option>
                    <option value="hardcore">Hardcore</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Established Year *</label>
                  <input
                    type="number"
                    required
                    className={inputClass}
                    value={formState.established_year ?? 2020}
                    onChange={(e) =>
                      setFormState({ ...formState, established_year: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelClass}>Prestige Score (1–100)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    className={inputClass}
                    value={formState.prestige_score ?? 90}
                    onChange={(e) =>
                      setFormState({ ...formState, prestige_score: e.target.value })
                    }
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Description *</label>
                <textarea
                  rows={2}
                  required
                  className={inputClass}
                  value={formState.description || ''}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Championship History</label>
                <textarea
                  rows={2}
                  className={inputClass}
                  value={formState.championship_history || ''}
                  onChange={(e) =>
                    setFormState({ ...formState, championship_history: e.target.value })
                  }
                />
              </div>

              <ArchiveVerificationControls
                formState={formState}
                setFormState={setFormState}
                idPrefix="champ"
              />
            </div>
          )}

          {/* REIGN FORM */}
          {modalMode === 'reign' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelClass}>Champion Wrestler *</label>
                <select
                  className={inputClass}
                  value={formState.superstar_id || ''}
                  onChange={(e) => setFormState({ ...formState, superstar_id: e.target.value })}
                >
                  {superstars.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Winning Date *</label>
                <input
                  type="date"
                  required
                  className={inputClass}
                  value={formState.won_date || ''}
                  onChange={(e) => setFormState({ ...formState, won_date: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Losing Date (optional)</label>
                <input
                  type="date"
                  className={inputClass}
                  value={formState.lost_date || ''}
                  onChange={(e) => setFormState({ ...formState, lost_date: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Event Won At *</label>
                <input
                  required
                  className={inputClass}
                  value={formState.won_at_event_name || ''}
                  onChange={(e) =>
                    setFormState({ ...formState, won_at_event_name: e.target.value })
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Reign Number</label>
                <input
                  type="number"
                  min="1"
                  className={inputClass}
                  value={formState.reign_number ?? 1}
                  onChange={(e) => setFormState({ ...formState, reign_number: e.target.value })}
                />
              </div>
              <div className="flex items-center gap-2 sm:col-span-2">
                <input
                  id="reign_current"
                  type="checkbox"
                  checked={Boolean(formState.is_current)}
                  onChange={(e) => setFormState({ ...formState, is_current: e.target.checked })}
                />
                <label htmlFor="reign_current" className="text-xs font-semibold text-amber-300">
                  Set as Current Champion
                </label>
              </div>
            </div>
          )}

          {/* ARTICLE FORM (RICH TEXT + DRAFTS + SOURCES) */}
          {modalMode === 'article' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Article Title *</label>
                  <input
                    required
                    className={inputClass}
                    value={formState.title || ''}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Category</label>
                  <input
                    className={inputClass}
                    value={formState.category || ''}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Publication Status</label>
                  <select
                    className={inputClass}
                    value={formState.status || 'published'}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Author</label>
                  <input
                    className={inputClass}
                    value={formState.author || ''}
                    onChange={(e) => setFormState({ ...formState, author: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Read Time (mins)</label>
                  <input
                    type="number"
                    min="1"
                    className={inputClass}
                    value={formState.read_time_minutes ?? 5}
                    onChange={(e) =>
                      setFormState({ ...formState, read_time_minutes: e.target.value })
                    }
                  />
                </div>
              </div>

              <ImageUploaderField
                label="Cover Image"
                value={formState.cover_image}
                entityType="story"
                onChange={(url) => setFormState({ ...formState, cover_image: url })}
                onMediaCreated={onRefreshMedia}
              />

              <div>
                <label className={labelClass}>Short Excerpt *</label>
                <textarea
                  rows={2}
                  required
                  className={inputClass}
                  value={formState.excerpt || ''}
                  onChange={(e) => setFormState({ ...formState, excerpt: e.target.value })}
                />
              </div>

              <div>
                <label className={labelClass}>Article Content (Rich Text Editor) *</label>
                <RichTextEditor
                  value={formState.content || ''}
                  onChange={(html) => setFormState({ ...formState, content: html })}
                />
              </div>

              <div>
                <label className={labelClass}>Source References</label>
                <textarea
                  rows={2}
                  placeholder="Cite historical event broadcasts, dates, or archive references..."
                  className={inputClass}
                  value={formState.source_references || ''}
                  onChange={(e) =>
                    setFormState({ ...formState, source_references: e.target.value })
                  }
                />
              </div>
            </div>
          )}

          {/* MEDIA UPLOAD / EDIT FORM */}
          {modalMode === 'media' && (
            <div className="space-y-4">
              {!editingId && (
                <div>
                  <label className={labelClass}>Select Image or Audio File *</label>
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.svg,.wav,.mp3,.ogg"
                    onChange={(e) =>
                      setFormState({ ...formState, file: e.target.files?.[0] || null })
                    }
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-zinc-500">
                    Allowed: PNG, JPG, WEBP, SVG, WAV, MP3, OGG (Max 5 MB)
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Title *</label>
                  <input
                    required
                    className={inputClass}
                    value={formState.title || ''}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Entity Category</label>
                  <select
                    className={inputClass}
                    value={formState.entity_type || 'general'}
                    onChange={(e) => setFormState({ ...formState, entity_type: e.target.value })}
                  >
                    <option value="general">General</option>
                    <option value="superstar">Superstar</option>
                    <option value="rivalry">Rivalry</option>
                    <option value="event">Event</option>
                    <option value="championship">Championship</option>
                    <option value="story">Article</option>
                  </select>
                </div>
                {!editingId && formState.entity_type === 'superstar' && (
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Superstar Division Folder</label>
                    <select
                      className={inputClass}
                      value={formState.gender || 'Male'}
                      onChange={(e) => setFormState({ ...formState, gender: e.target.value })}
                    >
                      <option value="Male">Male Division (/uploads/male/)</option>
                      <option value="Female">Female Division (/uploads/female/)</option>
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className={labelClass}>Image / Media Description (Alt Text)</label>
                <input
                  className={inputClass}
                  value={formState.alt_text || ''}
                  onChange={(e) => setFormState({ ...formState, alt_text: e.target.value })}
                />
              </div>

              <div>
                <label className={labelClass}>Copyright &amp; Licensing Information</label>
                <textarea
                  rows={2}
                  className={inputClass}
                  value={formState.license_notes || ''}
                  onChange={(e) => setFormState({ ...formState, license_notes: e.target.value })}
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="is_licensed"
                  type="checkbox"
                  checked={Boolean(formState.is_licensed)}
                  onChange={(e) => setFormState({ ...formState, is_licensed: e.target.checked })}
                />
                <label htmlFor="is_licensed" className="text-xs font-semibold text-emerald-300">
                  Verified Licensed / Original Copyright-Free Media
                </label>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-zinc-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-bold uppercase tracking-wider text-zinc-300"
            >
              Cancel
            </button>
            {modalMode === 'article' && (
              <button
                type="button"
                disabled={saving}
                onClick={(e) => {
                  setFormState({ ...formState, status: 'draft' });
                  onSave(e, 'draft');
                }}
                className="rounded-xl border border-amber-500/70 bg-amber-950/30 px-4 py-2 text-xs font-bold uppercase tracking-wider text-amber-300 hover:bg-amber-500 hover:text-black disabled:opacity-50"
              >
                Save Draft
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-red-600 px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500 disabled:opacity-50"
            >
              {saving
                ? 'Saving...'
                : modalMode === 'article'
                  ? 'Publish / Save'
                  : 'Save to PostgreSQL'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
