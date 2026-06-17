import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2, HelpCircle, AlertTriangle, Lightbulb, MessageSquare,
  ImagePlus, X, Send,
} from 'lucide-react';
import { submitPublicTicket } from '../lib/api';

const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

// Friendly categories for non-technical submitters; values map to Ticket.Type.
const CATEGORIES = [
  { value: 'question', label: 'A question', icon: HelpCircle },
  { value: 'bugfix', label: "Something's broken", icon: AlertTriangle },
  { value: 'feature', label: 'An idea or request', icon: Lightbulb },
  { value: 'other', label: 'Something else', icon: MessageSquare },
];

const MAX_IMAGES = 6;
const MAX_SIZE = 5 * 1024 * 1024;
const EMPTY = { requestor_name: '', requestor_email: '', type: 'question', title: '', description: '' };

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-200';

function Thumb({ file, onRemove }) {
  // Create + revoke the object URL in the SAME effect so React StrictMode's
  // double-invoke doesn't leave the <img> pointing at an already-revoked URL.
  const [url, setUrl] = useState(null);
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return (
    <div className="group relative h-20 w-20 overflow-hidden rounded-lg border border-slate-200">
      {url ? <img src={url} alt={file.name} className="h-full w-full object-cover" /> : null}
      <button
        type="button"
        onClick={onRemove}
        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition group-hover:opacity-100"
        aria-label={`Remove ${file.name}`}
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}

export default function SubmitPage() {
  const [form, setForm] = useState(EMPTY);
  const [images, setImages] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const addFiles = (fileList) => {
    let skipped = false;
    const valid = [];
    for (const f of Array.from(fileList)) {
      if (!f.type.startsWith('image/') || f.size > MAX_SIZE) { skipped = true; continue; }
      valid.push(f);
    }
    setImages((prev) => [...prev, ...valid].slice(0, MAX_IMAGES));
    setError(skipped ? 'Some files were skipped — images only, max 5 MB each.' : '');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.requestor_name.trim() || !form.title.trim()) {
      setError('Please add your name and a short summary.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await submitPublicTicket({
        title: form.title.trim(),
        description: form.description,
        type: form.type,
        requestor_name: form.requestor_name.trim(),
        requestor_email: form.requestor_email.trim(),
        images,
      });
      setDone(true);
    } catch (err) {
      console.error(err);
      const tooMany = err?.response?.status === 429;
      setError(tooMany ? 'Too many submissions right now — please try again later.' : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => { setForm(EMPTY); setImages([]); setDone(false); setError(''); };

  return (
    <div
      className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-white px-4 py-12 text-slate-900"
      style={{ fontFamily: SANS }}
    >
      <div className="mx-auto w-full max-w-xl">
        {done ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
            <h1 className="mt-4 text-2xl font-bold">Thank you! 🎉</h1>
            <p className="mx-auto mt-2 max-w-sm text-slate-600">
              We&apos;ve received your request and added it to our queue. We&apos;ll take it from here.
            </p>
            <button
              type="button"
              onClick={reset}
              className="mt-6 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Submit another request
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <header className="mb-6 text-center">
              <h1 className="text-2xl font-bold tracking-tight">How can we help?</h1>
              <p className="mt-1.5 text-slate-600">
                No account needed — tell us what you need and we&apos;ll take care of it.
              </p>
            </header>

            {error ? (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <form onSubmit={submit} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="s-name" className="mb-1.5 block text-sm font-medium text-slate-700">Your name</label>
                  <input id="s-name" className={inputClass} value={form.requestor_name} onChange={set('requestor_name')} placeholder="Jane Doe" />
                </div>
                <div>
                  <label htmlFor="s-email" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Email <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input id="s-email" type="email" className={inputClass} value={form.requestor_email} onChange={set('requestor_email')} placeholder="jane@company.com" />
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-sm font-medium text-slate-700">What kind of request is this?</span>
                <div className="grid grid-cols-2 gap-2">
                  {CATEGORIES.map(({ value, label, icon: Icon }) => {
                    const selected = form.type === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, type: value }))}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition ${
                          selected
                            ? 'border-orange-400 bg-orange-50 text-orange-700 ring-1 ring-orange-300'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <Icon className={`h-4 w-4 shrink-0 ${selected ? 'text-orange-500' : 'text-slate-400'}`} />
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="s-title" className="mb-1.5 block text-sm font-medium text-slate-700">What&apos;s this about?</label>
                <input id="s-title" className={inputClass} value={form.title} onChange={set('title')} placeholder="A short summary of your request" />
              </div>

              <div>
                <label htmlFor="s-desc" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Tell us more <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="s-desc"
                  className={`${inputClass} min-h-[120px] resize-y`}
                  value={form.description}
                  onChange={set('description')}
                  placeholder="Any details that help us understand what you need…"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-sm font-medium text-slate-700">
                  Screenshots <span className="font-normal text-slate-400">(optional)</span>
                </span>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileRef.current?.click()}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click(); }}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-7 text-center text-sm transition ${
                    dragOver ? 'border-orange-400 bg-orange-50' : 'border-slate-300 hover:border-slate-400'
                  }`}
                >
                  <ImagePlus className="h-6 w-6 text-slate-400" />
                  <span className="text-slate-600">
                    <span className="font-medium text-orange-600">Click to add</span> or drag images here
                  </span>
                  <span className="text-xs text-slate-400">PNG, JPG, GIF · up to {MAX_IMAGES} · max 5 MB each</span>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
                  />
                </div>
                {images.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {images.map((file, i) => (
                      <Thumb key={`${file.name}-${i}`} file={file} onRemove={() => setImages((prev) => prev.filter((_, idx) => idx !== i))} />
                    ))}
                  </div>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Sending…' : 'Send request'}
              </button>
            </form>
          </div>
        )}

        <p className="mt-4 text-center text-xs text-slate-400">Powered by ticky</p>
      </div>
    </div>
  );
}
