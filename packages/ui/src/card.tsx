import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  glass?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  glass = false,
  className = '',
  ...props
}) => {
  const glassStyle = glass
    ? 'backdrop-blur-md bg-white/80 dark:bg-slate-900/80 border border-white/20 dark:border-slate-800/50 shadow-lg'
    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm';

  return (
    <div className={`rounded-xl p-5 ${glassStyle} ${className}`} {...props}>
      {children}
    </div>
  );
};
