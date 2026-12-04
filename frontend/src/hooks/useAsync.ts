import { useCallback, useEffect, useEffectEvent, useState } from 'react';

export interface AsyncState<T> {
  data: T | null;
  error: Error | null;
  loading: boolean;
  /** Busca de novo (ex.: depois de salvar um registro). */
  reload: () => void;
}

interface Result<T> {
  key: string | null;
  data: T | null;
  error: Error | null;
}

/**
 * Hook próprio e genérico: executa uma função assíncrona quando as dependências mudam,
 * controla carregamento/erro e cancela a requisição anterior (AbortController).
 * Enquanto carrega a página seguinte, mantém os dados anteriores na tela.
 */
export function useAsync<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  deps: readonly unknown[],
): AsyncState<T> {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Result<T>>({ key: null, data: null, error: null });
  const key = `${JSON.stringify(deps)}#${version}`;
  const run = useEffectEvent((signal: AbortSignal) => fn(signal));

  useEffect(() => {
    const controller = new AbortController();
    run(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data, error: null });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const error = err instanceof Error ? err : new Error('Erro inesperado.');
        setResult((prev) => ({ key, data: prev.data, error }));
      });
    return () => controller.abort();
  }, [key]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return {
    data: result.data,
    error: result.key === key ? result.error : null,
    loading: result.key !== key,
    reload,
  };
}
