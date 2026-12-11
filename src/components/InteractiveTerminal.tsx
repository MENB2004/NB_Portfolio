import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowUpRight, Terminal, X } from 'lucide-react';
import { experience, profile, projects, skillGroups } from '../data/portfolio';

interface OutputLine {
  id: number;
  command?: string;
  lines: string[];
  action?: { label: string; href: string; external?: boolean };
}

interface InteractiveTerminalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (hash: string) => void;
}

const QUICK_COMMANDS = ['help', 'about', 'skills', 'projects', 'github', 'contact'] as const;

export default function InteractiveTerminal({ open, onClose, onNavigate }: InteractiveTerminalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(2);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [entries, setEntries] = useState<OutputLine[]>([
    {
      id: 1,
      lines: [
        `${profile.name} — ${profile.subtitle}`,
        profile.tagline,
        "Type 'help' or select a command below to explore.",
      ],
    },
  ]);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [entries]);

  function runCommand(raw: string) {
    const trimmed = raw.trim();
    const cmd = trimmed.toLowerCase();
    if (!cmd) return;

    setHistory(prev => [trimmed, ...prev.slice(0, 29)]);
    setHistoryIdx(-1);

    if (cmd === 'clear') {
      setEntries([]);
      return;
    }
    if (cmd === 'exit' || cmd === 'quit') {
      onClose();
      return;
    }

    let lines: string[] = [];
    let action: OutputLine['action'];

    switch (cmd) {
      case 'help':
        lines = [
          'Available commands:',
          '  help      — list available commands',
          '  about     — introduction, focus, and background',
          '  skills    — technical skill categories',
          '  projects  — selected software, security & AI builds',
          '  github    — GitHub profile (@' + profile.githubUsername + ') & featured repos',
          '  contact   — email, social links & résumé',
          '  resume    — view or download résumé PDF',
          '  clear     — clear terminal output',
          '  exit      — close terminal',
        ];
        break;
      case 'about':
        lines = [
          `${profile.name} — ${profile.subtitle}`,
          ...profile.about,
          `Experience entries: ${experience.map(e => e.title).join(' · ')}`,
        ];
        action = { label: 'Jump to About', href: '#about' };
        break;
      case 'skills':
        lines = skillGroups.map(
          group => `${group.name.toUpperCase()}: ${group.skills.map(s => s.name).join(', ')}`,
        );
        action = { label: 'Jump to Skills', href: '#skills' };
        break;
      case 'projects':
        lines = projects.map(
          (p, i) =>
            `${String(i + 1).padStart(2, '0')}. ${p.name} [${p.status}] — ${p.stack.length ? p.stack.join(', ') : p.category}`,
        );
        action = { label: 'Jump to Projects', href: '#projects' };
        break;
      case 'github':
        lines = [
          `GitHub Profile: ${profile.github}`,
          `Featured public repositories: ${profile.featuredRepos.join(', ')}`,
        ];
        action = { label: 'Jump to GitHub section', href: '#github' };
        break;
      case 'contact':
        lines = [
          `Email:     ${profile.email}`,
          `GitHub:    ${profile.github}`,
          `LinkedIn:  ${profile.linkedin}`,
          `Instagram: ${profile.instagram}`,
          ...(profile.resumePdf ? [`Résumé:    ${profile.resumePdf}`] : []),
        ];
        action = { label: 'Jump to Contact', href: '#contact' };
        break;
      case 'resume':
        lines = profile.resumePdf
          ? [`Résumé PDF available at ${profile.resumePdf}`]
          : ['No résumé PDF configured.'];
        if (profile.resumePdf) {
          action = { label: 'Open résumé PDF', href: profile.resumePdf, external: true };
        }
        break;
      default:
        lines = [`Command not found: ${trimmed}. Type 'help' to see available commands.`];
    }

    const id = nextId.current++;
    setEntries(prev => [...prev, { id, command: trimmed, lines, action }]);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const val = input;
    setInput('');
    runCommand(val);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowUp') {
      if (history.length === 0) return;
      e.preventDefault();
      const next = Math.min(historyIdx + 1, history.length - 1);
      setHistoryIdx(next);
      setInput(history[next] ?? '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const next = historyIdx - 1;
        setHistoryIdx(next);
        setInput(history[next] ?? '');
      }
    }
  }

  return (
    <dialog
      ref={dialog}
      className="terminal-dialog"
      aria-labelledby="terminal-title"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      onClose={onClose}
    >
      <div className="terminal-window" onClick={() => inputRef.current?.focus()}>
        <div className="terminal-bar">
          <div className="terminal-title-group">
            <Terminal size={17} aria-hidden="true" />
            <h2 id="terminal-title">nived@portfolio:~$</h2>
          </div>
          <button type="button" className="dialog-close terminal-close" onClick={onClose} aria-label="Close terminal">
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="terminal-quick" role="group" aria-label="Quick commands">
          {QUICK_COMMANDS.map(cmd => (
            <button
              key={cmd}
              type="button"
              className="terminal-chip"
              onClick={() => runCommand(cmd)}
            >
              {cmd}
            </button>
          ))}
        </div>

        <div ref={logRef} className="terminal-log" role="log" aria-live="polite">
          {entries.map(entry => (
            <div key={entry.id} className="terminal-entry">
              {entry.command && (
                <p className="terminal-cmd">
                  <span>nived@portfolio:~$</span> {entry.command}
                </p>
              )}
              {entry.lines.map((line, idx) => (
                <p key={idx} className="terminal-line">{line}</p>
              ))}
              {entry.action && (
                entry.action.external ? (
                  <a className="terminal-action" href={entry.action.href} target="_blank" rel="noreferrer">
                    {entry.action.label} <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                ) : (
                  <button
                    type="button"
                    className="terminal-action"
                    onClick={() => {
                      onClose();
                      onNavigate(entry.action!.href);
                    }}
                  >
                    {entry.action.label} <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                )
              )}
            </div>
          ))}
        </div>

        <form className="terminal-prompt" onSubmit={handleSubmit}>
          <label htmlFor="terminal-input" className="sr-only">Terminal command</label>
          <span aria-hidden="true">nived@portfolio:~$</span>
          <input
            id="terminal-input"
            ref={inputRef}
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type 'help' and press Enter…"
            autoComplete="off"
            spellCheck={false}
          />
        </form>
      </div>
    </dialog>
  );
}
