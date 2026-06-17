import React, { useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '../components/ui/button';
import Spinner from '../components/Spinner';
import { useTickets } from '../contexts/TicketsProvider';
import { STATUSES } from '../lib/constants';
import TicketCard from '../components/TicketCard';
import { cn } from '../lib/utils';

const sortColumn = (a, b) =>
  (a.position - b.position) || (new Date(b.created_at) - new Date(a.created_at));

export default function BoardPage() {
  const { tickets, loading, moveTicket, assignMe, openEditTicket, openNewTicket } = useTickets();
  const draggedId = useRef(null);
  const [draggingId, setDraggingId] = useState(null);
  const [overCol, setOverCol] = useState(null);

  const byStatus = useMemo(() => {
    const map = Object.fromEntries(STATUSES.map((s) => [s.key, []]));
    for (const t of tickets) {
      if (!map[t.status]) map[t.status] = [];
      map[t.status].push(t);
    }
    for (const key of Object.keys(map)) map[key].sort(sortColumn);
    return map;
  }, [tickets]);

  const onDragStart = (id) => (e) => {
    draggedId.current = id;
    setDraggingId(id);
    e.dataTransfer.effectAllowed = 'move';
    // Firefox needs data set for drag to start.
    e.dataTransfer.setData('text/plain', String(id));
  };

  const onDragEnd = () => {
    draggedId.current = null;
    setDraggingId(null);
    setOverCol(null);
  };

  // Drop on empty column space -> append to the end of that column.
  const onDropToColumn = (status) => (e) => {
    e.preventDefault();
    setOverCol(null);
    const id = draggedId.current;
    if (id == null) return;
    const list = byStatus[status] || [];
    const last = list[list.length - 1];
    const position = last ? last.position + 1 : 0;
    moveTicket(id, { status, position });
  };

  // Drop onto a card -> place the dragged card just before it.
  const onDropOnCard = (target) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    setOverCol(null);
    const id = draggedId.current;
    if (id == null || id === target.id) return;
    const list = byStatus[target.status] || [];
    const idx = list.findIndex((t) => t.id === target.id);
    const prev = list[idx - 1];
    const position = prev ? (prev.position + target.position) / 2 : target.position - 1;
    moveTicket(id, { status: target.status, position });
  };

  return (
    <div className="h-full overflow-x-auto p-6">
      {loading && tickets.length === 0 ? (
        <Spinner />
      ) : (
        <>
          {tickets.length === 0 ? (
            <div className="mb-4 rounded-xl border border-dashed border-border bg-card p-6 text-center">
              <p className="text-sm font-medium">No tickets yet</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                Create your first one with “New ticket”, or use “Share request form” in
                the sidebar so others can submit their own.
              </p>
              <div className="mt-3 flex justify-center">
                <Button onClick={() => openNewTicket('new')} className="gap-1.5">
                  <Plus className="h-4 w-4" /> New ticket
                </Button>
              </div>
            </div>
          ) : null}
          <div className="mx-auto flex w-fit min-h-[60vh] gap-4">
          {STATUSES.map((col) => {
            const list = byStatus[col.key] || [];
            return (
              <section
                key={col.key}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOverCol(col.key);
                }}
                onDrop={onDropToColumn(col.key)}
                className={cn(
                  'flex w-72 shrink-0 flex-col rounded-xl border border-border bg-muted/40 transition-colors',
                  overCol === col.key && 'border-primary/50 bg-primary/5',
                )}
              >
                <div className="flex items-center justify-between px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className={cn('h-2.5 w-2.5 rounded-full', col.dot)} />
                    <span className={cn('text-sm font-semibold', col.header)}>{col.key}</span>
                    <span className="rounded bg-muted px-1.5 text-xs text-muted-foreground">{list.length}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewTicket(col.key)}
                    className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                    aria-label={`Add ticket to ${col.label}`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-1 flex-col gap-2 px-2 pb-3">
                  {list.map((ticket) => (
                    <TicketCard
                      key={ticket.id}
                      ticket={ticket}
                      dragging={draggingId === ticket.id}
                      onDragStart={onDragStart(ticket.id)}
                      onDragEnd={onDragEnd}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={onDropOnCard(ticket)}
                      onClick={() => openEditTicket(ticket)}
                      onTake={() => assignMe(ticket.id)}
                    />
                  ))}
                  {list.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => openNewTicket(col.key)}
                      className="rounded-md border border-dashed border-border py-6 text-xs text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
                    >
                      // drop here or click to add
                    </button>
                  ) : null}
                </div>
              </section>
            );
          })}
          </div>
        </>
      )}
    </div>
  );
}
