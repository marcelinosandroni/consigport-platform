package br.com.consigport.central.store;

import br.com.consigport.central.domain.Authorization;
import br.com.consigport.central.domain.Beneficiario;
import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.chaos.ChaosState;
import br.com.consigport.central.domain.Convenio;
import br.com.consigport.central.domain.Installment;
import br.com.consigport.central.domain.Operation;
import br.com.consigport.central.domain.OperationStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.stereotype.Component;

/**
 * Deterministic, restartable state of the simulated Central plus the read-only surfaces
 * the Payroll Hub panel consumes (§7 of the panel spec).
 *
 * <p>Everything lives in memory: {@link ConcurrentHashMap}s, a bounded ring buffer of
 * latency samples, per-minute request counters and a bounded events deque. Nothing
 * survives a restart; {@link #reset()} restores the fixtures and zeroes the counters,
 * which is what the admin endpoints and the integration tests rely on.
 */
@Component
public class InMemoryCentralStore {

  private static final DateTimeFormatter DIA = DateTimeFormatter.ofPattern("yyyyMMdd");
  private static final DateTimeFormatter MINUTO = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm");
  private static final BigDecimal LIMITE_MARGEM = new BigDecimal("5000.00");
  private static final String MOTIVO_MARGEM = "MARGEM_CONSIGNADA_INSUFICIENTE";
  private static final int LIMITE_AMOSTRAS_LATENCIA = 500;
  private static final int LIMITE_EVENTOS = 100;
  private static final int SEGUNDOS_POLL_ATIVO = 30;
  private static final int MINUTOS_JANELA = 15;

  private final ConcurrentMap<String, List<Installment>> agenda = new ConcurrentHashMap<>();
  private final ConcurrentMap<String, Beneficiario> beneficiarios = new ConcurrentHashMap<>();
  private final ConcurrentMap<String, Convenio> convenios = new ConcurrentHashMap<>();
  private final ConcurrentMap<String, Authorization> autorizacoes = new ConcurrentHashMap<>();
  private final ConcurrentMap<String, String> autorizacaoPorChave = new ConcurrentHashMap<>();
  private final ConcurrentMap<String, Operation> operacoes = new ConcurrentHashMap<>();
  private final AtomicLong sequenciaAutorizacao = new AtomicLong();
  private final AtomicLong sequenciaOperacao = new AtomicLong();
  private final IdempotencyRegistry idempotencia;
  private final ChaosPolicy chaos;
  private final ChaosState chaosState;

  /** Per-minute request counters of the last hours (keyed `yyyy-MM-dd'T'HH:mm`). */
  private final ConcurrentMap<String, Long> requisicoesPorMinuto = new ConcurrentHashMap<>();
  /** Bounded ring buffer of latency samples, in milliseconds. */
  private final long[] latencias = new long[LIMITE_AMOSTRAS_LATENCIA];
  private int cursorLatencia;
  private int amostrasLatencia;
  private final AtomicLong totalRequisicoes = new AtomicLong();
  private final AtomicLong totalErros = new AtomicLong();

  /** Last status read of each operation protocol (drives the active-polls counter). */
  private final ConcurrentMap<String, Instant> ultimaLeituraDeStatus = new ConcurrentHashMap<>();

  /** Bounded, newest-first event deque. */
  private final Deque<Evento> eventos = new ArrayDeque<>();

  public InMemoryCentralStore(
      IdempotencyRegistry idempotencia, ChaosPolicy chaos, ChaosState chaosState) {
    this.idempotencia = idempotencia;
    this.chaos = chaos;
    this.chaosState = chaosState;
    reset();
  }

  /** Restores the fixtures and clears every operation, counter and idempotency key. */
  public synchronized void reset() {
    reset("test");
  }

