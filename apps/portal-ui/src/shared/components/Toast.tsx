import React, { useEffect, useState } from 'react';

interface ToastItem { id: number; message: string; }
let _toastId = 0;
type ToastFn = (msg: string) => void;
let _showToast: ToastFn | null = null;
export const toast = (msg: string) => _showToast?.(msg);

const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    _showToast = (msg) => {
      const id = ++_toastId;
      setToasts(prev => [...prev, { id, message: msg }]);
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 2600);
    };
    return () => { _showToast = null; };
  }, []);

  return (
    <>
      {toasts.map(t => (
        <div key={t.id} className="toast">{t.message}</div>
      ))}
    </>
  );
};

export default ToastContainer;
