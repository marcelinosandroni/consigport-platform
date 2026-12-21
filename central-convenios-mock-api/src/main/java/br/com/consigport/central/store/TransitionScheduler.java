package br.com.consigport.central.store;

import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.domain.Operation;
import br.com.consigport.central.domain.RequestLogEntry;
import jakarta.annotation.PreDestroy;
import java.time.Instant;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * Agenda o processamento assíncrono de uma operação de portabilidade.
 *
 * <p>A operação nasce {@code PENDENTE}. O {@link ProcessingPlanner} decide quanto tempo a
 * Central leva e quantas falhas transitórias acontecem antes do estado terminal; o
 * escalonador só executa esse plano, uma tentativa por vez.
 *
 * <p>O processamento é realista de propósito: entre 4 e 60 segundos, com chance de falhar
 * no meio e reprocessar. Cada reprocessagem entra no log de requisições do painel, então o
 * operador consegue ver a tentativa que falhou e a que concluiu.
 */
@Component
public class TransitionScheduler {

  private final InMemoryCentralStore store;
  private final ProcessingPlanner planner;
  private final RequestLogStore log;
  private final ScheduledExecutorService executor =
      Executors.newSingleThreadScheduledExecutor(
          runnable -> {
            Thread thread = new Thread(runnable, "mock-transition");
            thread.setDaemon(true);
            return thread;
          });

  /** Construtor de produção: planejador aleatório e log de reprocessagens. */
  @Autowired
  public TransitionScheduler(
      InMemoryCentralStore store, ProcessingPlanner planner, RequestLogStore log) {
    this.store = store;
    this.planner = planner;
    this.log = log;
  }

  /**
   * Construtor legado: atraso do console de caos, sem falhas transitórias.
   *
   * <p>Mantido para os testes que exercitam apenas a transição terminal com um atraso
   * determinístico — é o comportamento anterior ao processamento aleatório.
   */
  public TransitionScheduler(InMemoryCentralStore store, ChaosPolicy chaos) {
    this.store = store;
    this.planner =
        operacao -> new ProcessingPlan(Math.max(0L, chaos.confirmationDelayMillis()), 0, 0L);
    this.log = null;
  }

  /** Agenda a transição terminal da operação aceita. */
  public void agendar(Operation operacao) {
    ProcessingPlan plano = planner.planFor(operacao);
    agendarTentativa(operacao, plano, 1, plano.transientFailures());
  }

  private void agendarTentativa(
      Operation operacao, ProcessingPlan plano, int tentativa, int falhasRestantes) {
    long espera = tentativa == 1 ? plano.initialDelayMs() : plano.retryDelayMs();
    executor.schedule(
        () -> executar(operacao, plano, tentativa, falhasRestantes), espera, TimeUnit.MILLISECONDS);
  }

  private void executar(
      Operation operacao, ProcessingPlan plano, int tentativa, int falhasRestantes) {
    if (falhasRestantes > 0) {
      registrarFalhaTransitoria(operacao, tentativa, plano.retryDelayMs());
      agendarTentativa(operacao, plano, tentativa + 1, falhasRestantes - 1);
      return;
    }
    store.concluir(operacao);
  }

  /**
   * Registra a falha transitória no log do painel.
   *
   * <p>O caminho termina em {@code (reprocessamento N)} para o operador distinguir a
   * tentativa que falhou da requisição HTTP real. O status 503 é o que a Central devolve
   * numa falha temporária de processamento.
   */
  private void registrarFalhaTransitoria(Operation operacao, int tentativa, long esperaMs) {
    if (log == null) {
      return;
    }
    log.record(
        new RequestLogEntry(
            Instant.now().toString(),
            "POST",
            "/operacoes-portabilidade/" + operacao.protocolo() + " (reprocessamento " + tentativa + ")",
            503,
            esperaMs,
            "scheduler"));
  }

  @PreDestroy
  void encerrar() {
    executor.shutdownNow();
  }
}
