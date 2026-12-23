import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function ImageModal({ src, alt, onClose }) {
  useEffect(() => {
    if (!src) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div className="lightbox-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="lightbox-close"
          onClick={onClose}
          aria-label="Close image preview"
        >
          <X size={20} />
        </button>
        <img src={src} alt={alt || 'Food preview'} className="lightbox-img" />
        {alt && <div className="lightbox-caption">{alt}</div>}
      </div>
    </div>
  );
}