  /**
   * Restores the fixtures and clears every operation, counter and idempotency key,
   * recording a {@code SYSTEM_RESET} event in the panel feed.
   */
  public synchronized void reset(String ator) {
    agenda.clear();
    beneficiarios.clear();
    convenios.clear();
    idempotencia.clear();
    chaos.reset();
    chaosState.reset();
    autorizacoes.clear();
    autorizacaoPorChave.clear();
    operacoes.clear();
    ultimaLeituraDeStatus.clear();
    sequenciaAutorizacao.set(0);
    sequenciaOperacao.set(0);
    requisicoesPorMinuto.clear();
    cursorLatencia = 0;
    amostrasLatencia = 0;
    totalRequisicoes.set(0);
    totalErros.set(0);
    eventos.clear();
    SeedData.fixtures().forEach((beneficiarioId, parcelas) -> agenda.put(beneficiarioId, parcelas));
    SeedData.beneficiarios().forEach((id, beneficiario) -> beneficiarios.put(id, beneficiario));
    SeedData.convenios().forEach((id, convenio) -> convenios.put(id, convenio));
    registrarEvento("SYSTEM_RESET", ator, "Fixtures restauradas e contadores zerados.");
  }

  /** Returns the agenda of a beneficiary, or an empty list when it is unknown. */
  public List<Installment> agendaDe(String beneficiarioId) {
    return agenda.getOrDefault(beneficiarioId, List.of());
  }

  /** Tells whether the beneficiary has fixtures registered. */
  public boolean possuiBeneficiario(String beneficiarioId) {
    return agenda.containsKey(beneficiarioId);
  }

  /** Returns the beneficiary registry, or an empty map when it is unknown. */
  public Map<String, Beneficiario> beneficiarios() {
    return Map.copyOf(beneficiarios);
  }

  /** Returns the agreement registry. */
  public Map<String, Convenio> convenios() {
    return Map.copyOf(convenios);
  }

  /** Records an opt-in so the agenda of the beneficiary can be consulted. */
  public void registrarAutorizacao(Authorization authorization) {
    autorizacoes.put(authorization.autorizacaoId(), authorization);
    autorizacaoPorChave.put(chave(authorization.beneficiarioId(), authorization.convenioId()),
        authorization.autorizacaoId());
  }

  /** Tells whether the beneficiary has at least one opt-in registered. */
  public boolean possuiAutorizacao(String beneficiarioId) {
    return autorizacoes.values().stream()
        .anyMatch(autorizacao -> autorizacao.beneficiarioId().equals(beneficiarioId));
  }

  /**
   * Registers the opt-in of a beneficiary for an agreement, or returns the existing one.
   *
   * <p>BR-02: the pair {@code (beneficiarioId, convenioId)} is unique, so repeating the
   * request yields the same authorization instead of creating a duplicate.
   */
  public synchronized RegistroAutorizacao autorizar(
      String beneficiarioId, String convenioId, Instant criadaEm) {
    String existenteId = autorizacaoPorChave.get(chave(beneficiarioId, convenioId));
    if (existenteId != null) {
      return new RegistroAutorizacao(autorizacoes.get(existenteId), false);
    }

    String dia = DIA.format(criadaEm.atZone(ZoneOffset.UTC));
    String autorizacaoId =
        "AUT-%s-%04d".formatted(dia, sequenciaAutorizacao.incrementAndGet());
    Authorization nova =
        new Authorization(autorizacaoId, beneficiarioId, convenioId, criadaEm);
    autorizacoes.put(autorizacaoId, nova);
    autorizacaoPorChave.put(chave(beneficiarioId, convenioId), autorizacaoId);
    return new RegistroAutorizacao(nova, true);
  }

  private static String chave(String beneficiarioId, String convenioId) {
    return beneficiarioId + '\u0000' + convenioId;
  }

  /** Outcome of an opt-in request: the authorization and whether it was just created. */
  public record RegistroAutorizacao(Authorization autorizacao, boolean criada) {}

  /**
   * Accepts a portability operation with a fresh protocol and the {@code PENDENTE} status.
   *
   * <p>The protocol follows the contract pattern {@code PRT-yyyyMMdd-NNNN}; the sequence
   * is zeroed by {@link #reset()}.
   */
  public synchronized Operation criarOperacao(
      String beneficiarioId, List<String> parcelas, Instant criadaEm) {
    String dia = DIA.format(criadaEm.atZone(ZoneOffset.UTC));
    String protocolo = "PRT-%s-%04d".formatted(dia, sequenciaOperacao.incrementAndGet());
    Operation operacao =
        new Operation(
            protocolo,
            beneficiarioId,
            parcelas,
            OperationStatus.PENDENTE,
            null,
            criadaEm);
    operacoes.put(protocolo, operacao);
    return operacao;
  }

