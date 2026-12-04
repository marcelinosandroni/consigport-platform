package br.com.consigport.central.store;

import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.domain.Operation;
import jakarta.annotation.PreDestroy;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.springframework.stereotype.Component;

/**
 * Schedules the asynchronous confirmation of a portability operation.
 *
 * <p>After the confirmation delay the operation leaves {@code PENDENTE} and becomes
 * {@code CONFIRMADA} or {@code REJEITADA}. The delay is the one of the chaos console
 * (slider 2–10 s), which replaces the fixed {@code mock.confirmation-delay-ms} of the
 * application; the executor is a single daemon thread, so the mock stays lightweight and
 * does not block shutdown.
 */
@Component
public class TransitionScheduler {

  private final InMemoryCentralStore store;
  private final ChaosPolicy chaos;
  private final ScheduledExecutorService executor =
      Executors.newSingleThreadScheduledExecutor(
          runnable -> {
            Thread thread = new Thread(runnable, "mock-transition");
            thread.setDaemon(true);
            return thread;
          });

  public TransitionScheduler(InMemoryCentralStore store, ChaosPolicy chaos) {
    this.store = store;
    this.chaos = chaos;
  }

  /** Schedules the terminal transition of an accepted operation. */
  public void agendar(Operation operacao) {
    executor.schedule(() -> store.concluir(operacao), chaos.confirmationDelayMillis(), TimeUnit.MILLISECONDS);
  }

  @PreDestroy
  void encerrar() {
    executor.shutdownNow();
  }
}
