package br.com.consigport.central.store;

import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.domain.Authorization;
import br.com.consigport.central.domain.Installment;
import br.com.consigport.central.domain.Installment.InstallmentStatus;
import br.com.consigport.central.domain.Operation;
import br.com.consigport.central.domain.OperationStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.ConcurrentMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Deterministic, restartable state of the simulated Central.
 *
 * <p>Everything lives in {@link ConcurrentHashMap}s: there is no database and no Flyway.
 * {@link #reset()} restores the fixtures from {@link SeedData} and zeroes operations and
 * counters, which is what the admin endpoints and the integration tests rely on.
 *
 * <p>The Payroll Hub panel gains four more in-memory structures, all bounded and dying with
 * the process: the {@code beneficiarios} and {@code convenios} registries, the metrics ring
 * buffer, the events deque and the request log.
 */
@Component
public class InMemoryCentralStore {

  private static final DateTimeFormatter DIA = DateTimeFormatter.ofPattern("yyyyMMdd");
  private static final DateTimeFormatter MINUTO =
      DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm").withZone(ZoneOffset.UTC);
  private static final BigDecimal LIMITE_MARGEM = new BigDecimal("5000.00");
  private static final String MOTIVO_MARGEM = "MARGEM_CONSIGNADA_INSUFICIENTE";
  private static final int LIMITE_AMOSTRAS = 500;
  private static final int LIMITE_EVENTOS = 100;
  private static final int LIMITE_LOG = 100;

  private final ConcurrentMap<String, List<Installment>> agenda = new ConcurrentHashMap<>();
  private final ConcurrentMap<String, Beneficiario> beneficiarios = new ConcurrentHashMap<>();
  private final ConcurrentMap<String, Convenio> convenios = new ConcurrentHashMap<>();
  private final ConcurrentMap<String, Authorization> autorizacoes = new ConcurrentHashMap<>();
  private final ConcurrentMap<String, String> autorizacaoPorChave = new ConcurrentHashMap<>();
  private final ConcurrentMap<String, Operation> operacoes = new ConcurrentHashMap<>();
  /* Última leitura de status de cada operação — base do contador de polls ativos. */
  private final ConcurrentMap<String, Instant> ultimaLeituraDeStatus = new ConcurrentHashMap<>();
  private final AtomicLong sequenciaAutorizacao = new AtomicLong();
  /**
   * Contador do sufixo do protocolo.
   *
   * <p>Zero em teste, para o primeiro protocolo ser previsível. Em Docker ele nasce do relógio
   * ({@code mock.protocol.seed-from-clock=true}): reiniciar o mock não recicla protocolos que o
   * backend já gravou — colidir com a tabela dele viraria 500 na criação da operação.
   */
  private final AtomicLong sequenciaOperacao;

  private final boolean sementeDoRelogio;
  private final IdempotencyRegistry idempotencia;
  private final ChaosPolicy chaos;

  /* Métricas (anel de 500 amostras), eventos (deque de 100) e log de requisições (deque de 100). */
  private final ConcurrentLinkedDeque<MetricSample> amostrasLatencia = new ConcurrentLinkedDeque<>();
  private final ConcurrentMap<String, AtomicLong> contagemPorMinuto = new ConcurrentHashMap<>();
  private final AtomicLong totalRequisicoes = new AtomicLong();
  private final AtomicLong totalErros = new AtomicLong();
  private final ConcurrentLinkedDeque<Evento> eventos = new ConcurrentLinkedDeque<>();
  private final ConcurrentLinkedDeque<EntradaDeLog> logDeRequisicoes = new ConcurrentLinkedDeque<>();

  /** Construtor de produção: a semente do protocolo vem do relógio. */
  @Autowired
  public InMemoryCentralStore(
      IdempotencyRegistry idempotencia,
      ChaosPolicy chaos,
      @Value("${mock.protocol.seed-from-clock:false}") boolean sementeDoRelogio) {
    this.idempotencia = idempotencia;
    this.chaos = chaos;
    this.sementeDoRelogio = sementeDoRelogio;
    this.sequenciaOperacao = new AtomicLong(sementeAtual());
    reset();
  }

  /** Construtor determinístico: o primeiro protocolo do dia é sempre {@code 0001}. */
  public InMemoryCentralStore(IdempotencyRegistry idempotencia, ChaosPolicy chaos) {
    this(idempotencia, chaos, false);
  }

  /** Restores the fixtures and clears every operation, counter and idempotency key. */
  /**
   * Semente do contador de protocolo.
   *
   * <p>Fora do relógio: zero (testes). Com o relógio: segundos do dia em módulo 9000, que cabe
   * nos quatro dígitos do contrato sem depender de estado persistido.
   */
  private long sementeAtual() {
    return sementeDoRelogio ? (System.currentTimeMillis() / 1000L) % 9_000L : 0L;
  }

  public synchronized void reset() {
    agenda.clear();
    beneficiarios.clear();
    convenios.clear();
    idempotencia.clear();
    chaos.reset();
    autorizacoes.clear();
    autorizacaoPorChave.clear();
    operacoes.clear();
    ultimaLeituraDeStatus.clear();
    sequenciaAutorizacao.set(0);
    sequenciaOperacao.set(sementeAtual());
    amostrasLatencia.clear();
    contagemPorMinuto.clear();
    totalRequisicoes.set(0);
    totalErros.set(0);
    eventos.clear();
    logDeRequisicoes.clear();
    SeedData.fixtures().forEach((beneficiarioId, parcelas) -> agenda.put(beneficiarioId, parcelas));
    SeedData.beneficiarios().forEach(beneficiarios::putIfAbsent);
    SeedData.convenios().forEach(convenios::putIfAbsent);
    adicionarEvento("RESET", "test", "Fixtures restauradas pelo reset.");
  }

  /** Returns the agenda of a beneficiary, or an empty list when it is unknown. */
  public List<Installment> agendaDe(String beneficiarioId) {
    return agenda.getOrDefault(beneficiarioId, List.of());
  }

  /** Tells whether the beneficiary has fixtures registered. */
  public boolean possuiBeneficiario(String beneficiarioId) {
    return agenda.containsKey(beneficiarioId);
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
    adicionarEvento("AUTORIZACAO_CRIADA", "panel", autorizacaoId);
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

  /** Marks the last status read of an operation now. */
  public void tocarLeituraDeStatus(String protocolo) {
    ultimaLeituraDeStatus.put(protocolo, Instant.now());
  }

  /** Operations pending whose last status read is younger than 30 seconds. */
  public long activePolls() {
    Instant corte = Instant.now().minusSeconds(30L);
    return operacoes.values().stream()
        .filter(operacao -> operacao.status() == OperationStatus.PENDENTE)
        .filter(operacao -> {
          Instant leitura = ultimaLeituraDeStatus.get(operacao.protocolo());
          return leitura != null && !leitura.isBefore(corte);
        })
        .count();
  }

  /**
   * Applies the terminal status to a previously accepted operation.
   *
   * <p>The instance is compared by identity so a task scheduled before a {@link #reset()}
   * cannot mutate a fresh operation that happens to reuse the same protocol.
   * Deterministic rejection: beneficiary ending in {@code -REJ}, installments summing more
   * than {@code 5000.00} (BR-14), or the {@code rejectByMargin} toggle of the chaos console.
   */
  public synchronized void concluir(Operation agendada) {
    Operation atual = operacoes.get(agendada.protocolo());
    if (atual != agendada || atual.status() != OperationStatus.PENDENTE) {
      return;
    }

    boolean rejeitar =
        chaos.rejectByMargin()
            || atual.beneficiarioId().endsWith("-REJ")
            || somaDasParcelas(atual).compareTo(LIMITE_MARGEM) > 0;
    String motivo = rejeitar ? MOTIVO_MARGEM : null;
    Operation concluida = atual.withStatus(rejeitar ? OperationStatus.REJEITADA : OperationStatus.CONFIRMADA, motivo);
    operacoes.put(concluida.protocolo(), concluida);
    adicionarEvento(
        rejeitar ? "OPERACAO_REJEITADA" : "OPERACAO_CONFIRMADA",
        "system",
        concluida.protocolo() + (motivo != null ? " (" + motivo + ")" : ""));
  }

  /** Returns the complete state for {@code GET /_admin/state}. */
  public Map<String, Object> snapshot() {
    Map<String, Object> estado = new LinkedHashMap<>();
    estado.put("beneficiarios", new TreeMap<>(agenda));
    estado.put("autorizacoes", new TreeMap<>(autorizacoes));
    estado.put("operacoes", new TreeMap<>(operacoes));
    estado.put("contadores", Map.of("leiturasDeStatus", chaos.contadores()));
    return estado;
  }

  /* ── Registros do painel ── */

  /** Creates a beneficiary when the id is still free. */
  public RegistroBeneficiario registrarBeneficiario(String id, String name) {
    Beneficiario nova = new Beneficiario(id, name, null, List.of(), Instant.now());
    Beneficiario existente = beneficiarios.putIfAbsent(id, nova);
    if (existente != null) {
      return new RegistroBeneficiario(existente, false);
    }
    adicionarEvento("BENEFICIARIO_CRIADO", "panel", id);
    return new RegistroBeneficiario(nova, true);
  }

  /** Returns a beneficiary by id, when it exists. */
  public Optional<Beneficiario> beneficiario(String id) {
    return Optional.ofNullable(beneficiarios.get(id));
  }

  /** Registers a beneficiary when the id is still free. */
  public boolean cadastrarBeneficiario(Beneficiario beneficiario) {
    if (beneficiarios.containsKey(beneficiario.id())) {
      return false;
    }
    beneficiarios.put(beneficiario.id(), beneficiario);
    adicionarEvento("BENEFICIARIO_CRIADO", "panel", beneficiario.id());
    return true;
  }

  /** Edits a beneficiary, when it exists. */
  public Optional<Beneficiario> atualizarBeneficiario(String id, Beneficiario beneficiario) {
    for (;;) {
      Beneficiario atual = beneficiarios.get(id);
      if (atual == null) {
        return Optional.empty();
      }
      Beneficiario atualizada = new Beneficiario(
          id, beneficiario.name(), beneficiario.cpf(), beneficiario.convenioIds(), atual.createdAt());
      if (beneficiarios.replace(id, atual, atualizada)) {
        adicionarEvento("BENEFICIARIO_ATUALIZADO", "panel", id);
        return Optional.of(atualizada);
      }
    }
  }

  /** Removes a beneficiary when it exists and nothing references it. Empty when unknown. */
  public Optional<Remocao> removerBeneficiario(String id) {
    if (!beneficiarios.containsKey(id)) {
      return Optional.empty();
    }
    List<String> bloqueadoPor = new ArrayList<>();
    autorizacoes.values().stream()
        .filter(a -> a.beneficiarioId().equals(id))
        .map(Authorization::autorizacaoId)
        .forEach(bloqueadoPor::add);
    agendaDe(id).stream()
        .filter(p -> p.status() == InstallmentStatus.ABERTA)
        .map(Installment::parcelaId)
        .forEach(bloqueadoPor::add);
    if (!bloqueadoPor.isEmpty()) {
      return Optional.of(new Remocao(false, List.copyOf(bloqueadoPor)));
    }
    beneficiarios.remove(id);
    adicionarEvento("BENEFICIARIO_EXCLUIDO", "panel", id);
    return Optional.of(new Remocao(true, List.of()));
  }

  /** Beneficiaries that are referenced by at least one authorization or open installment. */
  public boolean beneficiarioReferenciado(String id) {
    return autorizacoes.values().stream().anyMatch(a -> a.beneficiarioId().equals(id))
        || agendaDe(id).stream().anyMatch(p -> p.status() == InstallmentStatus.ABERTA);
  }

  /** Creates an agreement when the id is still free. */
  public RegistroConvenio registrarConvenio(String id, String name) {
    Convenio nova = new Convenio(id, name, Instant.now());
    Convenio existente = convenios.putIfAbsent(id, nova);
    if (existente != null) {
      return new RegistroConvenio(existente, false);
    }
    adicionarEvento("CONVENIO_CRIADO", "panel", id);
    return new RegistroConvenio(nova, true);
  }

  /** Edits the name of an agreement, when it exists. */
  public Optional<Convenio> atualizarConvenio(String id, String name) {
    for (;;) {
      Convenio atual = convenios.get(id);
      if (atual == null) {
        return Optional.empty();
      }
      Convenio atualizada = new Convenio(id, name, atual.createdAt());
      if (convenios.replace(id, atual, atualizada)) {
        adicionarEvento("CONVENIO_ATUALIZADO", "panel", id);
        return Optional.of(atualizada);
      }
    }
  }

  /** Removes an agreement when it exists and no installment references it. Empty when unknown. */
  public Optional<Remocao> removerConvenio(String id) {
    if (!convenios.containsKey(id)) {
      return Optional.empty();
    }
    List<String> bloqueadoPor = new ArrayList<>();
    agenda.values().stream()
        .flatMap(List::stream)
        .filter(p -> p.convenioId().equals(id))
        .map(Installment::parcelaId)
        .forEach(bloqueadoPor::add);
    if (!bloqueadoPor.isEmpty()) {
      return Optional.of(new Remocao(false, List.copyOf(bloqueadoPor)));
    }
    convenios.remove(id);
    adicionarEvento("CONVENIO_EXCLUIDO", "panel", id);
    return Optional.of(new Remocao(true, List.of()));
  }

  /** Agreements referenced by at least one installment. */
  public boolean convenioReferenciado(String id) {
    return agenda.values().stream()
        .flatMap(List::stream)
        .anyMatch(p -> p.convenioId().equals(id));
  }

  /** Creates an installment when beneficiary and agreement exist. */
  public RegistroParcela registrarParcela(String parcelaId, String beneficiarioId, String convenioId,
      BigDecimal valor, java.time.LocalDate dataDesconto, InstallmentStatus status) {
    if (!possuiBeneficiario(beneficiarioId)) {
      return new RegistroParcela(false, "Beneficiário desconhecido: " + beneficiarioId);
    }
    if (!convenios.containsKey(convenioId)) {
      return new RegistroParcela(false, "Convênio desconhecido: " + convenioId);
    }
    Installment nova = new Installment(parcelaId, convenioId, valor, dataDesconto, status);
    List<Installment> lista = new ArrayList<>(agendaDe(beneficiarioId));
    if (lista.stream().anyMatch(p -> p.parcelaId().equals(parcelaId))) {
      return new RegistroParcela(false, "Parcela já existente: " + parcelaId);
    }
    lista.add(nova);
    agenda.put(beneficiarioId, List.copyOf(lista));
    adicionarEvento("PARCELA_CRIADA", "panel", parcelaId);
    return new RegistroParcela(true, null);
  }

  /** Edits value, date and/or status of an installment, when it exists. */
  public Optional<Installment> atualizarParcela(
      String parcelaId, BigDecimal valor, java.time.LocalDate dataDesconto, InstallmentStatus status) {
    for (var beneficiario : agenda.keySet()) {
      List<Installment> lista = agendaDe(beneficiario);
      for (int i = 0; i < lista.size(); i++) {
        Installment atual = lista.get(i);
        if (!atual.parcelaId().equals(parcelaId)) {
          continue;
        }
        Installment editada = new Installment(parcelaId, atual.convenioId(), valor, dataDesconto, status);
        List<Installment> novaLista = new ArrayList<>(lista);
        novaLista.set(i, editada);
        agenda.put(beneficiario, List.copyOf(novaLista));
        adicionarEvento("PARCELA_ATUALIZADA", "panel", parcelaId);
        return Optional.of(editada);
      }
    }
    return Optional.empty();
  }

  /** Removes an installment, when it exists. */
  public boolean removerParcela(String parcelaId) {
    for (var beneficiario : agenda.keySet()) {
      List<Installment> lista = new ArrayList<>(agendaDe(beneficiario));
      boolean removeu = lista.removeIf(p -> p.parcelaId().equals(parcelaId));
      if (removeu) {
        agenda.put(beneficiario, List.copyOf(lista));
        adicionarEvento("PARCELA_EXCLUIDA", "panel", parcelaId);
        return true;
      }
    }
    return false;
  }

  /** Revokes an authorization, when it exists. */
  public boolean revogarAutorizacao(String id) {
    Authorization removida = autorizacoes.remove(id);
    if (removida == null) {
      return false;
    }
    autorizacaoPorChave.remove(chave(removida.beneficiarioId(), removida.convenioId()));
    adicionarEvento("AUTORIZACAO_REVOGADA", "panel", id);
    return true;
  }

  public List<Beneficiario> beneficiarios() {
    return new ArrayList<>(beneficiarios.values());
  }

  public List<Convenio> convenios() {
    return new ArrayList<>(convenios.values());
  }

  public List<Authorization> autorizacoes() {
    return new ArrayList<>(autorizacoes.values());
  }

  public Map<String, List<Installment>> agenda() {
    return new LinkedHashMap<>(agenda);
  }

  /* ── Métricas, eventos e log ── */

  /** Registra uma requisição recebida pelo mock (métricas, log e totais). */
  public void registrarMetrica(
      String method, String path, int status, long latencyMs, String origin) {
    amostrasLatencia.addLast(new MetricSample(Instant.now(), latencyMs));
    while (amostrasLatencia.size() > LIMITE_AMOSTRAS) {
      amostrasLatencia.removeFirst();
    }
    contagemPorMinuto
        .computeIfAbsent(MINUTO.format(Instant.now()), chave -> new AtomicLong())
        .incrementAndGet();
    totalRequisicoes.incrementAndGet();
    if (status >= 400) {
      totalErros.incrementAndGet();
    }
    adicionarLog(method, path, status, latencyMs, origin);
  }

  /** Percentis de latência (ms) das amostras em anel, com a contagem usada. */
  public LatenciaPercentil latencia() {
    List<Long> amostras =
        amostrasLatencia.stream().map(MetricSample::latencyMs).sorted().toList();
    int n = amostras.size();
    return new LatenciaPercentil(n > 0 ? percentil(amostras, 50) : 0L,
        n > 0 ? percentil(amostras, 95) : 0L, n);
  }

  /** Contagem de requisições por minuto dos últimos 15 minutos (bucket por minuto). */
  public List<MinutoContagem> requisicoesPorMinuto() {
    Instant agora = Instant.now();
    List<MinutoContagem> buckets = new ArrayList<>();
    for (int i = 14; i >= 0; i--) {
      String minuto = MINUTO.format(agora.minusSeconds(i * 60L));
      long count = contagemPorMinuto.getOrDefault(minuto, new AtomicLong(0)).get();
      buckets.add(new MinutoContagem(minuto, count));
    }
    // Remove buckets fora da janela de 15 minutos para não crescer sem limite.
    Instant corte = agora.minusSeconds(15 * 60L);
    contagemPorMinuto.keySet().removeIf(chave -> MINUTO.parse(chave, Instant::from).isBefore(corte));
    return buckets;
  }

  public long totalRequisicoes() {
    return totalRequisicoes.get();
  }

  public long totalErros() {
    return totalErros.get();
  }

  public List<Evento> eventos() {
    List<Evento> copia = new ArrayList<>(eventos);
    java.util.Collections.reverse(copia);
    return copia;
  }

  public List<EntradaDeLog> logDeRequisicoes() {
    return new ArrayList<>(logDeRequisicoes);
  }

  public void adicionarEvento(String tipo, String ator, String detalhe) {
    eventos.addLast(new Evento(Instant.now(), tipo, ator, detalhe));
    while (eventos.size() > LIMITE_EVENTOS) {
      eventos.removeFirst();
    }
  }

  private void adicionarLog(String method, String path, int status, long latencyMs, String origin) {
    logDeRequisicoes.addLast(new EntradaDeLog(Instant.now(), method, path, status, latencyMs, origin));
    while (logDeRequisicoes.size() > LIMITE_LOG) {
      logDeRequisicoes.removeFirst();
    }
  }

  private static long percentil(List<Long> ordenadas, int p) {
    if (ordenadas.isEmpty()) {
      return 0L;
    }
    int posicao = (int) Math.ceil(ordenadas.size() * p / 100.0);
    if (posicao < 1) {
      posicao = 1;
    }
    return ordenadas.get(posicao - 1);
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

  /* ── Registros ── */

  /** Beneficiário do cadastro do painel (campos em inglês, copy em pt-BR no front). */
  public record Beneficiario(String id, String name, String cpf, List<String> convenioIds, Instant createdAt) {}

  /** Convênio do cadastro do painel. */
  public record Convenio(String id, String name, Instant createdAt) {}

  /** Resultado da criação de um registro único por id. */
  public record RegistroBeneficiario(Beneficiario beneficiario, boolean criada) {}

  public record RegistroConvenio(Convenio convenio, boolean criada) {}

  /** Resultado de remoção guardada: quando bloqueada, nomeia os registros que impedem. */
  public record Remocao(boolean removida, List<String> bloqueadoPor) {}

  public record RegistroParcela(boolean ok, String motivo) {}

  /* ── Estruturas de observabilidade ── */

  /** Uma amostra de latência do anel de 500 posições. */
  public record MetricSample(Instant instante, long latencyMs) {}

  /** Um evento do feed de últimas ocorrências. */
  public record Evento(Instant timestamp, String tipo, String ator, String detalhe) {}

  /** Uma linha do log de requisições recebidas pelo mock. */
  public record EntradaDeLog(
      Instant timestamp, String method, String path, int status, long latencyMs, String origin) {}

  /** Percentis p50/p95 com a contagem de amostras (percentil sem amostra é mentira). */
  public record LatenciaPercentil(long p50, long p95, int samples) {}

  /** Contagem de requisições de um minuto. */
  public record MinutoContagem(String minuto, long count) {}
}
