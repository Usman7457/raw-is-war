import { useState } from 'react';
import { Upload, Loader2 } from 'lucide-react';
import api, { extractErrorMessage } from '../../api/client';

export default function ImageUploaderField({
  label,
  value,
  onChange,
  entityType = 'general',
  gender = '',
  onMediaCreated,
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('title', `${label} (${file.name})`);
      formData.append('alt_text', label);
      formData.append('entity_type', entityType);
      if (entityType === 'superstar' && gender) {
        formData.append('gender', gender);
      }
      formData.append('is_licensed', 'true');
      formData.append('license_notes', 'Uploaded via RAW IS WAR Admin Control Room');
      formData.append('file', file);

      const res = await api.post('/media', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const uploadedUrl = res.data.data.public_url;
      onChange(uploadedUrl);
      if (onMediaCreated) onMediaCreated(res.data.data);
    } catch (err) {
      setUploadError(extractErrorMessage(err, 'Image upload failed.'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div>
      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-400">
        {label}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/uploads/... or /images/..."
          className="flex-1 rounded-xl border border-zinc-700 bg-arena-black px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-red-600 focus:outline-none"
        />
        <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-500/60 bg-amber-950/30 px-3 py-2 text-xs font-bold uppercase tracking-wider text-amber-300 transition hover:bg-amber-500 hover:text-black">
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          <span>{uploading ? 'Uploading...' : 'Upload'}</span>
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.svg"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>
      {uploadError && <p className="mt-1 text-xs text-red-400">{uploadError}</p>}
      {value && (
        <div className="mt-2 flex items-center gap-3">
          <img
            src={value}
            alt={label}
            className="h-12 w-16 rounded-lg border border-zinc-700 object-cover bg-arena-obsidian"
          />
          <span className="truncate text-[11px] text-zinc-500">{value}</span>
        </div>
      )}
    </div>
  );
}
