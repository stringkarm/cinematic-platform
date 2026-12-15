import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useReservationStore } from '../store/useReservationStore';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useReservationStore();

  return (
    <div className="no-print fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="flex items-center gap-3 rounded-xl border border-white/15 bg-[#181B24]/95 px-4 py-3 shadow-2xl backdrop-blur-lg"
          >
            {toast.type === 'success' && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />}
            {toast.type === 'error' && <AlertCircle className="h-5 w-5 shrink-0 text-[#FF4048]" />}
            {toast.type === 'info' && <Info className="h-5 w-5 shrink-0 text-sky-400" />}
            <p className="text-sm text-zinc-100">{toast.text}</p>
            <button
              onClick={() => removeToast(toast.id)}
              className="ml-auto text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
