import type { ComponentProps } from 'react';
import styles from './Button.module.css';

interface ButtonProps extends ComponentProps<'button'> {
  /** `main` is the yellow button on a black screen, `outline` the quiet one on a yellow screen. */
  look: 'main' | 'outline';
}

export function Button({ look, ...props }: ButtonProps) {
  return <button type="button" className={styles[look]} {...props} />;
}
