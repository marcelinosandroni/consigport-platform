import { useCallback, useEffect, useState } from "react";

/**
 * Lê um recurso da API do painel com atualização ao vivo:
 * SSE em /_panel/stream (canal = nome do evento) com fallback de polling
 * de 5 s. Quando `pausado` está verdadeiro, a exibição congela (a captura
 * do mock continua) e ao retomar é feita uma leitura imediata, mostrando
 * as linhas perdidas (FR-15, AC-04.3).
 * Retorna [dados, recarregar].
 */
export function useLive<T>(
  canal: string,
  buscar: () => Promise<T>,
  intervalo = 5000,
  pausado = false,
): [T | null, () => void] {
  const [dados, setDados] = useState<T | null>(null);
  const recarregar = useCallback(() => {
    buscar().then(setDados).catch(() => {
      // falhas de rede são silenciosas: o último dado continua na tela
    });
  }, [buscar]);

  useEffect(() => {
    let fonte: EventSource | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    let ativo = true;

    const ligarSSE = () => {
      if (typeof EventSource === "undefined" || !ativo) return;
      fonte = new EventSource("/_panel/stream");
      fonte.onmessage = (ev: MessageEvent) => {
        if (!ativo || ev.type !== canal || pausado) return;
        try {
          setDados(JSON.parse(ev.data));
        } catch {
          // ignora payload mal-formado
        }
      };
      fonte.onerror = () => {
        fonte?.close();
        fonte = null;
        timer = setInterval(recarregar, intervalo);
      };
    };

    if (!pausado) recarregar();
    ligarSSE();

    return () => {
      ativo = false;
      fonte?.close();
      if (timer) clearInterval(timer);
    };
  }, [canal, recarregar, intervalo, pausado]);

  return [dados, recarregar];
}
