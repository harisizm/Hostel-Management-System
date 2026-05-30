/**
 * ============================================================================
 * GLOBAL TOAST NOTIFICATION CONTEXT & PROVIDER (React)
 * ============================================================================
 * Replaces all browser alert() popups with beautiful in-app notifications.
 * Usage: const { showToast } = useToast();
 *        showToast('Operation succeeded!', 'success');
 *        showToast('Something went wrong.', 'error');
 */

import React, { createContext, useState, useContext, useCallback } from 'react';
import { CheckCircle, XCircle, X, AlertTriangle, Info } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  /**
   * Show a toast notification.
   * @param {string} message - The message to display
   * @param {'success'|'error'|'warning'|'info'} type - Toast variant
   * @param {number} duration - Auto-dismiss duration in ms (default 4000)
   */
  const showToast = useCallback((message, type = 'success', duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);

    // Auto-dismiss after duration
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Variant config map
  const variantConfig = {
    success: {
      bg: 'bg-white border-emerald-200',
      iconBg: 'bg-emerald-50',
      icon: <CheckCircle className="w-6 h-6 text-emerald-500" />,
      bar: 'bg-emerald-500',
      title: 'Success',
      titleColor: 'text-emerald-700',
    },
    error: {
      bg: 'bg-white border-rose-200',
      iconBg: 'bg-rose-50',
      icon: <XCircle className="w-6 h-6 text-rose-500" />,
      bar: 'bg-rose-500',
      title: 'Error',
      titleColor: 'text-rose-700',
    },
    warning: {
      bg: 'bg-white border-amber-200',
      iconBg: 'bg-amber-50',
      icon: <AlertTriangle className="w-6 h-6 text-amber-500" />,
      bar: 'bg-amber-500',
      title: 'Warning',
      titleColor: 'text-amber-700',
    },
    info: {
      bg: 'bg-white border-indigo-200',
      iconBg: 'bg-indigo-50',
      icon: <Info className="w-6 h-6 text-indigo-500" />,
      bar: 'bg-indigo-500',
      title: 'Info',
      titleColor: 'text-indigo-700',
    },
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Toast Stack — fixed top-right */}
      <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-3 pointer-events-none" aria-live="polite">
        {toasts.map((toast) => {
          const cfg = variantConfig[toast.type] || variantConfig.success;
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-4 min-w-[320px] max-w-sm w-full rounded-2xl border shadow-2xl p-4 pr-10 relative overflow-hidden
                ${cfg.bg}
                animate-[slideInRight_0.35s_cubic-bezier(0.16,1,0.3,1)_both]
              `}
              style={{ animation: 'slideInRight 0.35s cubic-bezier(0.16,1,0.3,1) both' }}
            >
              {/* Colored left accent bar */}
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${cfg.bar} rounded-l-2xl`} />

              {/* Icon circle */}
              <div className={`flex-shrink-0 w-10 h-10 ${cfg.iconBg} rounded-full flex items-center justify-center`}>
                {cfg.icon}
              </div>

              {/* Text block */}
              <div className="flex-1 min-w-0">
                <p className={`text-xs font-extrabold uppercase tracking-widest mb-0.5 ${cfg.titleColor}`}>
                  {cfg.title}
                </p>
                <p className="text-sm font-semibold text-slate-700 leading-relaxed">
                  {toast.message}
                </p>
              </div>

              {/* Close button */}
              <button
                onClick={() => dismissToast(toast.id)}
                className="absolute top-3 right-3 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Progress shrink bar at bottom */}
              <div
                className={`absolute bottom-0 left-0 h-0.5 ${cfg.bar} opacity-40 rounded-full`}
                style={{ animation: 'shrinkWidth 4s linear forwards' }}
              />
            </div>
          );
        })}
      </div>

      {/* Keyframe animations injected inline */}
      <style>{`
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(80px) scale(0.95); }
          to   { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes shrinkWidth {
          from { width: 100%; }
          to   { width: 0%; }
        }
      `}</style>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
};
