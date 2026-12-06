import React from 'react';
import { useFlakoStore } from '../../store/useStore.ts';
import { MaterialIcon } from './MaterialIcon.tsx';

export const ToastContainer: React.FC = () => {
  const toasts = useFlakoStore((s) => s.toasts);
  const removeToast = useFlakoStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
      role="region"
      aria-label="Notifications"
    >
      {toasts.map((t) => {
        const iconName =
          t.variant === 'error'
            ? 'error'
            : t.variant === 'info'
              ? 'bookmark_added'
              : 'check_circle';
        const iconColor =
          t.variant === 'error'
            ? 'text-[#EF4444]'
            : t.variant === 'info'
              ? 'text-[#3EB4FD]'
              : 'text-[#22C55E]';

        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center justify-between gap-3 bg-[#181B22] border border-[#262A34] text-[#F3F4F6] px-4 py-3 rounded-[8px] shadow-lg transition-all duration-200"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <MaterialIcon name={iconName} size={20} className={iconColor} filled />
              <span className="text-[15px] font-medium leading-tight truncate">{t.title}</span>
            </div>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              aria-label="Dismiss notification"
              className="text-[#9CA3AF] hover:text-[#F3F4F6] transition-colors duration-120 shrink-0"
            >
              <MaterialIcon name="close" size={18} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
