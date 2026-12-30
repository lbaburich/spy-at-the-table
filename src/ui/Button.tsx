import type { ComponentProps } from 'react';
import styles from './Button.module.css';

interface ButtonProps extends ComponentProps<'button'> {
  /** `main` is for black screens. `dark`, `outline` and the quiet `text` are for yellow ones. */
  look: 'main' | 'dark' | 'outline' | 'text';
}

export function Button({ look, className = '', ...props }: ButtonProps) {
  return <button type="button" className={`${styles[look] ?? ''} ${className}`} {...props} />;
}
