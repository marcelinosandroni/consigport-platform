package br.com.consigport.central.store;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.consigport.central.domain.Operation;
import br.com.consigport.central.domain.OperationStatus;
import java.time.Instant;
import java.util.List;
import java.util.SplittableRandom;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Cobre o planejador aleatório: o tempo de processamento respeita a janela de 4 a 60
 * segundos, as falhas transitórias ficam dentro do teto e a mesma semente devolve o mesmo
 * plano.
 */
class RandomProcessingPlannerTests {

  private static final Operation OPERACAO =
      new Operation("PRT-1", "BEN-001", List.of("PAR-001"), OperationStatus.PENDENTE, null, Instant.now());

  private static RandomProcessingPlanner planner(double errorRate, long seed) {
    return new RandomProcessingPlanner(
        RandomProcessingPlanner.MIN_DELAY_MS,
        RandomProcessingPlanner.MAX_DELAY_MS,
        2_000L,
        8_000L,
        errorRate,
        new SplittableRandom(seed),
        null);
  }

  @Test
  @DisplayName("O tempo de processamento fica entre 4 e 60 segundos")
  void tempoDentroDaJanela() {
    RandomProcessingPlanner planner = planner(0d, 42L);

    for (int i = 0; i < 500; i++) {
      ProcessingPlan plano = planner.planFor(OPERACAO);

      assertThat(plano.initialDelayMs()).isBetween(4_000L, 60_000L);
      assertThat(plano.transientFailures()).isZero();
    }
  }

  @Test
  @DisplayName("O atraso usa a janela inteira, não só o piso")
  void usaAJanelaInteira() {
    RandomProcessingPlanner planner = planner(0d, 7L);

    long menor = Long.MAX_VALUE;
    long maior = Long.MIN_VALUE;
    for (int i = 0; i < 500; i++) {
      long delay = planner.planFor(OPERACAO).initialDelayMs();
      menor = Math.min(menor, delay);
      maior = Math.max(maior, delay);
    }

    assertThat(menor).isLessThan(10_000L);
    assertThat(maior).isGreaterThan(50_000L);
  }

  @Test
  @DisplayName("Com taxa de erro alta a operação reprocessa, mas nunca acima do teto")
  void falhasLimitadasAoTeto() {
    RandomProcessingPlanner planner = planner(1d, 11L);

    for (int i = 0; i < 200; i++) {
      ProcessingPlan plano = planner.planFor(OPERACAO);

      assertThat(plano.transientFailures()).isBetween(1, RandomProcessingPlanner.MAX_TRANSIENT_FAILURES);
      assertThat(plano.retryDelayMs()).isBetween(2_000L, 8_000L);
    }
  }

  @Test
  @DisplayName("A mesma semente devolve o mesmo plano")
  void determinismoComSemente() {
    ProcessingPlan primeiro = planner(0.5d, 99L).planFor(OPERACAO);
    ProcessingPlan segundo = planner(0.5d, 99L).planFor(OPERACAO);

    assertThat(segundo).isEqualTo(primeiro);
  }

  @Test
  @DisplayName("O total do plano soma o atraso inicial e as reprocessagens")
  void totalDoPlano() {
    ProcessingPlan plano = new ProcessingPlan(10_000L, 2, 3_000L);

    assertThat(plano.totalMillis()).isEqualTo(16_000L);
  }
}
