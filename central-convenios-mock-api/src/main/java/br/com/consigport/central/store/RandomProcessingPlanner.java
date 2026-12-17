package br.com.consigport.central.store;

import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.domain.Operation;
import java.util.SplittableRandom;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Plano de processamento aleatório da Central simulada.
 *
 * <p>Uma Central real não confirma no mesmo segundo: o processamento leva de segundos a
 * minutos, e às vezes falha no meio do caminho e reprocessa. Este planejador reproduz
 * isso com dois sorteios independentes:
 *
 * <ul>
 *   <li><b>tempo</b> — uniforme entre {@code min} e {@code max} (padrão 4 s a 60 s);
 *   <li><b>falhas transitórias</b> — com probabilidade {@code error-rate} a operação falha
 *       uma ou duas vezes antes de concluir, e cada falha antecipa uma reprocessagem.
 * </ul>
 *
 * <p>O sorteio é feito no momento em que a operação é aceita, então o caminho dela é
 * estável: acompanhar o status não muda o plano.
 */
@Component
public class RandomProcessingPlanner implements ProcessingPlanner {

  /** Piso do tempo de processamento: 4 segundos. */
  public static final long MIN_DELAY_MS = 4_000;
  /** Teto do tempo de processamento: 60 segundos. */
  public static final long MAX_DELAY_MS = 60_000;
  /** Teto de reprocessagens por operação. */
  public static final int MAX_TRANSIENT_FAILURES = 2;

  private final long minDelayMs;
  private final long maxDelayMs;
  private final long retryMinMs;
  private final long retryMaxMs;
  private final double errorRate;
  private final SplittableRandom random;

  /** Console de caos: quando o operador fixa um atraso, ele manda. */
  private final ChaosPolicy chaos;

  /** Construtor do Spring: lê os limites das propriedades {@code mock.processing.*}. */
  @Autowired
  public RandomProcessingPlanner(
      @Value("${mock.processing.min-ms:4000}") long minDelayMs,
      @Value("${mock.processing.max-ms:60000}") long maxDelayMs,
      @Value("${mock.processing.retry-min-ms:2000}") long retryMinMs,
      @Value("${mock.processing.retry-max-ms:8000}") long retryMaxMs,
      @Value("${mock.processing.error-rate:0.25}") double errorRate,
      ChaosPolicy chaos) {
    this(minDelayMs, maxDelayMs, retryMinMs, retryMaxMs, errorRate, new SplittableRandom(), chaos);
  }

  /** Construtor determinístico, para teste: a mesma semente devolve o mesmo plano. */
  public RandomProcessingPlanner(
      long minDelayMs,
      long maxDelayMs,
      long retryMinMs,
      long retryMaxMs,
      double errorRate,
      SplittableRandom random,
      ChaosPolicy chaos) {
    this.minDelayMs = Math.max(0L, Math.min(minDelayMs, maxDelayMs));
    this.maxDelayMs = Math.max(this.minDelayMs, maxDelayMs);
    this.retryMinMs = Math.max(0L, Math.min(retryMinMs, retryMaxMs));
    this.retryMaxMs = Math.max(this.retryMinMs, retryMaxMs);
    this.errorRate = Math.max(0d, Math.min(1d, errorRate));
    this.random = random;
    this.chaos = chaos;
  }

  @Override
  public ProcessingPlan planFor(Operation operacao) {
    if (chaos != null && chaos.delayIsOverridden()) {
      return new ProcessingPlan(Math.max(0L, chaos.confirmationDelayMillis()), 0, 0L);
    }

    long delay = between(minDelayMs, maxDelayMs);
    long retryDelay = between(retryMinMs, retryMaxMs);

    int falhas = 0;
    if (random.nextDouble() < errorRate) {
      falhas = 1;
      // Uma segunda falha é menos provável: quem já falhou uma vez costuma passar na
      // reprocessagem seguinte.
      if (random.nextDouble() < 0.3d) {
        falhas = 2;
      }
    }

    return new ProcessingPlan(delay, Math.min(falhas, MAX_TRANSIENT_FAILURES), retryDelay);
  }

  private long between(long min, long max) {
    if (max <= min) {
      return min;
    }
    return min + (long) (random.nextDouble() * (max - min));
  }
}
