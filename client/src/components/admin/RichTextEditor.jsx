import { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  Quote,
  Link2,
  Code,
} from 'lucide-react';

export default function RichTextEditor({ value = '', onChange, placeholder = 'Write documentary article...' }) {
  const editorRef = useRef(null);
  const [sourceMode, setSourceMode] = useState(false);

  useEffect(() => {
    if (!sourceMode && editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value, sourceMode]);

  const exec = (cmd, arg = null) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const handleLink = () => {
    const url = window.prompt('Enter URL (https://...):');
    if (url && /^https?:\/\//i.test(url.trim())) {
      exec('createLink', url.trim());
    }
  };

  const btnClass =
    'rounded-lg border border-zinc-700 bg-arena-obsidian p-1.5 text-zinc-300 transition hover:border-amber-400 hover:text-amber-300';

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-700 bg-arena-black">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-arena-obsidian px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {!sourceMode && (
            <>
              <button type="button" onClick={() => exec('bold')} title="Bold" className={btnClass}>
                <Bold className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => exec('italic')} title="Italic" className={btnClass}>
                <Italic className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => exec('formatBlock', '<h2>')}
                title="Heading 2"
                className={btnClass}
              >
                <Heading2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => exec('formatBlock', '<h3>')}
                title="Heading 3"
                className={btnClass}
              >
                <Heading3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => exec('insertUnorderedList')}
                title="Bullet List"
                className={btnClass}
              >
                <List className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => exec('formatBlock', '<blockquote>')}
                title="Quote"
                className={btnClass}
              >
                <Quote className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={handleLink} title="Insert Link" className={btnClass}>
                <Link2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSourceMode((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-zinc-300 hover:border-red-500 hover:text-white"
        >
          <Code className="h-3.5 w-3.5" />
          {sourceMode ? 'Visual' : 'HTML'}
        </button>
      </div>

      {sourceMode ? (
        <textarea
          rows={7}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-arena-black p-3.5 font-mono text-xs text-zinc-200 focus:outline-none"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={(e) => onChange(e.currentTarget.innerHTML)}
          data-placeholder={placeholder}
          className="min-h-[165px] max-h-72 overflow-y-auto p-3.5 text-sm leading-relaxed text-zinc-100 focus:outline-none [&_blockquote]:border-l-4 [&_blockquote]:border-red-600 [&_blockquote]:pl-3 [&_blockquote]:italic [&_h2]:font-arena [&_h2]:text-2xl [&_h2]:text-white [&_h3]:font-arena [&_h3]:text-xl [&_h3]:text-amber-300 [&_ul]:list-disc [&_ul]:pl-5"
        />
      )}
    </div>
  );
}
