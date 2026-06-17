import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Plus, Moon, Sun, LogOut, User, Share2, Check } from 'lucide-react';
import { useAuth } from '../contexts/AuthProvider';
import { useTickets } from '../contexts/TicketsProvider';
import StatusBar from './StatusBar';
import CommandPalette from './CommandPalette';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Button } from './ui/button';
import TicketModal from './TicketModal';

const NAV = [
  { to: '/board', label: 'board' },
  { to: '/planning', label: 'planning' },
  { to: '/tickets', label: 'tickets' },
  { to: '/requestors', label: 'requestors' },
];

// A tiny terminal-window mark: traffic lights + a `>_` prompt.
function Logo() {
  return (
    <div className="flex h-9 w-9 flex-col items-start justify-center gap-1 rounded-md border border-black/20 bg-zinc-900 px-1.5 shadow-sm">
      <div className="flex gap-[3px]">
        <span className="h-1 w-1 rounded-full bg-red-400" />
        <span className="h-1 w-1 rounded-full bg-amber-400" />
        <span className="h-1 w-1 rounded-full bg-emerald-400" />
      </div>
      <span className="text-[10px] font-bold leading-none text-primary">&gt;_</span>
    </div>
  );
}

function StatChip({ label, value, tone = 'default' }) {
  const tones = {
    default: 'text-foreground',
    danger: 'text-red-500',
    warn: 'text-amber-500',
  };
  return (
    <span className="hidden items-center gap-0.5 rounded border border-border bg-card px-2 py-1 text-xs sm:inline-flex">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-muted-foreground">:</span>
      <span className={`font-semibold ${tones[tone]}`}>{value}</span>
    </span>
  );
}

const AppShell = () => {
  const { user, logout } = useAuth();
  const { stats, openNewTicket, modalOpen } = useTickets();
  const location = useLocation();
  const navigate = useNavigate();
  const newCount = stats?.by_status?.new || 0;
  const command = location.pathname.replace('/', '') || 'board';
  const [copied, setCopied] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const handleShare = async () => {
    const url = `${window.location.origin}/submit`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Public request-form link — copy it:', url);
    }
  };

  // Default to the dark terminal theme unless the user explicitly chose light.
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') !== 'light');

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Keyboard shortcuts: ⌘K/Ctrl+K = palette, n = new ticket (when not typing).
  useEffect(() => {
    const onKey = (e) => {
      const cmd = e.metaKey || e.ctrlKey;
      if (cmd && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      if (cmd || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;
      if (paletteOpen || modalOpen) return;
      if (e.key === 'n') {
        e.preventDefault();
        openNewTicket();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openNewTicket, paletteOpen, modalOpen]);

  const commands = [
    { id: 'board', label: 'Go to board', run: () => navigate('/board') },
    { id: 'planning', label: 'Go to planning', run: () => navigate('/planning') },
    { id: 'tickets', label: 'Go to all tickets', run: () => navigate('/tickets') },
    { id: 'requestors', label: 'Go to requestors', run: () => navigate('/requestors') },
    { id: 'new ticket', label: 'New ticket', hint: 'n', run: () => openNewTicket() },
    { id: 'share form', label: 'Copy request-form link', run: handleShare },
    { id: 'theme', label: 'Toggle light / dark', run: () => setDarkMode((p) => !p) },
  ];

  const getInitials = (name) => (name ? name.slice(0, 2).toUpperCase() : 'U');

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Sidebar */}
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col justify-between border-r border-border bg-card/60">
        <div className="space-y-6 px-3 py-5">
          <div className="flex items-center gap-2.5 px-1">
            <Logo />
            <div className="flex items-baseline text-lg font-semibold tracking-tight">
              <span className="text-muted-foreground">~/</span>
              <span>ticky</span>
            </div>
          </div>

          <nav className="space-y-0.5">
            {NAV.map(({ to, label }) => {
              const count = to === '/board' ? newCount : 0;
              return (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors ${
                      isActive
                        ? 'bg-accent text-foreground'
                        : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className={isActive ? 'text-primary' : 'text-muted-foreground/50'}>
                        {isActive ? '›' : '$'}
                      </span>
                      <span className="flex-1">{label}</span>
                      {count > 0 ? (
                        <span
                          className="rounded bg-primary px-1.5 text-xs font-semibold text-primary-foreground"
                          title={`${count} new`}
                        >
                          {count}
                        </span>
                      ) : null}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="space-y-1 px-3 pb-5">
          <Button
            type="button"
            variant="ghost"
            className="w-full justify-start gap-2 text-muted-foreground"
            onClick={handleShare}
            title="Copy the public request-form link to share with others"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Share2 className="h-4 w-4" />}
            {copied ? 'link copied' : 'share form'}
          </Button>

          <Button
            type="button"
            variant="ghost"
            className="w-full justify-start gap-2 text-muted-foreground"
            onClick={() => setDarkMode((prev) => !prev)}
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {darkMode ? 'light' : 'dark'}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                title={user?.displayName}
              >
                <Avatar className="h-8 w-8 rounded-md">
                  <AvatarImage src={user?.clerkImageUrl || user?.profile?.avatar} alt={user?.displayName} />
                  <AvatarFallback className="rounded-md">{getInitials(user?.displayName)}</AvatarFallback>
                </Avatar>
                <span className="text-foreground">{user?.displayName || 'user'}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="flex items-center gap-2 text-muted-foreground">
                <User className="h-4 w-4" />
                <span>{user?.displayName || 'user'}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => logout()} className="gap-2">
                <LogOut className="h-4 w-4" />
                logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-border bg-background/80 px-6 py-3 backdrop-blur">
          <h1 className="flex items-center gap-2 text-sm font-normal">
            <span className="text-muted-foreground">ticky</span>
            <span className="text-primary">$</span>
            <span className="font-semibold text-foreground">{command}</span>
          </h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden items-center gap-1 rounded border border-border px-2 py-1 text-xs text-muted-foreground transition hover:bg-accent md:inline-flex"
              title="Command palette (⌘K)"
            >
              ⌘K
            </button>
            {stats ? (
              <>
                <StatChip label="open" value={stats.open} />
                <StatChip label="this_week" value={stats.due_this_week} tone="warn" />
                {stats.overdue > 0 ? <StatChip label="overdue" value={stats.overdue} tone="danger" /> : null}
              </>
            ) : null}
            <Button onClick={() => openNewTicket()} className="gap-1.5">
              <Plus className="h-4 w-4" />
              new ticket
              <kbd className="ml-0.5 rounded border border-primary-foreground/30 px-1 text-[10px] font-normal">n</kbd>
            </Button>
          </div>
        </header>

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>

        <StatusBar />
      </div>

      {/* Global create/edit modal + command palette */}
      <TicketModal />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} />
    </div>
  );
};

export default AppShell;
