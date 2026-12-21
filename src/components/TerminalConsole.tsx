import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowUpRight, Maximize2, Terminal, X } from 'lucide-react';
import { education, experience, profile, projects, securityFocus, skillGroups, type Project } from '../data/portfolio';
import { gameIds, games, isGameId, type GameId } from '../arcade/catalog';
import { readProgress } from '../arcade/progress';

type EntryTone = 'ok' | 'info' | 'warn';

interface OutputLine {
  id: number;
  command?: string;
  tone: EntryTone;
  lines: string[];
  action?: { label: string; href: string; external?: boolean };
}

export interface TerminalConsoleProps {
  mode: 'modal' | 'embedded';
  active?: boolean;
  onClose?: () => void;
  onPopOut?: () => void;
  onNavigate: (hash: string) => void;
  onOpenGames: (id?: GameId) => void;
  onOpenProject: (project: Project) => void;
}

const QUICK_COMMANDS = [
  'help',
  'about',
  'skills',
  'experience',
  'education',
  'security',
  'projects',
  'github',
  'games',
  'achievements',
  'contact',
] as const;

const ALL_COMMANDS = [
  'help',
  'about',
  'skills',
  'experience',
  'education',
  'security',
  'projects',
  'open',
  'github',
  'contact',
  'resume',
  'games',
  'achievements',
  'whoami',
  'neofetch',
  'coffee',
  'secret',
  'sudo hire nived',
  'clear',
  'exit',
  'quit',
  ...gameIds,
] as const;

function getAutocompleteSuggestion(raw: string): string | null {
  const lowered = raw.toLowerCase();
  const trimmedStart = lowered.trimStart();
  if (!trimmedStart) return null;

  if (trimmedStart.startsWith('open ')) {
    const partial = trimmedStart.slice(5).trim();
    if (!partial) return `open ${projects[0]?.id ?? 'brnweb'}`;
    const match = projects.find(p => p.id.toLowerCase().startsWith(partial));
    if (match && `open ${match.id}`.toLowerCase() !== trimmedStart) {
      return `open ${match.id}`;
    }
    return null;
  }

  const candidate = ALL_COMMANDS.find(cmd => cmd.startsWith(trimmedStart) && cmd !== trimmedStart);
  return candidate ?? null;
}

function findClosestCommand(input: string): string | null {
  const target = input.toLowerCase().trim();
  if (!target || target.length > 20) return null;
  const prefix = ALL_COMMANDS.find(cmd => cmd.startsWith(target.slice(0, 2)));
  if (prefix) return prefix;

  let best: string | null = null;
  let bestScore = Infinity;
  for (const cmd of ALL_COMMANDS) {
    if (cmd.includes(' ')) continue;
    let diff = Math.abs(cmd.length - target.length);
    const minLen = Math.min(cmd.length, target.length);
    for (let i = 0; i < minLen; i += 1) {
      if (cmd[i] !== target[i]) diff += 1;
    }
    if (diff < bestScore && diff <= 2) {
      bestScore = diff;
      best = cmd;
    }
  }
  return best;
}

