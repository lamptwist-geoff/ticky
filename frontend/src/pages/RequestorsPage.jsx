import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Mail, Building2 } from 'lucide-react';
import { useTickets } from '../contexts/TicketsProvider';
import { Dialog, DialogHeader, DialogBody, DialogFooter } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Button } from '../components/ui/button';
import FieldLabel from '../components/FieldLabel';
import Spinner from '../components/Spinner';

const EMPTY = { name: '', email: '', company: '', notes: '' };

export default function RequestorsPage() {
  const { requestors, saveRequestor, removeRequestor, loading } = useTickets();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const openNew = () => { setEditing(null); setForm(EMPTY); setError(''); setOpen(true); };
  const openEdit = (r) => {
    setEditing(r);
    setForm({ name: r.name, email: r.email || '', company: r.company || '', notes: r.notes || '' });
    setError('');
    setOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Name is required.'); return; }
    setSaving(true);
    setError('');
    try {
      await saveRequestor({ ...form, name: form.name.trim() }, editing?.id);
      setOpen(false);
    } catch (err) {
      console.error(err);
      setError('Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (r) => {
    if (!window.confirm(`Delete ${r.name}? Their tickets will stay but become unassigned.`)) return;
    try {
      await removeRequestor(r.id);
    } catch (err) {
      console.error(err);
      window.alert('Could not delete the requestor.');
    }
  };

  return (
    <div className="p-6">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{requestors.length} requestor{requestors.length === 1 ? '' : 's'}</p>
        <Button onClick={openNew} className="gap-1.5"><Plus className="h-4 w-4" /> Add requestor</Button>
      </div>

      {loading && requestors.length === 0 ? (
        <Spinner />
      ) : requestors.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No requestors yet. Add one, or it&apos;ll be created automatically when you assign it on a ticket.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {requestors.map((r) => (
            <div key={r.id} className="group rounded-xl border border-border bg-card p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.name}</p>
                  {r.company ? (
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                      <Building2 className="h-3 w-3" /> {r.company}
                    </p>
                  ) : null}
                  {r.email ? (
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                      <Mail className="h-3 w-3" /> {r.email}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 gap-1 opacity-0 transition group-hover:opacity-100">
                  <button type="button" onClick={() => openEdit(r)} className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Edit">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => handleDelete(r)} className="rounded p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label="Delete">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                {r.ticket_count ?? 0} ticket{(r.ticket_count ?? 0) === 1 ? '' : 's'}
              </p>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} className="max-w-md">
        <form onSubmit={submit}>
          <DialogHeader title={editing ? 'edit-requestor' : 'add-requestor'} onClose={() => setOpen(false)} />
          <DialogBody className="space-y-4">
            {error ? (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>
            ) : null}
            <div className="space-y-1.5">
              <FieldLabel htmlFor="r-name">name</FieldLabel>
              <Input id="r-name" value={form.name} onChange={set('name')} placeholder="e.g. Sofie Janssens" autoFocus />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="r-email">email</FieldLabel>
                <Input id="r-email" type="email" value={form.email} onChange={set('email')} placeholder="name@company.com" />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="r-company">company</FieldLabel>
                <Input id="r-company" value={form.company} onChange={set('company')} placeholder="Optional" />
              </div>
            </div>
            <div className="space-y-1.5">
              <FieldLabel htmlFor="r-notes">notes</FieldLabel>
              <Textarea id="r-notes" value={form.notes} onChange={set('notes')} placeholder="Optional" />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save' : 'Add'}</Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}
