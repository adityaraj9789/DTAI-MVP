import { CheckCircle2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface NotificationToastProps {
  message: string | null;
}

export function NotificationToast({ message }: NotificationToastProps) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key={message}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-24 lg:bottom-7 left-1/2 -translate-x-1/2 z-50 pointer-events-none max-w-[calc(100%-32px)]"
        >
          <div className="liquid-glass-strong px-4 py-2.5 rounded-full flex items-center gap-2 text-light-on-surface dark:text-dark-on-surface font-label text-label-md">
            <CheckCircle2
              className="w-4 h-4 text-light-secondary dark:text-dark-secondary shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">{message}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
