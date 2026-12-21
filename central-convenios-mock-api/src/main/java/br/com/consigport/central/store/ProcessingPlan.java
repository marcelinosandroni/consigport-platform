package br.com.consigport.central.store;

/**
 * O plano de processamento de uma operação aceita pela Central.
 *
 * <p>A operação não vira terminal no mesmo instante: a Central "processa" por um tempo
 * aleatório e pode falhar de forma transitória antes de concluir. O plano é imutável e
 * descreve exatamente esse caminho — quanto esperar antes da primeira tentativa, quantas
 * falhas transitórias acontecem e o intervalo entre as reprocessagens.
 *
 * @param initialDelayMs tempo até a primeira tentativa, em milissegundos
 * @param transientFailures quantas falhas transitórias acontecem antes da tentativa final
 * @param retryDelayMs intervalo entre uma tentativa e a reprocessagem seguinte
 */
public record ProcessingPlan(long initialDelayMs, int transientFailures, long retryDelayMs) {

  public ProcessingPlan {
    if (initialDelayMs < 0) {
      throw new IllegalArgumentException("initialDelayMs não pode ser negativo");
    }
    if (transientFailures < 0) {
      throw new IllegalArgumentException("transientFailures não pode ser negativo");
    }
    if (retryDelayMs < 0) {
      throw new IllegalArgumentException("retryDelayMs não pode ser negativo");
    }
  }

  /** Duração total do processamento, contando as reprocessagens. */
  public long totalMillis() {
    return initialDelayMs + (long) transientFailures * retryDelayMs;
  }
}
