import React, { useMemo } from 'react';
import { useTickets } from '../contexts/TicketsProvider';
import { PLANNING_GROUPS, planningGroup, formatDueDate, daysFromToday } from '../lib/dates';
import { TYPE_MAP, PRIORITY_MAP } from '../lib/constants';
import { Badge } from '../components/ui/badge';
import Spinner from '../components/Spinner';
import { cn } from '../lib/utils';

function Row({ ticket, onClick }) {
  const type = TYPE_MAP[ticket.type];
  const priority = PRIORITY_MAP[ticket.priority];
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 text-left transition hover:border-primary/40 hover:shadow-sm"
    >
      <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', priority?.dot)} title={`Priority: ${priority?.label}`} />
      <span className="min-w-0 flex-1 truncate text-sm font-medium">{ticket.title}</span>
      <Badge className={cn('hidden shrink-0 sm:inline-flex', type?.badge)}>{type?.label}</Badge>
      <span className="hidden w-32 shrink-0 truncate text-xs text-muted-foreground md:block">
        {ticket.requestor?.name || 'Unassigned'}
      </span>
      <span className="w-24 shrink-0 text-right text-xs text-muted-foreground">
        {ticket.due_date ? formatDueDate(ticket.due_date) : '—'}
      </span>
    </button>
  );
}

export default function PlanningPage() {
  const { tickets, openEditTicket, loading } = useTickets();

  const groups = useMemo(() => {
    const open = tickets.filter((t) => t.status !== 'done');
    const map = Object.fromEntries(PLANNING_GROUPS.map((g) => [g.key, []]));
    for (const t of open) map[planningGroup(t.due_date)].push(t);
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => {
        const da = daysFromToday(a.due_date);
        const db = daysFromToday(b.due_date);
        if (da !== db) {
          if (da === null) return 1;
          if (db === null) return -1;
          return da - db;
        }
        return (PRIORITY_MAP[a.priority]?.weight ?? 9) - (PRIORITY_MAP[b.priority]?.weight ?? 9);
      });
    }
    return map;
  }, [tickets]);

  const totalOpen = tickets.filter((t) => t.status !== 'done').length;

  return (
    <div className="mx-auto max-w-3xl p-6">
      <p className="mb-4 text-sm text-muted-foreground">
        Your open work, organised by when it&apos;s due. {totalOpen} open ticket{totalOpen === 1 ? '' : 's'}.
      </p>

      {loading && tickets.length === 0 ? (
        <Spinner />
      ) : totalOpen === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          Nothing open right now. 🎉
        </div>
      ) : (
        <div className="space-y-6">
          {PLANNING_GROUPS.map((group) => {
            const list = groups[group.key];
            if (!list.length) return null;
            const isOverdue = group.key === 'overdue';
            return (
              <section key={group.key}>
                <div className="mb-2 flex items-center gap-2">
                  <h2 className={cn('text-sm font-semibold', isOverdue && 'text-red-600 dark:text-red-400')}>
                    {group.label}
                  </h2>
                  <span className="rounded-full bg-muted px-1.5 text-xs text-muted-foreground">{list.length}</span>
                </div>
                <div className="space-y-2">
                  {list.map((ticket) => (
                    <Row key={ticket.id} ticket={ticket} onClick={() => openEditTicket(ticket)} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