export default function TerminalConsole({
  mode,
  active = true,
  onClose,
  onPopOut,
  onNavigate,
  onOpenGames,
  onOpenProject,
}: TerminalConsoleProps) {
  const inputId = useId();
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(2);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [entries, setEntries] = useState<OutputLine[]>([
    {
      id: 1,
      tone: 'info',
      lines: [
        `${profile.name} — ${profile.subtitle}`,
        'Safe simulated portfolio shell · zero system command execution.',
        "Type 'help', press Tab to autocomplete, or click a quick command below.",
      ],
    },
  ]);

  const suggestion = useMemo(() => getAutocompleteSuggestion(input), [input]);

  useEffect(() => {
    if (mode === 'modal' && active) {
      const frame = requestAnimationFrame(() => inputRef.current?.focus());
      return () => cancelAnimationFrame(frame);
    }
  }, [mode, active]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [entries]);

  function pushEntry(command: string, tone: EntryTone, lines: string[], action?: OutputLine['action']) {
    const id = nextId.current++;
    setEntries(prev => [...prev.slice(-39), { id, command, tone, lines, action }]);
  }

  function runCommand(raw: string) {
    const trimmed = raw.trim();
    const cmd = trimmed.toLowerCase().replace(/\s+/g, ' ');
    if (!cmd) return;

    setHistory(prev => [trimmed, ...prev.filter(item => item !== trimmed).slice(0, 39)]);
    setHistoryIdx(-1);

    if (cmd === 'clear') {
      setEntries([]);
      return;
    }
    if (cmd === 'exit' || cmd === 'quit') {
      if (mode === 'modal' && onClose) {
        onClose();
      } else {
        pushEntry(trimmed, 'info', ['Embedded workstation stays active. Use "clear" to reset output.']);
      }
      return;
    }

    if (cmd === 'games' || isGameId(cmd)) {
      pushEntry(
        trimmed,
        'ok',
        cmd === 'games'
          ? ['Jumping to the Arcade Cabinet Deck…']
          : [`Launching ${games[cmd].title} cabinet…`],
      );
      onOpenGames(cmd === 'games' ? undefined : cmd);
      return;
    }

    if (cmd === 'open' || cmd.startsWith('open ')) {
      const targetQuery = cmd.slice(4).trim();
      if (!targetQuery) {
        pushEntry(trimmed, 'warn', [
          'Usage: open <project> — opens a project case study.',
          `Available slugs: ${projects.map(p => p.id).join(', ')}`,
        ]);
        return;
      }
      const match = projects.find(
        p =>
          p.id.toLowerCase() === targetQuery ||
          p.name.toLowerCase().includes(targetQuery) ||
          (p.displayTitle?.toLowerCase().includes(targetQuery) ?? false) ||
          (p.context?.toLowerCase().includes(targetQuery) ?? false),
      );
      if (match) {
        pushEntry(trimmed, 'ok', [`Opening case study: ${match.displayTitle ?? match.name}…`]);
        onOpenProject(match);
        return;
      }
      pushEntry(trimmed, 'warn', [
        `No project matched "${targetQuery}".`,
        `Available slugs: ${projects.map(p => p.id).join(', ')}`,
      ]);
      return;
    }

    let lines: string[] = [];
    let tone: EntryTone = 'ok';
    let action: OutputLine['action'];

    switch (cmd) {
      case 'help':
        tone = 'info';
        lines = [
          'Simulated CLI commands (safe read-only portfolio environment):',
          '  about        — introduction & focus areas',
          '  skills       — technical skill categories',
          '  experience   — internships, training, achievements & certifications',
          '  education    — degree programs & coursework',
          '  security     — defensive engineering & research focus',
          '  projects     — selected software, security & AI builds',
          '  open <slug>  — open a case study (e.g. open vaakyasign)',
          '  github       — GitHub profile (@' + profile.githubUsername + ') & featured repos',
          '  contact      — email, social links & résumé',
          '  resume       — view or download résumé PDF',
          '  games        — browse the Arcade Cabinet Deck',
          '  ' + gameIds.join(' · ') + ' — launch a cabinet',
          '  achievements — arcade milestones and personal bests',
          '  whoami · neofetch — profile summary',
          '  coffee · secret   — Easter eggs',
          '  sudo hire nived   — get in touch',
          '  clear · exit      — clear output or close modal',
          'Tip: press Tab to autocomplete, ↑/↓ for command history.',
        ];
        break;
      case 'achievements': {
        const earned = gameIds.filter(id => readProgress(id).best >= games[id].milestone).length;
        lines = [
          `Arcade Progress: ${earned} / ${gameIds.length} milestones earned`,
          ...gameIds.map(id => {
            const best = readProgress(id).best;
            const target = games[id].milestone;
            return `${best >= target ? '★ Earned' : '◇ Locked'} · ${games[id].title} — best ${best} / target ${target}`;
          }),
        ];
        break;
      }
      case 'whoami':
        lines = [`${profile.name} · ${profile.subtitle}`];
        break;
      case 'neofetch':
        lines = [
          `${profile.name} @ portfolio`,
          '──────────────────────────',
          `Role       ${profile.subtitle}`,
          'Stack      React + TypeScript + Vite + Framer Motion',
          `Projects   ${projects.length} verified case studies`,
          `Arcade     ${gameIds.length} playable cabinets`,
          'Security   Client-safe simulated shell',
        ];
        break;
      case 'coffee':
        lines = ['  ( (', '  |__|)', 'Coffee break. Your arcade round is saved on this device.'];
        break;
      case 'secret':
        lines = ['✦ Secret cartridge found ✦', 'Try typing "memory" or "2048" to jump right in.'];
        break;
      case 'sudo hire nived':
        lines = [`Permission granted! Reach ${profile.name} at ${profile.email}.`];
        action = { label: 'Jump to Contact', href: '#contact' };
        break;
      case 'about':
        lines = [
          `${profile.name} — ${profile.subtitle}`,
          ...profile.about,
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
            `${String(i + 1).padStart(2, '0')}. ${p.id} — ${p.displayTitle ?? p.name} [${p.status}]`,
        );
        lines.push("Tip: run 'open <slug>' (e.g. 'open brnweb') to open a case study.");
        action = { label: 'Jump to Projects', href: '#projects' };
        break;
      case 'experience':
        lines = experience.map(
          item =>
            `[${item.kind}] ${item.title}${item.organization ? ` · ${item.organization}` : ''}${item.date ? ` (${item.date})` : ''}`,
        );
        action = { label: 'Jump to Experience', href: '#experience' };
        break;
      case 'education':
        lines = education.map(
          item =>
            `${item.qualification} in ${item.course} — ${item.institution} (${[item.startYear, item.graduationYear].filter(Boolean).join('–')}${item.expectedGraduation ? ' expected' : ''})`,
        );
        action = { label: 'Jump to Education', href: '#education' };
        break;
      case 'security':
        lines = securityFocus.map(item => `${item.title}: ${item.summary}`);
        action = { label: 'Jump to Security Minded', href: '#security' };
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
      default: {
        tone = 'warn';
        const closest = findClosestCommand(cmd);
        lines = [
          `Command not found: ${trimmed}.`,
          closest ? `Did you mean '${closest}'? Type 'help' for all commands.` : "Type 'help' to list available commands.",
        ];
      }
    }

    pushEntry(trimmed, tone, lines, action);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const val = input;
    setInput('');
    runCommand(val);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Tab' && suggestion) {
      e.preventDefault();
      setInput(suggestion);
      return;
    }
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
    <div className={`terminal-window terminal-${mode}`}>
      <div className="terminal-bar">
        <div className="terminal-title-group">
          <span className="terminal-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <Terminal size={15} aria-hidden="true" />
          <h3 id={titleId}>nived@portfolio:~$</h3>
          <span className="terminal-mode-pill">sandboxed</span>
        </div>

        <div className="terminal-bar-actions">
          {mode === 'embedded' && onPopOut && (
            <button type="button" className="terminal-util-btn" onClick={onPopOut} aria-label="Open terminal in popup window">
              <Maximize2 size={14} aria-hidden="true" />
              <span>Pop out</span>
            </button>
          )}
          {mode === 'modal' && onClose && (
            <button type="button" className="dialog-close terminal-close" onClick={onClose} aria-label="Close terminal">
              <X size={19} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="terminal-quick" role="group" aria-label="Quick commands">
        {QUICK_COMMANDS.map(cmd => (
          <button
            key={cmd}
            type="button"
            className="terminal-chip"
            onClick={() => {
              runCommand(cmd);
              inputRef.current?.focus();
            }}
          >
            {cmd}
          </button>
        ))}
      </div>

      <div
        ref={logRef}
        className="terminal-log"
        role="log"
        aria-live="polite"
        onClick={e => {
          if (!(e.target as HTMLElement).closest('button, a') && !window.getSelection()?.toString()) {
            inputRef.current?.focus();
          }
        }}
      >
        {entries.map(entry => (
          <div key={entry.id} className={`terminal-entry is-${entry.tone}`}>
            {entry.command && (
              <p className="terminal-cmd">
                <span className="terminal-prompt-prefix">nived@portfolio:~$</span> {entry.command}
                <span className="terminal-status-mark" aria-hidden="true">
                  {entry.tone === 'ok' ? '✓' : entry.tone === 'warn' ? '!' : '▸'}
                </span>
              </p>
            )}
            {entry.lines.map((line, idx) => (
              <p key={idx} className="terminal-line">{line}</p>
            ))}
            {entry.action &&
              (entry.action.external ? (
                <a className="terminal-action" href={entry.action.href} target="_blank" rel="noreferrer">
                  {entry.action.label} <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              ) : (
                <button
                  type="button"
                  className="terminal-action"
                  onClick={() => {
                    onClose?.();
                    onNavigate(entry.action!.href);
                  }}
                >
                  {entry.action.label} <ArrowUpRight size={14} aria-hidden="true" />
                </button>
              ))}
          </div>
        ))}
      </div>

      <form className="terminal-prompt" onSubmit={handleSubmit}>
        <label htmlFor={inputId} className="sr-only">Terminal command</label>
        <span aria-hidden="true">nived@portfolio:~$</span>
        <div className="terminal-input-wrap">
          <input
            id={inputId}
            ref={inputRef}
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type 'help', 'open brnweb', or 'snake'…"
            autoComplete="off"
            spellCheck={false}
          />
          {suggestion && (
            <button
              type="button"
              className="terminal-autocomplete-hint"
              onClick={() => {
                setInput(suggestion);
                inputRef.current?.focus();
              }}
              aria-label={`Autocomplete to ${suggestion}`}
            >
              Tab → {suggestion}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
