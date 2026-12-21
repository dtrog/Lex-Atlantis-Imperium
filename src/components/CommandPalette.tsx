import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface CommandPaletteAction {
  id: string;
  label: string;
  group: string;
  hint?: string;
  glyph?: string;
  keywords?: string;
  onRun: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  actions: CommandPaletteAction[];
  onClose: () => void;
}

/**
 * Imperial command palette (Ctrl/Cmd+K) — one searchable doorway to every
 * theater and global action, so the chrome can stay quiet.
 */
export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, actions, onClose }) => {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelected(0);
    const raf = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(raf);
  }, [open]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return actions;
    return actions.filter((action) =>
      (action.label + ' ' + action.group + ' ' + (action.hint ?? '') + ' ' + (action.keywords ?? ''))
        .toLowerCase()
        .includes(needle)
    );
  }, [actions, query]);

  useEffect(() => {
    if (selected >= filtered.length) setSelected(Math.max(0, filtered.length - 1));
  }, [filtered.length, selected]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setSelected((i) => (filtered.length === 0 ? 0 : (i + 1) % filtered.length));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setSelected((i) => (filtered.length === 0 ? 0 : (i - 1 + filtered.length) % filtered.length));
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        const action = filtered[selected];
        if (action) {
          onClose();
          action.onRun();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, selected, onClose]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector('[data-selected="true"]') as HTMLElement | null;
    el?.scrollIntoView({ block: 'nearest' });
  }, [selected, open]);

  if (!open) return null;

  const groups: Array<{ name: string; items: Array<{ action: CommandPaletteAction; index: number }> }> = [];
  filtered.forEach((action, index) => {
    let group = groups.find((g) => g.name === action.group);
    if (!group) {
      group = { name: action.group, items: [] };
      groups.push(group);
    }
    group.items.push({ action, index });
  });

  return (
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center bg-[#050407]/80 px-4 pt-[10vh] backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        data-testid="command-palette"
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-[#6E5327] bg-[#0D0B10] shadow-[0_30px_80px_rgba(0,0,0,0.75),0_0_40px_rgba(212,164,74,0.10)]"
      >
        <div className="flex items-center gap-3 border-b border-[#2F2823] bg-gradient-to-r from-[#1A140C] via-[#121016] to-[#0D0B10] px-4 py-3">
          <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D4A44A]/60 bg-[#0B0A0C] font-display text-[#F5DBA0]">✦</span>
          <input
            ref={inputRef}
            data-testid="command-palette-input"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelected(0);
            }}
            placeholder="Where to, sovereign? Jump to a theater or action…"
            aria-label="Search commands"
            className="min-w-0 flex-1 bg-transparent font-display text-base text-[#F5DBA0] placeholder:text-[#6E6558] outline-none ring-0 focus:outline-none focus-visible:outline-none"
            style={{ outline: 'none', boxShadow: 'none' }}
          />
          <kbd className="hidden rounded border border-[#3B322B] bg-[#0B0A0C] px-1.5 py-0.5 font-mono-num text-[9px] text-[#8B8172] sm:inline">ESC</kbd>
        </div>

        <div ref={listRef} data-testid="command-palette-results" className="max-h-[52vh] overflow-y-auto px-2 py-2">
          {filtered.length === 0 && (
            <div className="px-3 py-8 text-center text-xs font-mono-num text-[#8B8172]">
              No such corridor in the palace. Try “arena”, “save” or “cycle”.
            </div>
          )}
          {groups.map((group) => (
            <div key={group.name} className="mb-1.5">
              <div className="px-2.5 pb-1 pt-1.5 font-mono-num text-[8px] uppercase tracking-[0.24em] text-[#6E6558]">{group.name}</div>
              {group.items.map(({ action, index }) => {
                const active = index === selected;
                return (
                  <button
                    key={action.id}
                    type="button"
                    data-testid={'command-palette-item-' + action.id}
                    data-selected={active ? 'true' : 'false'}
                    onMouseEnter={() => setSelected(index)}
                    onClick={() => {
                      onClose();
                      action.onRun();
                    }}
                    className={
                      'flex w-full items-center gap-3 rounded-md border px-2.5 py-2 text-left transition-colors ' +
                      (active
                        ? 'border-[#D4A44A]/70 bg-gradient-to-r from-[#2D2415] to-[#17130F] text-[#F5DBA0]'
                        : 'border-transparent text-[#C6BAA6] hover:border-[#332B24] hover:bg-[#131017]')
                    }
                  >
                    <span aria-hidden="true" className={'flex h-7 w-7 shrink-0 items-center justify-center rounded border text-[12px] ' + (active ? 'border-[#D4A44A]/60 bg-[#1A140C] text-[#E0B04E]' : 'border-[#2F2823] bg-[#0B0A0C] text-[#6E6558]')}>
                      {action.glyph ?? '·'}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-[13px] font-bold">{action.label}</span>
                      {action.hint && <span className="block truncate text-[10px] font-mono-num text-[#8B8172]">{action.hint}</span>}
                    </span>
                    <span aria-hidden="true" className={'font-mono-num text-[10px] ' + (active ? 'text-[#E0B04E]' : 'text-transparent')}>↵</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2F2823] bg-[#0B0A0C] px-4 py-2 font-mono-num text-[9px] text-[#6E6558]">
          <span><kbd className="text-[#C6BAA6]">↑</kbd> <kbd className="text-[#C6BAA6]">↓</kbd> navigate · <kbd className="text-[#C6BAA6]">↵</kbd> select · <kbd className="text-[#C6BAA6]">esc</kbd> close</span>
          <span className="uppercase tracking-[0.18em]">Imperial Command</span>
        </div>
      </div>
    </div>
  );
};
