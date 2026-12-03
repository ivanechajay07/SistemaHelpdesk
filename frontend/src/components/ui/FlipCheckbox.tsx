import type { InputHTMLAttributes } from 'react';

type CheckboxColor = 'blue' | 'sky' | 'teal' | 'emerald';

interface FlipCheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  color?: CheckboxColor;
}

/**
 * Checkbox con tick que gira en 3D al marcarse. Mantiene el input nativo
 * (accesible y con teclado) y dibuja una caja propia encima.
 */
export default function FlipCheckbox({
  color = 'blue',
  className = '',
  ...props
}: FlipCheckboxProps) {
  return (
    <span className={`flip-checkbox flip-checkbox-${color} inline-flex shrink-0 ${className}`}>
      <input type="checkbox" className="flip-checkbox-input" {...props} />
      <span className="flip-checkbox-box" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="flip-checkbox-tick">
          <path d="M5 12.5 9.2 16.7 19 7" />
        </svg>
      </span>
    </span>
  );
}