  /** Returns an operation by protocol, when it exists. */
  public Optional<Operation> operacao(String protocolo) {
    return Optional.ofNullable(operacoes.get(protocolo));
  }

  /**
   * Marks the moment a status read of a protocol finished, so the panel can count active
   * polls (operations read within the last {@code SEGUNDOS_POLL_ATIVO} seconds).
   */
  public void registrarLeituraDeStatus(String protocolo) {
    ultimaLeituraDeStatus.put(protocolo, Instant.now());
  }

  /**
   * Operations still {@code PENDENTE} whose last status read is younger than
   * {@code SEGUNDOS_POLL_ATIVO} seconds.
   */
  public int pollsAtivos() {
    Instant limite = Instant.now().minusSeconds(SEGUNDOS_POLL_ATIVO);
    return (int) operacoes.values().stream()
        .filter(operacao -> operacao.status() == OperationStatus.PENDENTE)
        .map(Operation::protocolo)
        .map(ultimaLeituraDeStatus::get)
        .filter(leitura -> leitura != null && !leitura.isBefore(limite))
        .count();
  }

  /**
   * Records a request received by the mock, for the panel's metrics (§8: `GET /_panel/metrics`).
   */
  public synchronized void registrarRequisicao(
      String metodo, String caminho, int status, long latencyMs, String origem) {
    String minuto = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MINUTES)
        .toString();
    requisicoesPorMinuto.merge(minuto, 1L, Long::sum);
    podarMinutos();
    totalRequisicoes.incrementAndGet();
    if (status >= 400) {
      totalErros.incrementAndGet();
    }
    amostrarLatencia(latencyMs);
  }

  private void amostrarLatencia(long latencyMs) {
    latencias[cursorLatencia] = latencyMs;
    cursorLatencia = (cursorLatencia + 1) % LIMITE_AMOSTRAS_LATENCIA;
    if (amostrasLatencia < LIMITE_AMOSTRAS_LATENCIA) {
      amostrasLatencia++;
    }
  }

  /** Keeps the per-minute map bounded: minutes older than 24 hours are dropped. */
  private void podarMinutos() {
    Instant corte = Instant.now().minusSeconds(24 * 60 * 60);
    requisicoesPorMinuto.keySet().removeIf(minuto -> {
      try {
        return Instant.parse(minuto + ":00Z").isBefore(corte);
      } catch (Exception exception) {
        return true;
      }
    });
  }

  /**
   * Metrics payload of {@code GET /_panel/metrics}: the last 15 minutes bucketed by
   * minute, latency percentiles with their sample size, active polls and totals.
   */
  public MetricasPainel metricas() {
    List<MetricaMinuto> porMinuto = new ArrayList<>();
    Instant agora = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MINUTES);
    long requisicoesHoje = 0;
    String hoje = Instant.now().atOffset(ZoneOffset.UTC).toLocalDate().toString();
    for (int i = MINUTOS_JANELA - 1; i >= 0; i--) {
      String chave = agora.minusSeconds(i * 60L).toString();
      long contagem = requisicoesPorMinuto.getOrDefault(chave, 0L);
      porMinuto.add(new MetricaMinuto(chave, contagem));
      if (chave.startsWith(hoje)) {
        requisicoesHoje += contagem;
      }
    }
    return new MetricasPainel(
        MINUTOS_JANELA,
        List.copyOf(porMinuto),
        latenciaPercentis(),
        pollsAtivos(),
        new TotaisPainel(totalRequisicoes.get(), totalErros.get(), requisicoesHoje));
  }

  private LatenciaPainel latenciaPercentis() {
    int n = amostrasLatencia;
    if (n == 0) {
      return new LatenciaPainel(null, null, 0);
    }
    long[] copia = new long[n];
    System.arraycopy(latencias, 0, copia, 0, n);
    java.util.Arrays.sort(copia);
    return new LatenciaPainel(
        percentil(copia, 50), percentil(copia, 95), n);
  }

  private static long percentil(long[] ordenada, int p) {
    int indice = (int) Math.ceil(p / 100.0 * ordenada.length) - 1;
    return ordenada[Math.max(0, Math.min(indice, ordenada.length - 1))];
  }

  /**
   * Appends an event to the panel's feed, newest first, capped at {@code LIMITE_EVENTOS}.
   */
  public void registrarEvento(String tipo, String ator, String detalhe) {
    Evento evento = new Evento(Instant.now(), tipo, ator, detalhe);
    synchronized (eventos) {
      eventos.addFirst(evento);
      while (eventos.size() > LIMITE_EVENTOS) {
        eventos.removeLast();
      }
    }
  }

  /** Last events of the panel feed, newest first. */
  public List<Evento> eventos() {
    synchronized (eventos) {
      return List.copyOf(eventos);
    }
  }

  /**
   * Returns the complete state for {@code GET /_admin/state}.
   *
   * <p>Keys are sorted so two resets produce byte-identical JSON, which the integration
   * test uses as its determinism proof.
   */
  public Map<String, Object> snapshot() {
    Map<String, Object> estado = new LinkedHashMap<>();
    estado.put("beneficiarios", new TreeMap<>(agenda));
    estado.put("autorizacoes", new TreeMap<>(autorizacoes));
    estado.put("operacoes", new TreeMap<>(operacoes));
    estado.put("contadores", Map.of("leiturasDeStatus", chaos.contadores()));
    return estado;
  }

  /**
   * Applies the terminal status to a previously accepted operation and records the
   * transition in the panel's event feed.
   *
   * <p>The instance is compared by identity so a task scheduled before a {@link #reset()}
   * cannot mutate a fresh operation that happens to reuse the same protocol.
   * Deterministic rejection: beneficiary ending in {@code -REJ} or installments summing
   * more than {@code 5000.00} (BR-14).
   */
  public synchronized void concluir(Operation agendada) {
    Operation atual = operacoes.get(agendada.protocolo());
    if (atual != agendada || atual.status() != OperationStatus.PENDENTE) {
      return;
    }

    boolean rejeitar =
        atual.beneficiarioId().endsWith("-REJ") || somaDasParcelas(atual).compareTo(LIMITE_MARGEM) > 0;
    Operation concluida =
        rejeitar
            ? atual.withStatus(OperationStatus.REJEITADA, MOTIVO_MARGEM)
            : atual.withStatus(OperationStatus.CONFIRMADA, null);
    operacoes.put(concluida.protocolo(), concluida);
    String tipo =
        concluida.status() == OperationStatus.CONFIRMADA
            ? "OPERATION_CONFIRMED"
            : "OPERATION_REJECTED";
    String detalhe = concluida.protocolo() + (concluida.motivoRejeicao() == null ? "" : " (" + concluida.motivoRejeicao() + ")");
    registrarEvento(tipo, "system", detalhe);
  }

  private BigDecimal somaDasParcelas(Operation operacao) {
    List<Installment> agendaDoBeneficiario = agendaDe(operacao.beneficiarioId());
    return operacao.parcelas().stream()
        .map(
            parcelaId ->
                agendaDoBeneficiario.stream()
                    .filter(parcela -> parcela.parcelaId().equals(parcelaId))
                    .findFirst()
                    .map(Installment::valor)
                    .orElse(BigDecimal.ZERO))
        .reduce(BigDecimal.ZERO, BigDecimal::add);
  }

  /** One bucket of the requests-per-minute chart. */
  public record MetricaMinuto(String minuto, long contagem) {}

  /** Latency percentiles with the sample size they were computed from. */
  public record LatenciaPainel(Long p50, Long p95, int samples) {}

  /** Metrics response of `GET /_panel/metrics`. */
  public record MetricasPainel(
      int windowMinutes,
      List<MetricaMinuto> requestsPerMinute,
      LatenciaPainel latencyMs,
      int activePolls,
      TotaisPainel totals) {}

  /** Totals block of the metrics response. */
  public record TotaisPainel(long requisicoes, long erros, long requisicoesHoje) {}
}
