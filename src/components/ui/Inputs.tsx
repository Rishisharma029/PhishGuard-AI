import React, { forwardRef, useId } from 'react';

// Common helper for error and description text
interface FieldMetaProps {
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
}

// ---------------- INPUT COMPONENT ----------------
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement>, FieldMetaProps {
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, leftIcon, rightIcon, required, className = '', ...props }, ref) => {
    const id = useId();
    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label htmlFor={id} className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            {label} {required && <span className="text-danger">*</span>}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3.5 text-slate-400 pointer-events-none flex items-center justify-center">
              {leftIcon}
            </div>
          )}
          <input
            id={id}
            ref={ref}
            required={required}
            className={`w-full bg-slate-900 border ${
              error ? 'border-danger-border focus:ring-danger-border' : 'border-slate-800 focus:ring-primary'
            } text-slate-100 rounded-input px-4 py-2.5 text-sm transition-all focus:outline-none focus:ring-2 focus:border-transparent ${
              leftIcon ? 'pl-10' : ''
            } ${rightIcon ? 'pr-10' : ''} ${className}`}
            {...props}
          />
          {rightIcon && (
            <div className="absolute right-3.5 text-slate-400 flex items-center justify-center">
              {rightIcon}
            </div>
          )}
        </div>
        {error && <span className="text-xs text-danger font-medium">{error}</span>}
        {!error && helperText && <span className="text-xs text-slate-400">{helperText}</span>}
      </div>
    );
  }
);
Input.displayName = 'Input';

// ---------------- TEXTAREA COMPONENT ----------------
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement>, FieldMetaProps {}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, helperText, required, className = '', ...props }, ref) => {
    const id = useId();
    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label htmlFor={id} className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            {label} {required && <span className="text-danger">*</span>}
          </label>
        )}
        <textarea
          id={id}
          ref={ref}
          className={`w-full min-h-[100px] bg-slate-900 border ${
            error ? 'border-danger-border focus:ring-danger-border' : 'border-slate-800 focus:ring-primary'
          } text-slate-100 rounded-input px-4 py-2.5 text-sm transition-all focus:outline-none focus:ring-2 focus:border-transparent ${className}`}
          {...props}
        />
        {error && <span className="text-xs text-danger font-medium">{error}</span>}
        {!error && helperText && <span className="text-xs text-slate-400">{helperText}</span>}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

// ---------------- SELECT COMPONENT ----------------
export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement>, FieldMetaProps {
  options: { label: string; value: string | number }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, helperText, options, required, className = '', ...props }, ref) => {
    const id = useId();
    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label htmlFor={id} className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            {label} {required && <span className="text-danger">*</span>}
          </label>
        )}
        <select
          id={id}
          ref={ref}
          className={`w-full bg-slate-900 border ${
            error ? 'border-danger-border focus:ring-danger-border' : 'border-slate-800 focus:ring-primary'
          } text-slate-100 rounded-input px-4 py-2.5 text-sm transition-all focus:outline-none focus:ring-2 focus:border-transparent ${className}`}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-slate-900 text-slate-100">
              {opt.label}
            </option>
          ))}
        </select>
        {error && <span className="text-xs text-danger font-medium">{error}</span>}
        {!error && helperText && <span className="text-xs text-slate-400">{helperText}</span>}
      </div>
    );
  }
);
Select.displayName = 'Select';

// ---------------- CHECKBOX COMPONENT ----------------
export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>, Omit<FieldMetaProps, 'helperText'> {}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, error, required, className = '', ...props }, ref) => {
    const id = useId();
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="inline-flex items-center cursor-pointer text-sm text-slate-300">
          <input
            id={id}
            ref={ref}
            type="checkbox"
            className={`w-4 h-4 rounded text-primary bg-slate-900 border-slate-800 focus:ring-primary focus:ring-offset-bg-base border ${className}`}
            {...props}
          />
          <span className="ml-2 select-none font-medium">
            {label} {required && <span className="text-danger">*</span>}
          </span>
        </label>
        {error && <span className="text-xs text-danger font-medium">{error}</span>}
      </div>
    );
  }
);
Checkbox.displayName = 'Checkbox';

// ---------------- SWITCH / TOGGLE COMPONENT ----------------
export interface SwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>, Omit<FieldMetaProps, 'helperText'> {}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  ({ label, error, className = '', checked, onChange, ...props }, ref) => {
    const id = useId();
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="inline-flex items-center cursor-pointer select-none text-sm text-slate-300">
          <div className="relative">
            <input
              id={id}
              ref={ref}
              type="checkbox"
              className="sr-only"
              checked={checked}
              onChange={onChange}
              {...props}
            />
            <div className={`w-9 h-5 rounded-full transition-colors ${checked ? 'bg-primary' : 'bg-slate-700'}`} />
            <div
              className={`absolute top-0.5 left-0.5 bg-white w-4 h-4 rounded-full transition-transform shadow ${
                checked ? 'transform translate-x-4' : ''
              }`}
            />
          </div>
          {label && <span className="ml-3 font-medium">{label}</span>}
        </label>
        {error && <span className="text-xs text-danger font-medium">{error}</span>}
      </div>
    );
  }
);
Switch.displayName = 'Switch';
