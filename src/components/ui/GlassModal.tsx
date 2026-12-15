import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface GlassModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function GlassModal({
  open,
  onClose,
  title,
  subtitle,
  children,
}: GlassModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="glass-modal-title"
        >
          {/* Soft Backdrop Blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/45 lg:backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Modal Card: Liquid Glass Header + Solid High-Contrast Clinical Body */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full sm:max-w-lg rounded-t-[28px] sm:rounded-[28px] overflow-hidden border border-white/85 dark:border-dark-outline-variant/45 shadow-[0_22px_54px_rgba(16,28,44,0.22)] bg-light-surface-container-lowest dark:bg-dark-surface-container-low lg:bg-light-surface-container-lowest/95 lg:dark:bg-dark-surface-container-low/95 lg:backdrop-blur-2xl"
          >
            {/* Mobile Sheet Handle */}
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center liquid-glass-strong">
              <span
                aria-hidden="true"
                className="w-10 h-1 rounded-full bg-light-outline-variant/75 dark:bg-dark-outline-variant/75"
              />
            </div>

            {/* Glass Header */}
            <div className="liquid-glass-strong px-5 py-4 flex items-center justify-between gap-3 border-b border-light-outline-variant/25 dark:border-dark-outline-variant/40">
              <div className="min-w-0">
                {subtitle && (
                  <p className="font-label text-label-sm text-light-primary dark:text-dark-primary truncate">
                    {subtitle}
                  </p>
                )}
                <h2
                  id="glass-modal-title"
                  className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface truncate"
                >
                  {title}
                </h2>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                onClick={onClose}
                aria-label="Close dialog"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full liquid-glass-subtle text-light-on-surface dark:text-dark-on-surface hover:bg-white/90 dark:hover:bg-dark-surface-container-high shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </motion.button>
            </div>

            {/* High-Contrast Clinical Content Body */}
            <div className="p-5 max-h-[75vh] overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
