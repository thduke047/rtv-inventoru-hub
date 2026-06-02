/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { CheckCircle2, XCircle, AlertCircle, Info, X } from 'lucide-react';

export interface ToastType {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

interface ToastProps {
  toast: ToastType;
  onClose: (id: string) => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(toast.id);
    }, 3000);
    return () => clearTimeout(timer);
  }, [toast.id, onClose]);

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />,
    error: <XCircle className="w-5 h-5 text-rose-500 shrink-0" />,
    warning: <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />,
    info: <Info className="w-5 h-5 text-blue-500 shrink-0" />,
  };

  const borderStyles = {
    success: 'border-l-4 border-emerald-500 bg-white shadow-lg text-slate-800',
    error: 'border-l-4 border-rose-500 bg-white shadow-lg text-slate-800',
    warning: 'border-l-4 border-amber-500 bg-white shadow-lg text-slate-800',
    info: 'border-l-4 border-blue-500 bg-white shadow-lg text-slate-800',
  };

  return (
    <div
      role="alert"
      id={`toast-${toast.id}`}
      className={`flex items-center gap-3 p-4 rounded-r-lg border border-slate-100 ${borderStyles[toast.type]} transition-all duration-300 transform translate-y-0 scale-100 animate-slide-in max-w-sm`}
    >
      {icons[toast.type]}
      <div className="text-sm font-medium pr-6">{toast.message}</div>
      <button
        type="button"
        id={`toast-close-${toast.id}`}
        onClick={() => onClose(toast.id)}
        className="ml-auto text-slate-400 hover:text-slate-600 rounded-full p-1 hover:bg-slate-50 transition-colors"
        aria-label="Close"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

interface ToastContainerProps {
  toasts: ToastType[];
  onClose: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onClose }) => {
  return (
    <div id="toast-container" className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-md">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onClose={onClose} />
      ))}
    </div>
  );
};
