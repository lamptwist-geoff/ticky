import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as api from '../lib/api';

const TicketsContext = createContext();

export const useTickets = () => useContext(TicketsContext);

const byName = (a, b) => a.name.localeCompare(b.name);

export function TicketsProvider({ children }) {
  const [tickets, setTickets] = useState([]);
  const [requestors, setRequestors] = useState([]);
  const [members, setMembers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Global create/edit modal state, so any view (and the header button) can open it.
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [defaultStatus, setDefaultStatus] = useState('new');

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [t, r, s, m] = await Promise.all([
        api.fetchTickets(),
        api.fetchRequestors(),
        api.fetchStats(),
        api.fetchMembers(),
      ]);
      setTickets(t);
      setRequestors(r.sort(byName));
      setStats(s);
      setMembers(m);
    } catch (e) {
      console.error('Failed to load data', e);
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  // Silently refetch (no loading flash) so tickets submitted elsewhere — e.g. via
  // the public form — show up when the user comes back to the tab.
  const silentRefresh = useCallback(async () => {
    try {
      const [t, r, s, m] = await Promise.all([
        api.fetchTickets(),
        api.fetchRequestors(),
        api.fetchStats(),
        api.fetchMembers(),
      ]);
      setTickets(t);
      setRequestors(r.sort(byName));
      setStats(s);
      setMembers(m);
    } catch (e) {
      console.error('Background refresh failed', e);
    }
  }, []);

  useEffect(() => {
    window.addEventListener('focus', silentRefresh);
    return () => window.removeEventListener('focus', silentRefresh);
  }, [silentRefresh]);

  const refreshStats = useCallback(async () => {
    try {
      setStats(await api.fetchStats());
    } catch (e) {
      console.error('Failed to refresh stats', e);
    }
  }, []);

  const saveTicket = useCallback(async (payload, id) => {
    const saved = id ? await api.updateTicket(id, payload) : await api.createTicket(payload);
    setTickets((prev) => (
      prev.some((t) => t.id === saved.id)
        ? prev.map((t) => (t.id === saved.id ? saved : t))
        : [...prev, saved]
    ));
    // A requestor may have been created inline via the ticket form.
    if (saved.requestor) {
      setRequestors((prev) => (
        prev.some((r) => r.id === saved.requestor.id)
          ? prev
          : [...prev, saved.requestor].sort(byName)
      ));
    }
    refreshStats();
    return saved;
  }, [refreshStats]);

  // Used by drag-and-drop on the board (status / position changes).
  const moveTicket = useCallback(async (id, changes) => {
    // Revert only the affected ticket on failure, so a concurrent move/edit on a
    // different card isn't clobbered by restoring a stale whole-array snapshot.
    let prevTicket;
    setTickets((prev) => {
      prevTicket = prev.find((t) => t.id === id);
      return prev.map((t) => (t.id === id ? { ...t, ...changes } : t));
    });
    try {
      const saved = await api.updateTicket(id, changes);
      setTickets((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
      refreshStats();
    } catch (e) {
      console.error('Move failed, reverting', e);
      if (prevTicket) setTickets((prev) => prev.map((t) => (t.id === id ? prevTicket : t)));
    }
  }, [refreshStats]);

  // "Take it" — assign to the current user (backend uses request.user).
  const assignMe = useCallback(async (id) => {
    const saved = await api.assignTicketToMe(id);
    setTickets((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
    return saved;
  }, []);

  const addAttachments = useCallback(async (id, files) => {
    const saved = await api.uploadAttachments(id, files);
    setTickets((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
    return saved;
  }, []);

  const removeAttachment = useCallback(async (ticketId, attId) => {
    await api.deleteAttachment(ticketId, attId);
    setTickets((prev) => prev.map((t) => (
      t.id === ticketId ? { ...t, attachments: (t.attachments || []).filter((a) => a.id !== attId) } : t
    )));
  }, []);

  const removeTicket = useCallback(async (id) => {
    // Capture the removed ticket + its slot so a failed delete re-inserts just
    // that one, without rolling back other changes made in the meantime.
    let removed;
    let index = -1;
    setTickets((prev) => {
      index = prev.findIndex((t) => t.id === id);
      removed = prev[index];
      return prev.filter((t) => t.id !== id);
    });
    try {
      await api.deleteTicket(id);
      refreshStats();
    } catch (e) {
      console.error('Delete failed, reverting', e);
      if (removed) {
        setTickets((prev) => {
          if (prev.some((t) => t.id === id)) return prev;
          const next = [...prev];
          next.splice(Math.max(index, 0), 0, removed);
          return next;
        });
      }
    }
  }, [refreshStats]);

  const saveRequestor = useCallback(async (payload, id) => {
    const saved = id ? await api.updateRequestor(id, payload) : await api.createRequestor(payload);
    setRequestors((prev) => (
      prev.some((r) => r.id === saved.id)
        ? prev.map((r) => (r.id === saved.id ? saved : r))
        : [...prev, saved]
    ).sort(byName));
    // Tickets embed the requestor; refresh so names stay in sync.
    if (id) {
      setTickets((prev) => prev.map((t) => (
        t.requestor && t.requestor.id === saved.id ? { ...t, requestor: saved } : t
      )));
    }
    return saved;
  }, []);

  const removeRequestor = useCallback(async (id) => {
    await api.deleteRequestor(id);
    setRequestors((prev) => prev.filter((r) => r.id !== id));
    // The backend sets the tickets' requestor to null on delete.
    setTickets((prev) => prev.map((t) => (
      t.requestor && t.requestor.id === id ? { ...t, requestor: null } : t
    )));
  }, []);

  const openNewTicket = useCallback((status = 'new') => {
    setEditing(null);
    setDefaultStatus(status);
    setModalOpen(true);
  }, []);

  const openEditTicket = useCallback((ticket) => {
    setEditing(ticket);
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditing(null);
  }, []);

  const value = {
    tickets,
    requestors,
    members,
    stats,
    loading,
    error,
    reload,
    saveTicket,
    moveTicket,
    assignMe,
    addAttachments,
    removeAttachment,
    removeTicket,
    saveRequestor,
    removeRequestor,
    modalOpen,
    editing,
    defaultStatus,
    openNewTicket,
    openEditTicket,
    closeModal,
  };

  return <TicketsContext.Provider value={value}>{children}</TicketsContext.Provider>;
}

export default TicketsProvider;
