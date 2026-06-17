import { Calendar, User2, Globe, Paperclip } from 'lucide-react';
import { Badge } from './ui/badge';
import { TYPE_MAP, PRIORITY_MAP } from '../lib/constants';
import { formatDueDate, dueState } from '../lib/dates';
import { cn } from '../lib/utils';

const DUE_CHIP = {
  overdue: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  today: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  soon: 'bg-muted text-muted-foreground',
  future: 'bg-muted text-muted-foreground',
};

const initials = (name) =>
  (name ? name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() : '?');

// A draggable board card. Drag wiring is passed in from the board so the card
// itself stays presentational.
export default function TicketCard({ ticket, onClick, onTake, onDragStart, onDragEnd, onDrop, onDragOver, dragging }) {
  const type = TYPE_MAP[ticket.type];
  const priority = PRIORITY_MAP[ticket.priority];
  const isDone = ticket.status === 'done';
  const state = isDone ? 'future' : dueState(ticket.due_date);

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDrop={onDrop}
      onDragOver={onDragOver}
      onClick={onClick}
      className={cn(
        'group cursor-pointer rounded-lg border border-border bg-card p-3 shadow-xs transition hover:border-primary/40 hover:shadow-sm',
        dragging && 'opacity-40',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-muted-foreground">#{ticket.id}</span>
          <Badge className={type?.badge}>{type?.key}</Badge>
        </div>
        <span
          className={cn('mt-1 h-2.5 w-2.5 shrink-0 rounded-full', priority?.dot)}
          title={`priority: ${priority?.label}`}
        />
      </div>

      <p className={cn('mt-2 text-sm font-medium leading-snug', isDone && 'text-muted-foreground line-through')}>
        {ticket.title}
      </p>

      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="flex min-w-0 items-center gap-1" title={ticket.requestor?.name || 'Unassigned'}>
          {ticket.source === 'public' ? <Globe className="h-3 w-3 shrink-0 text-sky-500" /> : <User2 className="h-3 w-3 shrink-0" />}
          <span className="truncate">{ticket.requestor?.name || 'Unassigned'}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {ticket.attachments?.length ? (
            <span className="flex items-center gap-0.5" title={`${ticket.attachments.length} screenshot(s)`}>
              <Paperclip className="h-3 w-3" />{ticket.attachments.length}
            </span>
          ) : null}
          {ticket.due_date ? (
            <span className={cn('flex items-center gap-1 rounded px-1.5 py-0.5', DUE_CHIP[state])}>
              <Calendar className="h-3 w-3" />
              {formatDueDate(ticket.due_date)}
            </span>
          ) : null}
        </span>
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2 text-xs">
        {ticket.assignee ? (
          <span className="flex items-center gap-1.5 text-muted-foreground" title={`assigned: ${ticket.assignee.name}`}>
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary/15 text-[9px] font-semibold text-primary">
              {initials(ticket.assignee.name)}
            </span>
            <span className="truncate">@{ticket.assignee.username}</span>
          </span>
        ) : (
          <span className="text-muted-foreground/50">unassigned</span>
        )}
        {!ticket.assignee && onTake ? (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onTake(); }}
            className="rounded px-1.5 py-0.5 text-muted-foreground transition hover:bg-primary/10 hover:text-primary"
            title="Assign to me"
          >
            + take it
          </button>
        ) : null}
      </div>
    </div>
  );
}
