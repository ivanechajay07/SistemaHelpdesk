import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { evaluatePassword } from '../../lib/passwordPolicy';

interface Spark {
  id: number;
  left: number;
  dx: number;
  delay: number;
  size: number;
}

interface Props {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  maxLength?: number;
  autoComplete?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  name?: string;
  ariaLabel?: string;
  leftIcon?: ReactNode;
  /** Muestra la barra que se llena con cada carácter (por defecto sí). */
  showBar?: boolean;
  toggleClassName?: string;
}

const BASE_CLASS =
  'w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none transition-all focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400';

/**
 * Campo de contraseña con efecto "spark":
 * cada carácter nuevo lanza una chispa que cae en arco y llena la barra.
 */
export default function SparkPasswordInput({
  value,
  onChange,
  className,
  placeholder = '••••••••',
  maxLength = 12,
  autoComplete = 'new-password',
  autoFocus = false,
  disabled = false,
  required = false,
  id,
  name,
  ariaLabel = 'Contraseña',
  leftIcon,
  showBar = true,
  toggleClassName,
}: Props) {
  const [visible, setVisible] = useState(false);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const sparkId = useRef(0);
  const reduceMotion = useRef(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduceMotion.current = media.matches;
    const listener = (event: MediaQueryListEvent) => {
      reduceMotion.current = event.matches;
    };
    media.addEventListener?.('change', listener);
    return () => media.removeEventListener?.('change', listener);
  }, []);

  const fireSparks = (count: number) => {
    if (reduceMotion.current || count <= 0) return;
    const total = Math.min(count, 4);
    const nuevos: Spark[] = Array.from({ length: total }, () => ({
      id: ++sparkId.current,
      left: 12 + Math.random() * 70,
      dx: (Math.random() - 0.5) * 44,
      delay: Math.random() * 80,
      size: 3 + Math.random() * 3,
    }));

    setSparks((prev) => [...prev, ...nuevos]);
    const ids = new Set(nuevos.map((spark) => spark.id));
    window.setTimeout(() => {
      setSparks((prev) => prev.filter((spark) => !ids.has(spark.id)));
    }, 950);
  };

  const handleChange = (next: string) => {
    const added = next.length - value.length;
    if (added > 0) fireSparks(added);
    onChange(next);
  };

  const evaluation = evaluatePassword(value);
  const inputClass = `${(className || BASE_CLASS).replace(/\bpr-\d+\b/g, '').trim()} pr-11`;

  return (
    <div className="spark-password">
      <div className="relative">
        {leftIcon && (
          <span className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center pl-3.5">
            {leftIcon}
          </span>
        )}

        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => handleChange(event.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          disabled={disabled}
          required={required}
          aria-label={ariaLabel}
          className={inputClass}
        />

        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          tabIndex={-1}
          className={`absolute right-2.5 top-1/2 z-10 -translate-y-1/2 transition-colors ${
            toggleClassName || 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          }`}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>

        <div className="spark-layer" aria-hidden="true">
          {sparks.map((spark) => (
            <span
              key={spark.id}
              className="spark"
              style={
                {
                  left: `${spark.left}%`,
                  '--dx': `${spark.dx}px`,
                  width: `${spark.size}px`,
                  height: `${spark.size}px`,
                  animationDelay: `${spark.delay}ms`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      </div>

      {showBar && (
        <div className="spark-blocks" data-complete={evaluation.valid ? 'true' : 'false'} aria-hidden="true">
          {evaluation.rules.map(({ rule }, index) => (
            <span
              key={rule.id}
              className="spark-block"
              data-met={index < evaluation.met ? 'true' : 'false'}
            >
              <span className="spark-block-fill" />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
