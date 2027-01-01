import React, { useEffect, useRef, useState } from 'react';

interface FastBufferedInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  value: string;
  onCommit: (nextValue: string) => void;
  onEnterCommit?: (nextValue: string) => void;
  debounceMs?: number;
}

export const FastBufferedInput: React.FC<FastBufferedInputProps> = React.memo(
  ({ value, onCommit, onEnterCommit, debounceMs = 180, onBlur, onFocus, onKeyDown, ...rest }) => {
    const [localVal, setLocalVal] = useState<string>(value ?? '');
    const focusedRef = useRef<boolean>(false);
    const timerRef = useRef<number | null>(null);
    const latestValRef = useRef<string>(value ?? '');

    useEffect(() => {
      if (!focusedRef.current) {
        const next = value ?? '';
        setLocalVal(next);
        latestValRef.current = next;
      }
    }, [value]);

    useEffect(() => {
      return () => {
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
        }
      };
    }, []);

    const flush = (valToFlush: string) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      onCommit(valToFlush);
    };

    return (
      <input
        {...rest}
        value={localVal}
        onFocus={(e) => {
          focusedRef.current = true;
          onFocus?.(e);
        }}
        onChange={(e) => {
          const next = e.target.value;
          setLocalVal(next);
          latestValRef.current = next;
          if (timerRef.current !== null) window.clearTimeout(timerRef.current);
          timerRef.current = window.setTimeout(() => {
            timerRef.current = null;
            onCommit(latestValRef.current);
          }, debounceMs);
        }}
        onBlur={(e) => {
          focusedRef.current = false;
          flush(latestValRef.current);
          onBlur?.(e);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onEnterCommit) {
            e.preventDefault();
            flush(latestValRef.current);
            onEnterCommit(latestValRef.current);
          }
          onKeyDown?.(e);
        }}
      />
    );
  }
);
FastBufferedInput.displayName = 'FastBufferedInput';
