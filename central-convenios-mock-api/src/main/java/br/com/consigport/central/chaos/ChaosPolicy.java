package br.com.consigport.central.chaos;

import br.com.consigport.central.api.CentralException;
import java.util.SortedMap;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/**
 * Deterministic chaos of the mock, as defined in {@code SDD/ARCHITECTURE.md}.
 *
 * <p>There is no randomness: the {@code -TIMEOUT} suffix sleeps on the first two status
 * reads of each operation and the headers {@code X-Mock-Delay-Ms} and
 * {@code X-Mock-Force-Error} affect only the request that carries them.
 *
 * <p>The chaos console of the Payroll Hub panel lives on top of this same policy: its five
 * toggles are persistent state of the mock (they die with the process) and are applied to
 * every business request, replacing the hand-written {@code X-Mock-*} hacks of the demos.
 */
@Component
public class ChaosPolicy {

  public static final int DELAY_MIN_SECONDS = 2;
  public static final int DELAY_MAX_SECONDS = 10;

  private final long timeoutDelayMs;
  private final int defaultConfirmationDelaySeconds;
  private final ConcurrentMap<String, AtomicInteger> leituras = new ConcurrentHashMap<>();

  /* Estado persistente do console de caos. Todos desligados por padrão. */
  private volatile boolean agendaForceError;
  private volatile boolean statusForceTimeout;
  private volatile boolean rejectByMargin;
  private volatile int confirmationDelaySeconds;
  private volatile boolean sleeping;

  public ChaosPolicy(
      @Value("${mock.timeout-delay-ms:6000}") long timeoutDelayMs,
      @Value("${mock.confirmation-delay-ms:2000}") long confirmationDelayMs) {
    this.timeoutDelayMs = timeoutDelayMs;
    // O delay padrão do console espelha o delay de confirmação do mock (2 s em
    // produção/development). Testes que baixam essa propriedade para 50 ms transitam
    // imediatamente: o piso interno é zero, o piso do operador é 2 s.
    this.defaultConfirmationDelaySeconds = (int) Math.max(0L, confirmationDelayMs / 1000L);
    this.confirmationDelaySeconds = this.defaultConfirmationDelaySeconds;
  }

  /** Snapshot do estado atual dos toggles, para o front do painel. */
  public ChaosSnapshot estado() {
    return new ChaosSnapshot(
        agendaForceError, statusForceTimeout, rejectByMargin, confirmationDelaySeconds, sleeping);
  }

  /**
   * Aplica os toggles do console. {@code confirmationDelaySeconds} deve estar em
   * {@code [2, 10]}; qualquer outro valor é recusado com {@code 400} e o valor anterior
   * permanece aplicado — o console nunca aperta silenciosamente.
   */
  public synchronized void aplicar(ChaosRequest request) {
    if (request.confirmationDelaySeconds() < DELAY_MIN_SECONDS
        || request.confirmationDelaySeconds() > DELAY_MAX_SECONDS) {
      throw new CentralException(
          HttpStatus.BAD_REQUEST,
          "REQUISICAO_INVALIDA",
          "O campo confirmationDelaySeconds deve estar entre 2 e 10 segundos.");
    }
    this.agendaForceError = request.agendaForceError();
    this.statusForceTimeout = request.statusForceTimeout();
    this.rejectByMargin = request.rejectByMargin();
    this.confirmationDelaySeconds = request.confirmationDelaySeconds();
    this.sleeping = request.sleeping();
  }

  /** Desliga todos os toggles e restaura o delay padrão; usado pelo "limpar tudo" do console. */
  public synchronized void limpar() {
    this.agendaForceError = false;
    this.statusForceTimeout = false;
    this.rejectByMargin = false;
    this.sleeping = false;
    this.confirmationDelaySeconds = this.defaultConfirmationDelaySeconds;
  }

  /** Delay de confirmação (ms) que o escalonador usa no lugar do fixo da aplicação. */
  /**
   * Se o operador fixou um atraso no console.
   *
   * <p>Quando fixa, o processamento deixa de ser aleatório: o console é uma ferramenta de
   * inspeção e o atraso pedido vale como pedido.
   */
  public boolean delayIsOverridden() {
    return confirmationDelaySeconds != defaultConfirmationDelaySeconds;
  }

  public long confirmationDelayMillis() {
    return confirmationDelaySeconds * 1000L;
  }

  public boolean agendaForceError() {
    return agendaForceError;
  }

  public boolean statusForceTimeout() {
    return statusForceTimeout;
  }

  public boolean rejectByMargin() {
    return rejectByMargin;
  }

  public boolean sleeping() {
    return sleeping;
  }

  /**
   * Sleeps for the {@code X-Mock-Delay-Ms} header, when present and valid.
   *
   * <p>The delay belongs to a single response; it is never persisted.
   */
  public void aplicarAtraso(String headerDelayMs) {
    long delay = parse(headerDelayMs);
    if (delay > 0) {
      dormir(delay);
    }
  }

  /**
   * Rejects the request with the status of the {@code X-Mock-Force-Error} header.
   *
   * <p>Only {@code 500}, {@code 502} and {@code 503} are honoured, matching the enum of
   * the contract; any other value is ignored.
   */
  public void aplicarErroForcado(String headerForceError) {
    long status = parse(headerForceError);
    if (status != 500 && status != 502 && status != 503) {
      return;
    }
    throw new CentralException(
        HttpStatus.valueOf((int) status), "ERRO_FORCADO", "Erro forçado pelo mock.");
  }

  /**
   * Sleeps on the first two status reads of an operation whose beneficiary ends in
   * {@code -TIMEOUT}; the third read and the following ones answer normally.
   */
  public void aplicarTimeoutDeterministico(String protocolo, String beneficiarioId) {
    if (beneficiarioId == null || !beneficiarioId.endsWith("-TIMEOUT")) {
      return;
    }
    int leitura =
        leituras.computeIfAbsent(protocolo, chave -> new AtomicInteger()).incrementAndGet();
    if (leitura <= 2) {
      dormir(timeoutDelayMs);
    }
  }

  /** Clears the per-operation read counters; called by the administrative reset. */
  public void reset() {
    leituras.clear();
    limpar();
  }

  /** Returns the per-operation read counters, sorted for the deterministic snapshot. */
  public SortedMap<String, Integer> contadores() {
    SortedMap<String, Integer> copia = new TreeMap<>();
    leituras.forEach((protocolo, contador) -> copia.put(protocolo, contador.get()));
    return copia;
  }

  private static long parse(String value) {
    if (value == null || value.isBlank()) {
      return -1;
    }
    try {
      return Long.parseLong(value.trim());
    } catch (NumberFormatException exception) {
      return -1;
    }
  }

  public static void dormir(long millis) {
    try {
      Thread.sleep(millis);
    } catch (InterruptedException exception) {
      Thread.currentThread().interrupt();
    }
  }

  /** Requisição de aplicação dos toggles do console de caos. */
  public record ChaosRequest(
      boolean agendaForceError,
      boolean statusForceTimeout,
      boolean rejectByMargin,
      int confirmationDelaySeconds,
      boolean sleeping) {}

  /** Snapshot aplicável dos toggles, devolvido pelo front e persistido no mock. */
  public record ChaosSnapshot(
      boolean agendaForceError,
      boolean statusForceTimeout,
      boolean rejectByMargin,
      int confirmationDelaySeconds,
      boolean sleeping) {}
}
