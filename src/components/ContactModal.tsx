import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

interface ContactCtx {
  open: () => void;
}

const Ctx = createContext<ContactCtx>({ open: () => {} });
export const useContact = () => useContext(Ctx);

const field =
  'w-full rounded-2xl border-2 border-[#D7E2EA]/30 bg-transparent px-5 py-3 text-[#D7E2EA] placeholder:text-[#D7E2EA]/40 outline-none transition-colors duration-200 focus:border-[#D7E2EA]';

export function ContactProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const firstField = useRef<HTMLInputElement>(null);

  const open = useCallback(() => {
    setSent(false);
    setIsOpen(true);
  }, []);
  const close = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => firstField.current?.focus(), 150);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      clearTimeout(t);
    };
  }, [isOpen, close]);

  return (
    <Ctx.Provider value={{ open }}>
      {children}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Contact Nived B"
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg rounded-[40px] border-2 border-[#D7E2EA] bg-[#0C0C0C] p-6 sm:p-10"
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.96 }}
              transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
            >
              <button
                type="button"
                aria-label="Close"
                onClick={close}
                className="absolute right-5 top-5 rounded-full p-2 text-[#D7E2EA] transition-colors hover:bg-[#D7E2EA]/10"
              >
                <X size={22} />
              </button>

              {sent ? (
                <div className="py-10 text-center">
                  <h3 className="hero-heading text-5xl font-black uppercase leading-none">Sent</h3>
                  <p className="mt-4 font-light text-[#D7E2EA]">
                    Thanks for reaching out. Nived will get back to you soon.
                  </p>
                </div>
              ) : (
                <form
                  className="flex flex-col gap-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    // Hook your backend / email service here.
                    setSent(true);
                  }}
                >
                  <h3 className="hero-heading mb-2 text-5xl font-black uppercase leading-none">
                    Let’s talk
                  </h3>
                  <input ref={firstField} required name="name" placeholder="Your name" className={field} />
                  <input required type="email" name="email" placeholder="Email address" className={field} />
                  <textarea required name="message" rows={4} placeholder="Tell me about your project" className={`${field} resize-none`} />
                  <button
                    type="submit"
                    className="mt-2 rounded-full px-10 py-3.5 font-medium uppercase tracking-widest text-white transition-opacity hover:opacity-90"
                    style={{
                      background: 'linear-gradient(123deg, #18011F 7%, #B600A8 37%, #7621B0 72%, #BE4C00 100%)',
                      boxShadow: '0px 4px 4px rgba(181, 1, 167, 0.25), 4px 4px 12px #7721B1 inset',
                      outline: '2px solid white',
                      outlineOffset: '-3px',
                    }}
                  >
                    Send message
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  );
}
