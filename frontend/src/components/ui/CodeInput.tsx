import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';

export type CodeStatus = 'idle' | 'error' | 'success';

interface Props {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  status?: CodeStatus;
  autoFocus?: boolean;
  /** Se llama al completar el código (útil para verificar automáticamente). */
  onComplete?: (value: string) => void;
  ariaLabel?: string;
}

/**
 * Código de verificación en cajas.
 *
 * Cada caja se rellena con una animación "tint rise": el color sube desde la
 * base cuando el dígito entra. Al confirmarse, todas las cajas pasan a verde y
 * aparece "Código confirmado".
 */
export default function CodeInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  status = 'idle',
  autoFocus = false,
  onComplete,
  ariaLabel = 'Código de verificación',
}: Props) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  const digits = Array.from({ length }, (_, index) => value[index] ?? '');

  const handleChange = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    const next = Array.from({ length }, (_, idx) => value[idx] ?? '');
    next[index] = digit;
    const compact = next.join('').slice(0, length);
    onChange(compact);

    if (digit && index < length - 1) {
      refs.current[index + 1]?.focus();
    }
    if (digit && index === length - 1 && compact.length === length) {
      onComplete?.(compact);
    }
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      refs.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowRight' && index < length - 1) {
      event.preventDefault();
      refs.current[index + 1]?.focus();
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (value.length === length) onComplete?.(value);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    event.preventDefault();
    onChange(pasted);
    const last = Math.min(pasted.length, length) - 1;
    refs.current[last]?.focus();
    if (pasted.length === length) onComplete?.(pasted);
  };

  return (
    <div>
      <div
        className="code-input"
        data-status={status}
        role="group"
        aria-label={`${ariaLabel} de ${length} dígitos`}
        onPaste={handlePaste}
      >
        {digits.map((digit, index) => (
          <div
            key={index}
            className="code-box"
            data-filled={digit ? 'true' : 'false'}
            data-status={status}
          >
            <span className="code-box-fill" aria-hidden="true" />
            <input
              ref={(element) => {
                refs.current[index] = element;
              }}
              value={digit}
              onChange={(event) => handleChange(index, event.target.value)}
              onKeyDown={(event) => handleKeyDown(index, event)}
              onFocus={(event) => event.currentTarget.select()}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              maxLength={1}
              disabled={disabled}
              aria-label={`Dígito ${index + 1} de ${length}`}
              className="code-box-input"
            />
          </div>
        ))}
      </div>

      {status === 'success' && (
        <p className="code-success" role="status">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Código confirmado
        </p>
      )}
    </div>
  );
}
