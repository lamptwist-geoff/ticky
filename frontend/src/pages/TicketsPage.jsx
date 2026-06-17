import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useTickets } from '../contexts/TicketsProvider';
import { TYPES, STATUSES, PRIORITIES, TYPE_MAP, STATUS_MAP, PRIORITY_MAP } from '../lib/constants';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Select } from '../components/ui/select';
import { Button } from '../components/ui/button';
import { formatDueDate, dueState } from '../lib/dates';
import { cn } from '../lib/utils';

const DUE_TEXT = {
  overdue: 'text-red-600 dark:text-red-400 font-medium',
  today: 'text-amber-600 dark:text-amber-400 font-medium',
  soon: 'text-foreground',
  future: 'text-muted-foreground',
  none: 'text-muted-foreground',
};

const EMPTY_FILTERS = { search: '', type: '', status: '', priority: '', requestor: '', assignee: '' };

export default function TicketsPage() {
  const { tickets, requestors, members, openEditTicket, loading } = useTickets();
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const set = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));
  const hasFilters = Object.values(filters).some(Boolean);

  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return tickets
      .filter((t) => {
        if (filters.type && t.type !== filters.type) return false;
        if (filters.status && t.status !== filters.status) return false;
        if (filters.priority && t.priority !== filters.priority) return false;
        if (filters.requestor && String(t.requestor?.id) !== filters.requestor) return false;
        if (filters.assignee === 'unassigned' && t.assignee) return false;
        if (filters.assignee && filters.assignee !== 'unassigned' && String(t.assignee?.id) !== filters.assignee) return false;
        if (q) {
          const hay = `${t.title} ${t.description} ${t.requestor?.name || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [tickets, filters]);

  return (
    <div className="p-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={filters.search} onChange={set('search')} placeholder="Search title, description, requestor…" className="pl-8" />
        </div>
        <Select value={filters.type} onChange={set('type')} className="w-auto">
          <option value="">All types</option>
          {TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
        </Select>
        <Select value={filters.status} onChange={set('status')} className="w-auto">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </Select>
        <Select value={filters.priority} onChange={set('priority')} className="w-auto">
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
        </Select>
        <Select value={filters.requestor} onChange={set('requestor')} className="w-auto">
          <option value="">All requestors</option>
          {requestors.map((r) => <option key={r.id} value={String(r.id)}>{r.name}</option>)}
        </Select>
        <Select value={filters.assignee} onChange={set('assignee')} className="w-auto">
          <option value="">All assignees</option>
          <option value="unassigned">Unassigned</option>
          {members.map((m) => <option key={m.id} value={String(m.id)}>{m.name}</option>)}
        </Select>
        {hasFilters ? (
          <Button variant="ghost" onClick={() => setFilters(EMPTY_FILTERS)}>Clear</Button>
        ) : null}
      </div>

      <p className="mb-2 text-xs text-muted-foreground">{rows.length} ticket{rows.length === 1 ? '' : 's'}</p>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
              <th className="px-3 py-2 font-medium">title</th>
              <th className="px-3 py-2 font-medium">type</th>
              <th className="px-3 py-2 font-medium">status</th>
              <th className="px-3 py-2 font-medium">priority</th>
              <th className="px-3 py-2 font-medium">requestor</th>
              <th className="px-3 py-2 font-medium">assignee</th>
              <th className="px-3 py-2 font-medium">due</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => {
              const type = TYPE_MAP[t.type];
              const status = STATUS_MAP[t.status];
              const priority = PRIORITY_MAP[t.priority];
              const ds = t.status === 'done' ? 'future' : dueState(t.due_date);
              return (
                <tr
                  key={t.id}
                  onClick={() => openEditTicket(t)}
                  className="cursor-pointer border-b border-border last:border-0 hover:bg-accent/50"
                >
                  <td className="max-w-[28rem] px-3 py-2.5">
                    <span className={cn('block truncate font-medium', t.status === 'done' && 'text-muted-foreground line-through')}>
                      {t.title}
                    </span>
                  </td>
                  <td className="px-3 py-2.5"><Badge className={type?.badge}>{type?.key}</Badge></td>
                  <td className="px-3 py-2.5">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs">
                      <span className={cn('h-2 w-2 rounded-full', status?.dot)} />
                      {status?.key}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs">
                      <span className={cn('h-2 w-2 rounded-full', priority?.dot)} />
                      {priority?.key}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-muted-foreground">{t.requestor?.name || '—'}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{t.assignee ? `@${t.assignee.username}` : '—'}</td>
                  <td className={cn('whitespace-nowrap px-3 py-2.5 text-xs', DUE_TEXT[ds])}>
                    {t.due_date ? formatDueDate(t.due_date) : '—'}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && !loading ? (
              <tr><td colSpan={7} className="px-3 py-10 text-center text-sm text-muted-foreground">No tickets match these filters.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
