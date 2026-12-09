import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive';
type Size = 'md' | 'lg' | 'sm';

const VARIANT: Record<Variant, string> = {
  primary: 'bg-blue text-white hover:brightness-110 disabled:bg-fill disabled:text-text-2',
  secondary: 'bg-fill text-text hover:bg-separator disabled:text-text-2',
  ghost: 'bg-transparent text-blue-text hover:bg-fill disabled:text-text-2',
  destructive: 'bg-red-strong text-white hover:brightness-110 disabled:bg-fill disabled:text-text-2',
};

const SIZE: Record<Size, string> = {
  sm: 'min-h-9 px-3 text-[15px]',
  md: 'min-h-11 px-4 text-[17px]',
  lg: 'min-h-13 px-6 text-[17px]',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  block?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  block,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        'press inline-flex items-center justify-center gap-2 rounded-control font-semibold disabled:cursor-not-allowed disabled:active:scale-100',
        VARIANT[variant],
        SIZE[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
