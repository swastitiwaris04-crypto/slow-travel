'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const ToastCtx = createContext(() => {});
export function useToast() { return useContext(ToastCtx); }

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, tone = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setToasts(list => [...list, { id, message, tone }]);
    setTimeout(() => setToasts(list => list.filter(item => item.id !== id)), 4200);
  }, []);

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map(item => (
          <div key={item.id} className={'toast' + (item.tone === 'bad' ? ' bad' : '')} role="status">
            {item.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function Modal({ open, title, children, onClose, wide = false }) {
  useEffect(() => {
    if (!open) return;
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modalback" onClick={onClose}>
      <div className={`modal${wide ? ' modal-wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={e => e.stopPropagation()}>
        <h2 id="modal-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function rupee(n) {
  const value = Number(n) || 0;
  return '₹' + value.toLocaleString('en-IN');
}

export function useCount(value) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setShown(value); return; }
    let from = 0;
    setShown(current => { from = current; return current; });
    const start = performance.now();
    let frame;
    const tick = now => {
      const t = Math.min(1, (now - start) / 420);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(from + (value - from) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

export function Reveal({ children, className = '' }) {
  const [node, setNode] = useState(null);
  useEffect(() => {
    if (!node) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      node.classList.add('in');
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        node.classList.add('in');
        observer.disconnect();
      }
    }, { threshold: 0.16 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return <div ref={setNode} className={'reveal ' + className}>{children}</div>;
}

export const DESTINATIONS = [
  { name: 'Goa', file: 'bundle-budget', ext: 'png', tone: '#6b5344' },
  { name: 'Jaipur', file: 'bundle-balanced', ext: 'png', tone: '#8a5340' },
  { name: 'Pondicherry', file: 'bundle-premium', ext: 'png', tone: '#3e6670' },
  { name: 'The hills', file: 'bundle-balanced', ext: 'png', tone: '#344b3d' }
];

export function photoFor(name) {
  const n = (name || '').toLowerCase();
  if (n.includes('goa')) return DESTINATIONS[0];
  if (n.includes('jaipur')) return DESTINATIONS[1];
  if (n.includes('pondi')) return DESTINATIONS[2];
  return DESTINATIONS[3];
}

export function coverStyle(dest, shade = 0.45) {
  return {
    backgroundColor: dest.tone,
    backgroundImage: `linear-gradient(180deg, rgba(20,16,12,${shade * 0.4}), rgba(20,16,12,${shade})), url(/images/${dest.file}.${dest.ext || 'jpg'})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center'
  };
}
