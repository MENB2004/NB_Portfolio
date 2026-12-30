import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import MiniTalkingAvatar from '../components/MiniTalkingAvatar';
import { NB_WELCOME_DIALOGUE } from './narrationConfig';
import { SECTION_NARRATIONS, getSectionConfig } from './narrationConfig';
import { useVoiceAssistant } from './voiceContext';

export default function VoiceAssistantWidget() {
  const nb = useVoiceAssistant();
  const [nameInput, setNameInput] = useState(nb.visitorName);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showAudio, setShowAudio] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setNameInput(nb.visitorName);
  }, [nb.visitorName]);

  useEffect(() => {
    if (nb.welcomeStage === 'ask-name') {
      const t = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 180);
      return () => window.clearTimeout(t);
    }
  }, [nb.welcomeStage]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (nb.welcomeStage === 'ask-name') {
        e.preventDefault();
        nb.skipWelcome();
      } else if (nb.isExpanded) {
        e.preventDefault();
        nb.setExpanded(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nb]);

  const currentCfg = getSectionConfig(nb.activeSection);
  const sectionIdx = SECTION_NARRATIONS.findIndex(s => s.id === nb.activeSection);
  const speaking = nb.assistantStatus === 'speaking';

  const handleNameSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    nb.submitVisitorName(nameInput);
  };

  return (
    <>
      {/* 1. Centered Automatic Welcome & Name Entry Dialog */}
      <AnimatePresence>
        {nb.welcomeStage === 'ask-name' && (
          <motion.div
            className="nb-welcome-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="nb-welcome-title"
          >
            <motion.div
              className="nb-welcome-card"
              initial={{ opacity: 0, scale: 0.92, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            >
              <button
                type="button"
                className="nb-welcome-close"
                onClick={nb.skipWelcome}
                aria-label="Skip welcome dialog"
              >
                <X size={16} />
              </button>

              <div className={`nb-welcome-avatar${speaking ? ' is-speaking' : ''}`}>
                <MiniTalkingAvatar size={84} speaking={speaking} />
              </div>

              <div className="nb-welcome-heading-row">
                <h2 id="nb-welcome-title">Hey! I&apos;m NB</h2>
                <span className={`nb-wave${speaking ? ' is-active' : ''}`} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              </div>

              <p className="nb-welcome-copy">{NB_WELCOME_DIALOGUE}</p>

              {nb.audioBlocked && !nb.isMuted && (
                <p className="nb-autoplay-hint">
                  Tap anywhere or press Enter to hear NB speak.
                </p>
              )}

              <form className="nb-welcome-form" onSubmit={handleNameSubmit}>
                <label htmlFor="nb-welcome-input" className="sr-only">
                  Enter your name
                </label>
                <input
                  id="nb-welcome-input"
                  ref={inputRef}
                  type="text"
                  placeholder="Enter your name..."
                  value={nameInput}
                  onChange={e => setNameInput(e.target.value)}
                  maxLength={28}
                  autoComplete="given-name"
                />
                <button type="submit" className="nb-welcome-submit" disabled={!nameInput.trim()}>
                  Enter
                </button>
              </form>

              <div className="nb-welcome-foot">
                <button type="button" className="nb-text-link" onClick={nb.skipWelcome}>
                  Skip &amp; browse freely
                </button>
                <button
                  type="button"
                  className="nb-text-link"
                  onClick={nb.toggleMute}
                  aria-label={nb.isMuted ? 'Unmute NB' : 'Mute NB'}
                >
                  {nb.isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  <span>{nb.isMuted ? 'Audio off' : 'Audio on'}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Redesigned Bottom-Right Floating NB Companion */}
      <AnimatePresence>
        {nb.welcomeStage === 'active' && (
          <div className="nb-companion-anchor">
            {/* Expandable Companion Panel */}
            <AnimatePresence>
              {nb.isExpanded && (
                <motion.aside
                  className="nb-companion-panel"
                  role="region"
                  aria-label="NB personal voice companion"
                  initial={{ opacity: 0, y: 14, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.96 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="nb-panel-head">
                    <div className={`nb-panel-avatar${speaking ? ' is-speaking' : ''}`}>
                      <MiniTalkingAvatar size={56} speaking={speaking} />
                    </div>
                    <div className="nb-panel-meta">
                      <div className="nb-panel-title-row">
                        <strong className="nb-id">NB</strong>
                        <span className="nb-context-chip">
                          {nb.activeProject
                            ? nb.activeProject.displayTitle ?? nb.activeProject.name
                            : currentCfg.shortLabel}
                        </span>
                        <span className={`nb-wave${speaking ? ' is-active' : ''}`} aria-hidden="true">
                          <i />
                          <i />
                          <i />
                          <i />
                        </span>
                      </div>
                      <span className="nb-status-label">
                        {speaking
                          ? 'Speaking…'
                          : nb.isPaused
                            ? 'Paused'
                            : nb.audioBlocked
                              ? 'Tap anywhere for audio'
                              : nb.autoExplain
                                ? 'Watching your scroll'
                                : 'Standing by'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="nb-icon-btn"
                      onClick={() => nb.setExpanded(false)}
                      aria-label="Collapse NB companion"
                      title="Collapse (Esc)"
                    >
                      <ChevronDown size={16} />
                    </button>
                  </div>

                  <p className="nb-panel-caption" aria-live="polite">
                    {nb.currentNarration || currentCfg.levels[nb.explanationLevel](nb.visitorName || null)}
                  </p>

                  {/* Progressive 3-Level Depth Controls */}
                  <div className="nb-depth-row" role="group" aria-label="Explanation depth">
                    {([
                      ['simple', 'Simple'],
                      ['technical', 'Technical'],
                      ['deep', 'Tell me more'],
                    ] as const).map(([lvl, text]) => (
                      <button
                        key={lvl}
                        type="button"
                        className={`nb-depth-pill${nb.explanationLevel === lvl ? ' is-on' : ''}`}
                        aria-pressed={nb.explanationLevel === lvl}
                        onClick={() => nb.setExplanationLevel(lvl)}
                      >
                        {text}
                      </button>
                    ))}
                  </div>

                  {/* Friendly Quick-Interaction Prompts */}
                  <div className="nb-quick-ask" role="group" aria-label="Ask NB">
                    <button type="button" onClick={() => nb.askQuickTopic('best-work')}>Best builds</button>
                    <button type="button" onClick={() => nb.askQuickTopic('about')}>Who are you?</button>
                    <button type="button" onClick={() => nb.askQuickTopic('security')}>Security</button>
                    <button type="button" onClick={() => nb.askQuickTopic('play')}>Let&apos;s play</button>
                  </div>

                  {/* Optional Audio Settings Drawer */}
                  {showAudio && (
                    <div className="nb-drawer">
                      <label className="nb-slider-row">
                        <span>Voice</span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={nb.audioSettings.voiceVolume}
                          onChange={e => nb.updateAudioSettings({ voiceVolume: Number(e.target.value) })}
                        />
                      </label>
                      <label className="nb-slider-row">
                        <span>Soft SFX</span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={nb.audioSettings.sfxVolume}
                          onChange={e => nb.updateAudioSettings({ sfxVolume: Number(e.target.value) })}
                        />
                      </label>
                      <label className="nb-slider-row">
                        <span>
                          <input
                            type="checkbox"
                            checked={nb.audioSettings.ambientEnabled}
                            onChange={e => nb.updateAudioSettings({ ambientEnabled: e.target.checked })}
                          />{' '}
                          Ambient pad
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          disabled={!nb.audioSettings.ambientEnabled}
                          value={nb.audioSettings.ambientVolume}
                          onChange={e => nb.updateAudioSettings({ ambientVolume: Number(e.target.value) })}
                        />
                      </label>
                    </div>
                  )}

                  {/* Optional Transcript Drawer */}
                  {showTranscript && (
                    <div className="nb-drawer nb-transcript" role="log" aria-label="Conversation transcript">
                      {nb.transcript.length === 0 ? (
                        <p className="nb-transcript-empty">No lines yet.</p>
                      ) : (
                        nb.transcript.map(entry => (
                          <p key={entry.id} className={`nb-t-line is-${entry.speaker.toLowerCase()}`}>
                            <strong>{entry.speaker}:</strong> {entry.text}
                          </p>
                        ))
                      )}
                    </div>
                  )}

                  <div className="nb-panel-controls">
                    <div className="nb-ctrl-group">
                      <button
                        type="button"
                        className="nb-icon-btn"
                        disabled={sectionIdx <= 0}
                        onClick={nb.prevSection}
                        aria-label="Previous section"
                        title="Previous"
                      >
                        <ChevronLeft size={15} />
                      </button>
                      <button
                        type="button"
                        className="nb-primary-ctrl"
                        onClick={nb.togglePause}
                        aria-label={speaking ? 'Pause narration' : nb.isPaused ? 'Resume narration' : 'Explain section'}
                      >
                        {speaking ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
                        <span>{speaking ? 'Pause' : nb.isPaused ? 'Resume' : 'Play'}</span>
                      </button>
                      <button
                        type="button"
                        className="nb-icon-btn"
                        onClick={nb.replayNarration}
                        aria-label="Replay"
                        title="Replay"
                      >
                        <RotateCcw size={13} />
                      </button>
                      <button
                        type="button"
                        className="nb-icon-btn"
                        onClick={nb.skipNarration}
                        aria-label="Skip narration"
                        title="Skip"
                      >
                        <SkipForward size={13} />
                      </button>
                      <button
                        type="button"
                        className="nb-icon-btn"
                        disabled={sectionIdx >= SECTION_NARRATIONS.length - 1}
                        onClick={nb.nextSection}
                        aria-label="Next section"
                        title="Next"
                      >
                        <ChevronRight size={15} />
                      </button>
                    </div>

                    <div className="nb-ctrl-group">
                      <button
                        type="button"
                        className={`nb-icon-btn${showTranscript ? ' is-on' : ''}`}
                        onClick={() => {
                          setShowTranscript(prev => !prev);
                          setShowAudio(false);
                        }}
                        aria-label="Toggle transcript"
                        title="Transcript"
                      >
                        <MessageSquareText size={14} />
                      </button>
                      <button
                        type="button"
                        className={`nb-icon-btn${showAudio ? ' is-on' : ''}`}
                        onClick={() => {
                          setShowAudio(prev => !prev);
                          setShowTranscript(false);
                        }}
                        aria-label="Sound settings"
                        title="Audio settings"
                      >
                        <SlidersHorizontal size={14} />
                      </button>
                      <button
                        type="button"
                        className="nb-icon-btn"
                        onClick={nb.toggleMute}
                        aria-label={nb.isMuted ? 'Unmute NB' : 'Mute NB'}
                        title={nb.isMuted ? 'Unmute' : 'Mute'}
                      >
                        {nb.isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                      </button>
                    </div>
                  </div>

                  <div className="nb-panel-footer">
                    <button
                      type="button"
                      className={`nb-mini-pill${nb.autoExplain ? ' is-on' : ''}`}
                      aria-pressed={nb.autoExplain}
                      onClick={nb.toggleAutoExplain}
                    >
                      Auto-guide {nb.autoExplain ? 'ON' : 'OFF'}
                    </button>
                    <button type="button" className="nb-mini-pill" onClick={nb.editVisitorName}>
                      <UserRound size={11} aria-hidden="true" />
                      <span>{nb.visitorName || 'Set name'}</span>
                    </button>
                    <button type="button" className="nb-mini-pill" onClick={nb.restartTour}>
                      Restart
                    </button>
                  </div>

                  {nb.clipMissing && !nb.isMuted && (
                    <p className="nb-autoplay-hint">
                      Transcript shown — no voice recording added for this clip yet.
                    </p>
                  )}
                </motion.aside>
              )}
            </AnimatePresence>

            {/* Sleek Circular Floating NB Avatar Orb (bottom-right) */}
            <motion.button
              type="button"
              className={`nb-orb${speaking ? ' is-speaking' : ''}${nb.isPaused ? ' is-paused' : ''}`}
              onClick={nb.toggleExpanded}
              aria-expanded={nb.isExpanded}
              aria-label={nb.isExpanded ? 'Collapse NB assistant' : `Open NB assistant (${currentCfg.shortLabel})`}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.7 }}
              whileTap={{ scale: 0.94 }}
            >
              <span className="nb-orb-ring" aria-hidden="true" />
              <MiniTalkingAvatar size={58} speaking={speaking} />
              <span className="nb-orb-badge" aria-hidden="true">
                {speaking ? (
                  <span className="nb-wave is-active is-tiny">
                    <i />
                    <i />
                    <i />
                  </span>
                ) : (
                  'NB'
                )}
              </span>
            </motion.button>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
