import { createContext, useContext, useCallback, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle, Info } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastState {
  toasts: Toast[];
  add: (toast: Omit<Toast, 'id'>) => void;
  remove: (id: string) => void;
}

const ToastContext = createContext<ToastState | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const add = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), toast.duration ?? 4000);
  }, []);

  const remove = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  return (
    <ToastContext.Provider value={{ toasts, add, remove }}>
      {children}
      <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex w-full max-w-xs items-center gap-3 rounded-xl border px-4 py-3 shadow-lg fade-in"
            style={{
              borderColor:
                t.type === 'success'
                  ? '#10b981'
                  : t.type === 'error'
                    ? '#ef4444'
                    : t.type === 'warning'
                      ? '#f59e0b'
                      : '#3b82f6',
              backgroundColor:
                t.type === 'error'
                  ? '#fef2f2'
                  : t.type === 'warning'
                    ? '#fffbeb'
                    : t.type === 'success'
                      ? '#f0fdf4'
                      : '#eff6ff',
            }}
          >
            {t.type === 'success' ? <CheckCircle className="w-5 h-5 text-green-600" /> : null}
            {t.type === 'error' ? <AlertCircle className="w-5 h-5 text-red-600" /> : null}
            {(t.type === 'warning' || t.type === 'info') && <Info className="w-5 h-5" style={{ color: t.type === 'warning' ? '#f59e0b' : '#3b82f6' }} />}
            <div className="flex-1">
              <div className="text-sm font-semibold">{t.title}</div>
              {t.message && <div className="text-xs text-slate-600 dark:text-slate-400">{t.message}</div>}
            </div>
            <button onClick={() => remove(t.id)} className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800">
              <span className="sr-only">Dismiss</span>
              <span className="opacity-0 hover:opacity-100">✕</span>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
