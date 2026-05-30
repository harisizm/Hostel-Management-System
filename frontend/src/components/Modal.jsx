import React, { useEffect } from 'react';
import { X } from 'lucide-react';

const Modal = ({ 
  isOpen, 
  onClose, 
  title, 
  subtitle, 
  children, 
  maxWidth = 'max-w-xl',
  panelClassName = ''
}) => {
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    document.addEventListener('keydown', handleEscape);
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className={`bg-white rounded-2xl shadow-xl w-full ${maxWidth} max-h-[90vh] overflow-y-auto p-6 md:p-8 relative border border-slate-100 font-sans text-slate-800 ${panelClassName}`}
      >
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 md:top-6 md:right-6 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full p-1.5 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
          aria-label="Close modal"
        >
          <X className="w-5 h-5 md:w-6 md:h-6" />
        </button>
        
        {(title || subtitle) && (
          <div className="mb-6 pr-8">
            {title && <h3 className="text-xl font-bold text-slate-800">{title}</h3>}
            {subtitle && <div className="mt-1">{subtitle}</div>}
          </div>
        )}
        
        <div>{children}</div>
      </div>
    </div>
  );
};

export default Modal;
