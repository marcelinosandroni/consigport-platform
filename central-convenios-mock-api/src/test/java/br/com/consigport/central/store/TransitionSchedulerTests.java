package br.com.consigport.central.store;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.domain.Operation;
import br.com.consigport.central.domain.OperationStatus;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Cobre o escalonador da transição assíncrona: depois do atraso do console de caos a
 * operação deixa {@code PENDENTE} e a conclusão é enxergada pelo store.
 */
class TransitionSchedulerTests {

  private ChaosPolicy chaos;
  private InMemoryCentralStore store;

  @BeforeEach
  void novoStore() {
    chaos = new ChaosPolicy(6000L, 50L);
    store = new InMemoryCentralStore(new IdempotencyRegistry(), chaos);
  }

  @Test
  @DisplayName("A operação é concluída depois do atraso configurado")
  void operacaoConcluidaPeloEscalonador() throws Exception {
    TransitionScheduler scheduler = new TransitionScheduler(store, chaos);
    Operation operacao =
        store.criarOperacao("BEN-001", List.of("PAR-001"), Instant.now());

    scheduler.agendar(operacao);

    for (int tentativa = 0; tentativa < 80; tentativa++) {
      if (store.operacao(operacao.protocolo()).orElseThrow().status() != OperationStatus.PENDENTE) {
        break;
      }
      Thread.sleep(25);
    }

    assertThat(store.operacao(operacao.protocolo()).orElseThrow().status())
        .isEqualTo(OperationStatus.CONFIRMADA);

    scheduler.encerrar();
  }

  @Test
  @DisplayName("Uma falha transitória reprocessa e conclui, deixando rastro no log")
  void reprocessaDepoisDeFalhar() throws Exception {
    RequestLogStore log = new RequestLogStore();
    ProcessingPlanner comFalha = operacao -> new ProcessingPlan(10L, 1, 10L);
    TransitionScheduler scheduler = new TransitionScheduler(store, comFalha, log);
    Operation operacao = store.criarOperacao("BEN-001", List.of("PAR-001"), Instant.now());

    scheduler.agendar(operacao);

    for (int tentativa = 0; tentativa < 120; tentativa++) {
      if (store.operacao(operacao.protocolo()).orElseThrow().status() != OperationStatus.PENDENTE) {
        break;
      }
      Thread.sleep(10);
    }

    assertThat(store.operacao(operacao.protocolo()).orElseThrow().status())
        .isEqualTo(OperationStatus.CONFIRMADA);
    assertThat(log.findAll(null, null, null, null))
        .anyMatch(entrada -> entrada.path().contains("reprocessamento 1"));

    scheduler.encerrar();
  }
}
