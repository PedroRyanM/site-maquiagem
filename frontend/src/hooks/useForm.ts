import { type FormEvent, useCallback, useState } from 'react';
import type { z } from 'zod';

import { ApiError } from '../services/http';

type Errors<T> = Partial<Record<keyof T | 'form', string>>;

/**
 * Hook próprio de formulário com validação Zod (as mesmas regras do back-end).
 * - valida no envio e mostra a mensagem embaixo de cada campo;
 * - ao corrigir um campo, a mensagem dele some;
 * - erros 400 da API (por campo) também aparecem no campo certo.
 */
export function useForm<S extends z.ZodObject>(schema: S, initial: z.input<S>) {
  type Values = z.input<S>;
  const [values, setValues] = useState<Values>(initial);
  const [errors, setErrors] = useState<Errors<Values>>({});
  const [submitting, setSubmitting] = useState(false);

  const setField = useCallback(<K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  }, []);

  const handleSubmit = useCallback(
    (onValid: (data: z.output<S>) => Promise<void> | void) => async (event?: FormEvent) => {
      event?.preventDefault();
      const parsed = schema.safeParse(values);
      if (!parsed.success) {
        const next: Errors<Values> = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? 'form') as keyof Values;
          next[key] ??= issue.message;
        }
        setErrors(next);
        return;
      }
      setSubmitting(true);
      try {
        await onValid(parsed.data);
      } catch (error) {
        if (error instanceof ApiError) {
          const fieldErrors = error.fieldMap();
          const next: Errors<Values> = {};
          for (const [path, message] of Object.entries(fieldErrors)) {
            next[path.split('.')[0] as keyof Values] ??= message;
          }
          next.form = error.message;
          setErrors(next);
        } else {
          setErrors({ form: 'Algo deu errado. Tente de novo.' } as Errors<Values>);
        }
      } finally {
        setSubmitting(false);
      }
    },
    [schema, values],
  );

  const reset = useCallback((next: Values) => {
    setValues(next);
    setErrors({});
  }, []);

  return { values, errors, setField, handleSubmit, submitting, reset, setValues };
}
