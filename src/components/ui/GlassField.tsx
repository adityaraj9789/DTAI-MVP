import React from 'react';

type InputProps = React.InputHTMLAttributes<HTMLInputElement>;
type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;
type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const GlassInput = React.forwardRef<HTMLInputElement, InputProps>(
  function GlassInput({ className = '', ...props }, ref) {
    return (
      <input
        ref={ref}
        className={`glass-field w-full min-h-[42px] rounded-2xl px-3.5 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/75 dark:placeholder:text-dark-on-surface-variant/75 disabled:opacity-55 disabled:cursor-not-allowed ${className}`}
        {...props}
      />
    );
  }
);

export const GlassSelect = React.forwardRef<HTMLSelectElement, SelectProps>(
  function GlassSelect({ className = '', children, ...props }, ref) {
    return (
      <select
        ref={ref}
        className={`glass-field w-full min-h-[42px] rounded-2xl px-3.5 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface disabled:opacity-55 disabled:cursor-not-allowed ${className}`}
        {...props}
      >
        {children}
      </select>
    );
  }
);

export const GlassTextarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  function GlassTextarea({ className = '', ...props }, ref) {
    return (
      <textarea
        ref={ref}
        className={`glass-field w-full rounded-2xl px-3.5 py-2.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/75 dark:placeholder:text-dark-on-surface-variant/75 disabled:opacity-55 disabled:cursor-not-allowed ${className}`}
        {...props}
      />
    );
  }
);
