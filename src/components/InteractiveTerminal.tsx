import { useEffect, useRef } from 'react';
import TerminalConsole from './TerminalConsole';
import type { GameId } from '../arcade/catalog';
import type { Project } from '../data/portfolio';

interface InteractiveTerminalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (hash: string) => void;
  onOpenGames: (id?: GameId) => void;
  onOpenProject: (project: Project) => void;
}

export default function InteractiveTerminal({
  open,
  onClose,
  onNavigate,
  onOpenGames,
  onOpenProject,
}: InteractiveTerminalProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className="terminal-dialog"
      aria-label="Interactive portfolio terminal"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDownCapture={event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        if (event.repeat) return;
        onClose();
      }}
      onClose={onClose}
    >
      <TerminalConsole
        mode="modal"
        active={open}
        onClose={onClose}
        onNavigate={onNavigate}
        onOpenGames={onOpenGames}
        onOpenProject={onOpenProject}
      />
    </dialog>
  );
}
