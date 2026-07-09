import React, { useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, AlertCircle, Inbox } from 'lucide-react';
import { Button } from './Button';

// ---------------- BREADCRUMB COMPONENT ----------------
interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({ items }) => {
  return (
    <nav className="flex text-xs font-semibold text-slate-400 select-none items-center" aria-label="Breadcrumb">
      <ol className="inline-flex items-center space-x-1.5 md:space-x-2">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={idx} className="inline-flex items-center">
              {idx > 0 && <span className="mx-1.5 md:mx-2 text-slate-600">/</span>}
              {isLast || !item.onClick ? (
                <span className={isLast ? 'text-slate-200' : ''}>{item.label}</span>
              ) : (
                <button
                  onClick={item.onClick}
                  className="hover:text-primary transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

// ---------------- PAGINATION COMPONENT ----------------
interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
}) => {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between px-4 py-3 bg-slate-950/20 border border-slate-800 rounded-2xl select-none">
      <div className="text-xs font-medium text-slate-400">
        Page <span className="text-slate-200 font-bold">{currentPage}</span> of{' '}
        <span className="text-slate-200 font-bold">{totalPages}</span>
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          leftIcon={<ChevronLeft className="h-4 w-4" />}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          rightIcon={<ChevronRight className="h-4 w-4" />}
        >
          Next
        </Button>
      </div>
    </div>
  );
};

// ---------------- MODAL COMPONENT ----------------
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
}) => {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      {/* Container */}
      <div
        className={`relative w-full ${sizes[size]} glass-modal rounded-3xl overflow-hidden shadow-2xl transform transition-all flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-200`}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-900/40">
          <h2 className="text-base font-bold text-slate-100">{title}</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {/* Body */}
        <div className="px-6 py-6 overflow-y-auto grow text-slate-300 text-sm">
          {children}
        </div>
      </div>
    </div>
  );
};

// ---------------- TOOLTIP COMPONENT ----------------
interface TooltipProps {
  text: string;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ text, children }) => {
  return (
    <div className="relative group inline-block">
      {children}
      <div className="absolute z-10 bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2.5 py-1.5 text-[10px] font-bold text-slate-100 bg-slate-950 border border-slate-800 rounded-lg shadow-xl opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 pointer-events-none whitespace-nowrap">
        {text}
      </div>
    </div>
  );
};

// ---------------- EMPTY STATE COMPONENT ----------------
interface EmptyStateProps {
  title: string;
  description: string;
  actionButton?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionButton,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 border border-dashed border-slate-800 rounded-2xl bg-slate-900/10 min-h-[300px]">
      <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-full text-slate-500 mb-4 flex items-center justify-center">
        <Inbox className="h-8 w-8" />
      </div>
      <h3 className="text-sm font-bold text-slate-200 mb-1.5">{title}</h3>
      <p className="text-xs text-slate-400 max-w-sm mb-5 leading-relaxed">{description}</p>
      {actionButton}
    </div>
  );
};

// ---------------- ERROR STATE COMPONENT ----------------
interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  message,
  onRetry,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 border border-danger/10 bg-danger/5 rounded-2xl min-h-[250px]">
      <div className="p-3 bg-danger/10 text-danger rounded-full mb-3 flex items-center justify-center border border-danger/20">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="text-sm font-bold text-slate-200 mb-1.5">Request Failed</h3>
      <p className="text-xs text-slate-400 max-w-sm mb-4 leading-relaxed">{message}</p>
      {onRetry && (
        <Button variant="danger" size="sm" onClick={onRetry}>
          Retry Request
        </Button>
      )}
    </div>
  );
};
