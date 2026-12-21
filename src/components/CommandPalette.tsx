import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUpRight, Check, Compass, Copy, Download, FileText, FolderGit2, Search, Terminal, X } from 'lucide-react';
import { navigation, profile, projects, type Project } from '../data/portfolio';

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  hint: string;
  keywords: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (hash: string) => void;
  onOpenTerminal: () => void;
  onOpenProject: (project: Project) => void;
}

export default function CommandPalette({ open, onClose, onNavigate, onOpenTerminal, onOpenProject }: CommandPaletteProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) {
      setQuery('');
      setSelectedIndex(0);
      setCopied(false);
      el.showModal();
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const sectionItems: PaletteItem[] = [
      {
        id: 'sec-home',
        group: 'Navigate',
        label: 'Hero — Overview',
        hint: '#home',
        keywords: 'home top hero nived portrait',
        run: () => { onClose(); onNavigate('#home'); },
      },
      ...navigation.map(label => ({
        id: `sec-${label.toLowerCase()}`,
        group: 'Navigate',
        label,
        hint: `#${label.toLowerCase()}`,
        keywords: label === 'Games' ? 'games arcade play' : `section ${label.toLowerCase()}`,
        run: () => { onClose(); onNavigate(`#${label.toLowerCase()}`); },
      })),
      {
        id: 'sec-github',
        group: 'Navigate',
        label: 'GitHub Profile',
        hint: '#github',
        keywords: 'github profile menb2004 open source',
        run: () => { onClose(); onNavigate('#github'); },
      },
      {
        id: 'sec-contributions',
        group: 'Navigate',
        label: 'Contribution Activity',
        hint: '#contributions',
        keywords: 'github contributions heatmap graph calendar',
        run: () => { onClose(); onNavigate('#contributions'); },
      },
      {
        id: 'sec-education',
        group: 'Navigate',
        label: 'Education',
        hint: '#education',
        keywords: 'education mtech btech university degree',
        run: () => { onClose(); onNavigate('#education'); },
      },
      {
        id: 'sec-security',
        group: 'Navigate',
        label: 'Security Minded',
        hint: '#security',
        keywords: 'security minded workflow threat modeling cyber',
        run: () => { onClose(); onNavigate('#security'); },
      },
      {
        id: 'sec-beyond',
        group: 'Navigate',
        label: 'Beyond Code',
        hint: '#beyond-code',
        keywords: 'beyond code interests gaming anime 3d',
        run: () => { onClose(); onNavigate('#beyond-code'); },
      },
    ];

    const projectItems: PaletteItem[] = projects.map(project => ({
      id: `proj-${project.id}`,
      group: 'Projects',
      label: project.displayTitle ? `${project.name} — ${project.displayTitle}` : project.name,
      hint: project.category,
      keywords: `${project.name} ${project.displayTitle ?? ''} ${project.context ?? ''} ${project.category} ${project.stack.join(' ')}`,
      run: () => {
        onClose();
        requestAnimationFrame(() => onOpenProject(project));
      },
    }));

    const actionItems: PaletteItem[] = [
      {
        id: 'act-terminal',
        group: 'Actions',
        label: 'Open Interactive Terminal',
        hint: 'CLI commands',
        keywords: 'terminal shell cli help commands',
        run: () => {
          onClose();
          onOpenTerminal();
        },
      },
      {
        id: 'act-copy-email',
        group: 'Actions',
        label: copied ? 'Email copied to clipboard' : 'Copy Email Address',
        hint: profile.email,
        keywords: `email copy contact ${profile.email}`,
        run: () => {
          void navigator.clipboard?.writeText(profile.email).then(() => setCopied(true)).catch(() => {});
        },
      },
      ...(profile.resumePdf
        ? [
            {
              id: 'act-view-resume',
              group: 'Actions',
              label: 'View Résumé (PDF)',
              hint: 'New tab',
              keywords: 'resume cv pdf view',
              run: () => {
                onClose();
                window.open(profile.resumePdf, '_blank', 'noreferrer');
              },
            },
            {
              id: 'act-dl-resume',
              group: 'Actions',
              label: 'Download Résumé (PDF)',
              hint: 'Nived_B_Resume.pdf',
              keywords: 'download resume cv pdf',
              run: () => {
                onClose();
                const link = document.createElement('a');
                link.href = profile.resumePdf;
                link.download = 'Nived_B_Resume.pdf';
                link.click();
              },
            },
          ]
        : []),
      {
        id: 'act-github',
        group: 'Links',
        label: 'GitHub Profile',
        hint: '@MENB2004',
        keywords: 'github profile repos',
        run: () => {
          onClose();
          window.open(profile.github, '_blank', 'noreferrer');
        },
      },
      {
        id: 'act-linkedin',
        group: 'Links',
        label: 'LinkedIn Profile',
        hint: 'External',
        keywords: 'linkedin profile social',
        run: () => {
          onClose();
          window.open(profile.linkedin, '_blank', 'noreferrer');
        },
      },
    ];

    return [...actionItems, ...sectionItems, ...projectItems];
  }, [copied, onClose, onNavigate, onOpenTerminal, onOpenProject]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      item =>
        item.label.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length > 0) setSelectedIndex(i => (i + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length > 0) setSelectedIndex(i => (i - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].run();
    }
  }

  function iconFor(item: PaletteItem) {
    if (item.id === 'act-terminal') return <Terminal size={16} aria-hidden="true" />;
    if (item.id === 'act-copy-email') return copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />;
    if (item.id === 'act-view-resume') return <FileText size={16} aria-hidden="true" />;
    if (item.id === 'act-dl-resume') return <Download size={16} aria-hidden="true" />;
    if (item.group === 'Projects') return <FolderGit2 size={16} aria-hidden="true" />;
    if (item.group === 'Links') return <ArrowUpRight size={16} aria-hidden="true" />;
    return <Compass size={16} aria-hidden="true" />;
  }

  return (
    <dialog
      ref={dialog}
      className="palette-dialog"
      aria-label="Quick navigation palette"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      onClose={onClose}
    >
      <div className="palette-window">
        <div className="palette-search">
          <Search size={18} aria-hidden="true" />
          <label htmlFor="palette-input" className="sr-only">Search sections, projects, or actions</label>
          <input
            id="palette-input"
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Jump to section, project, terminal, or résumé…"
            autoComplete="off"
          />
          <button type="button" className="palette-close" onClick={onClose} aria-label="Close quick navigation">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <ul className="palette-list" role="listbox" aria-label="Quick navigation options">
          {filtered.length === 0 ? (
            <li className="palette-empty">No matching commands or sections.</li>
          ) : (
            filtered.map((item, index) => (
              <li key={item.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={index === selectedIndex}
                  className={'palette-item' + (index === selectedIndex ? ' is-active' : '')}
                  onMouseEnter={() => setSelectedIndex(index)}
                  onClick={item.run}
                >
                  <span className="palette-item-icon">{iconFor(item)}</span>
                  <span className="palette-item-label">{item.label}</span>
                  <span className="palette-item-group">{item.group}</span>
                  <span className="palette-item-hint">{item.hint}</span>
                </button>
              </li>
            ))
          )}
        </ul>

        <div className="palette-foot">
          <span><kbd>↑↓</kbd> Navigate</span>
          <span><kbd>Enter</kbd> Select</span>
          <span><kbd>Esc</kbd> Close</span>
        </div>
      </div>
    </dialog>
  );
}
