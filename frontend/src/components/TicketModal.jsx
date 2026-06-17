import React, { useEffect, useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { useTickets } from '../contexts/TicketsProvider';
import { Dialog, DialogHeader, DialogBody, DialogFooter } from './ui/dialog';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Select } from './ui/select';
import { Button } from './ui/button';
import FieldLabel from './FieldLabel';
import RequestorPicker from './RequestorPicker';
import { TYPES, STATUSES, PRIORITIES } from '../lib/constants';

const emptyForm = (status) => ({
  title: '',
  description: '',
  type: 'other',
  status: status || 'new',
  priority: 'medium',
  due_date: '',
  requestorId: '',
  newName: '',
  newEmail: '',
  assigneeId: '',
});

export default function TicketModal() {
  const {
    modalOpen, editing, defaultStatus, requestors, members,
    saveTicket, removeTicket, assignMe, addAttachments, removeAttachment, closeModal,
  } = useTickets();
  const [form, setForm] = useState(emptyForm('new'));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!modalOpen) return;
    setError('');
    setSaving(false);
    setAttachments(editing?.attachments || []);
    if (editing) {
      setForm({
        title: editing.title || '',
        description: editing.description || '',
        type: editing.type,
        status: editing.status,
        priority: editing.priority,
        due_date: editing.due_date || '',
        requestorId: editing.requestor ? String(editing.requestor.id) : '',
        newName: '',
        newEmail: '',
        assigneeId: editing.assignee ? String(editing.assignee.id) : '',
      });
    } else {
      setForm(emptyForm(defaultStatus));
    }
  }, [modalOpen, editing, defaultStatus]);

  if (!modalOpen) return null;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const buildPayload = () => {
    const payload = {
      title: form.title.trim(),
      description: form.description,
      type: form.type,
      status: form.status,
      priority: form.priority,
      due_date: form.due_date || null,
      assignee_id: form.assigneeId ? Number(form.assigneeId) : null,
    };
    if (form.requestorId === '__new__') {
      payload.requestor_name = form.newName.trim();
      payload.requestor_email = form.newEmail.trim();
      payload.requestor_id = null;
    } else if (form.requestorId === '') {
      payload.requestor_id = null;
    } else {
      payload.requestor_id = Number(form.requestorId);
    }
    return payload;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Please enter a title.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await saveTicket(buildPayload(), editing?.id);
      closeModal();
    } catch (err) {
      console.error(err);
      setError('Could not save the ticket. Please try again.');
      setSaving(false);
    }
  };

  const handleTake = async () => {
    if (!editing) return;
    try {
      const saved = await assignMe(editing.id);
      setForm((f) => ({ ...f, assigneeId: saved.assignee ? String(saved.assignee.id) : '' }));
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length || !editing) return;
    setUploading(true);
    setError('');
    try {
      const saved = await addAttachments(editing.id, files);
      setAttachments(saved.attachments || []);
    } catch (err) {
      console.error(err);
      setError('Could not upload the screenshot.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAttachment = async (attId) => {
    try {
      await removeAttachment(editing.id, attId);
      setAttachments((prev) => prev.filter((a) => a.id !== attId));
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (!editing) return;
    if (!window.confirm('Delete this ticket? This cannot be undone.')) return;
    setSaving(true);
    try {
      await removeTicket(editing.id);
      closeModal();
    } catch (err) {
      console.error(err);
      setError('Could not delete the ticket.');
      setSaving(false);
    }
  };

  return (
    <Dialog open={modalOpen} onClose={closeModal} className="max-w-xl">
      <form onSubmit={handleSubmit}>
        <DialogHeader title={editing ? 'edit-ticket' : 'new-ticket'} onClose={closeModal} />
        <DialogBody className="max-h-[70vh] space-y-4 overflow-y-auto">
          {error ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <FieldLabel htmlFor="t-title">title</FieldLabel>
            <Input id="t-title" value={form.title} onChange={set('title')} placeholder="What needs to be done?" autoFocus />
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="t-desc">description</FieldLabel>
            <Textarea id="t-desc" value={form.description} onChange={set('description')} placeholder="Details, context, links…" />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <FieldLabel htmlFor="t-type">type</FieldLabel>
              <Select id="t-type" value={form.type} onChange={set('type')}>
                {TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5">
              <FieldLabel htmlFor="t-status">status</FieldLabel>
              <Select id="t-status" value={form.status} onChange={set('status')}>
                {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5">
              <FieldLabel htmlFor="t-priority">priority</FieldLabel>
              <Select id="t-priority" value={form.priority} onChange={set('priority')}>
                {PRIORITIES.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <FieldLabel>requestor</FieldLabel>
            <RequestorPicker
              requestors={requestors}
              value={{ requestorId: form.requestorId, newName: form.newName, newEmail: form.newEmail }}
              onChange={(v) => setForm((f) => ({ ...f, ...v }))}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <FieldLabel htmlFor="t-assignee">assignee</FieldLabel>
              <div className="flex gap-2">
                <Select id="t-assignee" value={form.assigneeId} onChange={set('assigneeId')}>
                  <option value="">Unassigned</option>
                  {members.map((m) => <option key={m.id} value={String(m.id)}>{m.name}</option>)}
                </Select>
                {editing ? (
                  <Button type="button" variant="outline" className="shrink-0" onClick={handleTake} title="Assign to me">
                    take it
                  </Button>
                ) : null}
              </div>
            </div>
            <div className="space-y-1.5">
              <FieldLabel htmlFor="t-due">due_date</FieldLabel>
              <Input id="t-due" type="date" value={form.due_date} onChange={set('due_date')} />
            </div>
          </div>

          {editing ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <FieldLabel>screenshots</FieldLabel>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="text-xs text-primary hover:underline disabled:opacity-50"
                  disabled={uploading}
                >
                  {uploading ? 'uploading…' : '+ add'}
                </button>
                <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleUpload} />
              </div>
              {attachments.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {attachments.map((a) => (
                    <div key={a.id} className="group relative h-16 w-16 overflow-hidden rounded-md border border-border">
                      <a href={a.url} target="_blank" rel="noreferrer">
                        <img src={a.url} alt={a.original_name} className="h-full w-full object-cover" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(a.id)}
                        className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition group-hover:opacity-100"
                        aria-label="Remove screenshot"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No screenshots yet.</p>
              )}
            </div>
          ) : null}
        </DialogBody>

        <DialogFooter className="justify-between">
          <div>
            {editing ? (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={handleDelete}
                disabled={saving}
              >
                <Trash2 className="mr-1.5 h-4 w-4" /> Delete
              </Button>
            ) : null}
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={closeModal} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create ticket'}
            </Button>
          </div>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
