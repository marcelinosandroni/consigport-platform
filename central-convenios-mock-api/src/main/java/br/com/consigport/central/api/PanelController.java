package br.com.consigport.central.api;

import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.api.dto.ErroCentralResponse;
import br.com.consigport.central.domain.Installment.InstallmentStatus;
import br.com.consigport.central.store.InMemoryCentralStore;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * API do painel do Payroll Hub, exposta sob o prefixo {@code /_panel}.
 *
 * <p>É a única superfície de gravação e leitura do painel: cadastros, console de caos,
 * métricas, feed de eventos, log de requisições e o canal SSE ao vivo. Não exige assinatura
 * HMAC — é DEV-only e existe apenas enquanto o switch de desativação da seção 10 da
 * especificação está ligado (§11 do {@code docs/spec/payroll-hub-panel.md}).
 */
@RestController
@RequestMapping("/_panel")
@Tag(name = "Panel", description = "API do console de simulação de falhas do Payroll Hub (apenas DEV/MOCK).")
public class PanelController {

  private final InMemoryCentralStore store;
  private final ChaosPolicy chaos;

  public PanelController(InMemoryCentralStore store, ChaosPolicy chaos) {
    this.store = store;
    this.chaos = chaos;
  }

  /* ── Observabilidade ── */

  @GetMapping("/metrics")
  @Operation(summary = "Métricas do dashboard: gráfico, percentis e contadores")
  public MetricsResponse metrics() {
    List<InMemoryCentralStore.MinutoContagem> buckets = store.requisicoesPorMinuto();
    InMemoryCentralStore.LatenciaPercentil latencia = store.latencia();
    return new MetricsResponse(15, buckets,
        new LatenciaMs(latencia.p50(), latencia.p95(), latencia.samples()),
        new Totals(store.totalRequisicoes(), store.totalErros()),
        store.activePolls());
  }

  @GetMapping("/health")
  @Operation(summary = "Sinais de saúde do mock para os cartões do dashboard")
  public HealthResponse health() {
    List<HealthCheck> checks = new ArrayList<>();
    checks.add(new HealthCheck("store", "UP", "Estado em memória operacional."));

    ChaosPolicy.ChaosSnapshot c = chaos.estado();
    String chaosStatus;
    String chaosDetail;
    if (c.sleeping()) {
      chaosStatus = "DOWN";
      chaosDetail = "Central fora de serviço (503 com Retry-After: 30).";
    } else if (c.agendaForceError() || c.statusForceTimeout() || c.rejectByMargin()) {
      chaosStatus = "DEGRADED";
      if (c.agendaForceError()) {
        chaosDetail = "Agenda forçada a responder 500.";
      } else if (c.statusForceTimeout()) {
        chaosDetail = "Leituras de status com atraso forçado de %d s.".formatted(c.confirmationDelaySeconds());
      } else {
        chaosDetail = "Rejeição por margem forçada em toda nova operação.";
      }
    } else {
      chaosStatus = "UP";
      chaosDetail = "Sem falhas injetadas.";
    }
    checks.add(new HealthCheck("chaos", chaosStatus, chaosDetail));

    String overall = checks.stream().anyMatch(ch -> "DOWN".equals(ch.status()))
        ? "DOWN"
        : checks.stream().anyMatch(ch -> "DEGRADED".equals(ch.status()))
            ? "DEGRADED"
            : "UP";
    return new HealthResponse(overall, checks);
  }

  @GetMapping("/events")
  @Operation(summary = "Feed de últimas ocorrências, mais recente primeiro")
  public List<InMemoryCentralStore.Evento> events() {
    return store.eventos();
  }

  @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  @Operation(summary = "Canal SSE ao vivo (canais metrics, events, log); reconecta automaticamente")
  public SseEmitter stream() {
    SseEmitter emitter = new SseEmitter(0L);
    CompletableFuture.runAsync(() -> {
      try {
        emitter.send(SseEmitter.event().name("metrics").data(metrics()));
        emitter.send(SseEmitter.event().name("events").data(events()));
        emitter.send(SseEmitter.event().name("log").data(logs(null, null, null, null)));
        emitter.complete();
      } catch (Exception exception) {
        emitter.completeWithError(exception);
      }
    });
    return emitter;
  }

  @GetMapping("/logs")
  @Operation(summary = "Log de requisições recebidas pelo mock, com filtros")
  public List<InMemoryCentralStore.EntradaDeLog> logs(
      @RequestParam(required = false) String method,
      @RequestParam(required = false) String statusClass,
      @RequestParam(required = false) String path,
      @RequestParam(required = false) String origin) {
    return store.logDeRequisicoes().stream()
        .filter(entrada -> method == null || entrada.method().equalsIgnoreCase(method))
        .filter(entrada -> statusClass == null || statusClass(entrada.status()).equals(statusClass))
        .filter(entrada -> path == null || entrada.path().contains(path))
        .filter(entrada -> origin == null || entrada.origin().equalsIgnoreCase(origin))
        .sorted(Comparator.comparing(InMemoryCentralStore.EntradaDeLog::timestamp).reversed())
        .toList();
  }

  private static String statusClass(int status) {
    return status / 100 + "xx";
  }

  /* ── Cadastros ── */

  @GetMapping("/registry")
  @Operation(summary = "Agregado dos quatro registros para as telas de CRUD")
  public RegistryResponse registry() {
    Map<String, String> nomesBeneficiarios =
        store.beneficiarios().stream()
            .collect(Collectors.toMap(InMemoryCentralStore.Beneficiario::id,
                InMemoryCentralStore.Beneficiario::name));
    Map<String, String> nomesConvenios =
        store.convenios().stream()
            .collect(Collectors.toMap(InMemoryCentralStore.Convenio::id,
                InMemoryCentralStore.Convenio::name));

    List<InstallmentSummary> installments = new ArrayList<>();
    store.agenda().forEach((beneficiarioId, parcelas) ->
        parcelas.forEach(p -> installments.add(new InstallmentSummary(
            p.parcelaId(),
            beneficiarioId,
            nomesBeneficiarios.getOrDefault(beneficiarioId, beneficiarioId),
            p.convenioId(),
            nomesConvenios.getOrDefault(p.convenioId(), p.convenioId()),
            p.valor(),
            p.dataDesconto(),
            p.status()))));
    installments.sort(Comparator.comparing(InstallmentSummary::parcelaId));

    return new RegistryResponse(
        store.beneficiarios(),
        store.convenios(),
        installments,
        store.autorizacoes());
  }

  @PostMapping("/beneficiarios")
  @Operation(summary = "Cria um beneficiário")
  @ResponseStatus(HttpStatus.CREATED)
  public InMemoryCentralStore.Beneficiario criarBeneficiario(@Valid @RequestBody NovoBeneficiario request) {
    InMemoryCentralStore.RegistroBeneficiario resultado =
        store.registrarBeneficiario(request.id(), request.name());
    if (!resultado.criada()) {
      throw new CentralException(HttpStatus.CONFLICT, "BENEFICIARIO_DUPLICADO",
          "O beneficiário %s já existe.".formatted(request.id()));
    }
    return resultado.beneficiario();
  }

  @PutMapping("/beneficiarios/{id}")
  @Operation(summary = "Edita o nome de um beneficiário")
  public InMemoryCentralStore.Beneficiario editarBeneficiario(
      @PathVariable String id, @Valid @RequestBody EditarNome request) {
    InMemoryCentralStore.Beneficiario existente =
        store.beneficiario(id)
            .orElseThrow(() -> new CentralException(HttpStatus.NOT_FOUND, "RECURSO_NAO_ENCONTRADO",
                "Beneficiário não encontrado: %s".formatted(id)));
    InMemoryCentralStore.Beneficiario atualizado =
        new InMemoryCentralStore.Beneficiario(
            id, request.name(), existente.cpf(), existente.convenioIds(), existente.createdAt());
    store.atualizarBeneficiario(id, atualizado);
    return atualizado;
  }

  @DeleteMapping("/beneficiarios/{id}")
  @Operation(summary = "Exclui um beneficiário, bloqueado quando referenciado")
  public ResponseEntity<Void> excluirBeneficiario(@PathVariable String id) {
    Optional<InMemoryCentralStore.Remocao> remocao = store.removerBeneficiario(id);
    if (remocao.isEmpty()) {
      throw new CentralException(HttpStatus.NOT_FOUND, "RECURSO_NAO_ENCONTRADO",
          "Beneficiário não encontrado: %s".formatted(id));
    }
    if (!remocao.get().removida()) {
      throw new CentralException(HttpStatus.CONFLICT, "BENEFICIARIO_BLOQUEADO",
          "Não é possível excluir o beneficiário %s: bloqueado por %s.".formatted(
              id, String.join(", ", remocao.get().bloqueadoPor())));
    }
    return ResponseEntity.noContent().build();
  }

  @PostMapping("/agreements")
  @Operation(summary = "Cria um convênio")
  @ResponseStatus(HttpStatus.CREATED)
  public InMemoryCentralStore.Convenio criarConvenio(@Valid @RequestBody NovoConvenio request) {
    InMemoryCentralStore.RegistroConvenio resultado =
        store.registrarConvenio(request.id(), request.name());
    if (!resultado.criada()) {
      throw new CentralException(HttpStatus.CONFLICT, "CONVENIO_DUPLICADO",
          "O convênio %s já existe.".formatted(request.id()));
    }
    return resultado.convenio();
  }

  @PutMapping("/agreements/{id}")
  @Operation(summary = "Edita o nome de um convênio")
  public InMemoryCentralStore.Convenio editarConvenio(
      @PathVariable String id, @Valid @RequestBody EditarNome request) {
    return store.atualizarConvenio(id, request.name())
        .orElseThrow(() -> new CentralException(HttpStatus.NOT_FOUND, "RECURSO_NAO_ENCONTRADO",
            "Convênio não encontrado: %s".formatted(id)));
  }

  @DeleteMapping("/agreements/{id}")
  @Operation(summary = "Exclui um convênio, bloqueado quando referenciado por parcelas")
  public ResponseEntity<Void> excluirConvenio(@PathVariable String id) {
    Optional<InMemoryCentralStore.Remocao> remocao = store.removerConvenio(id);
    if (remocao.isEmpty()) {
      throw new CentralException(HttpStatus.NOT_FOUND, "RECURSO_NAO_ENCONTRADO",
          "Convênio não encontrado: %s".formatted(id));
    }
    if (!remocao.get().removida()) {
      throw new CentralException(HttpStatus.CONFLICT, "CONVENIO_BLOQUEADO",
          "Não é possível excluir o convênio %s: bloqueado por %s.".formatted(
              id, String.join(", ", remocao.get().bloqueadoPor())));
    }
    return ResponseEntity.noContent().build();
  }

  @PostMapping("/installments")
  @Operation(summary = "Cria uma parcela")
  @ResponseStatus(HttpStatus.CREATED)
  public void criarParcela(@Valid @RequestBody NovaParcela request) {
    InMemoryCentralStore.RegistroParcela resultado = store.registrarParcela(
        request.parcelaId(), request.beneficiarioId(), request.convenioId(),
        request.valor(), request.dataDesconto(), request.status());
    if (!resultado.ok()) {
      throw new CentralException(HttpStatus.UNPROCESSABLE_ENTITY, "PARCELA_ORIGEM_INVALIDA",
          resultado.motivo());
    }
  }

  @PutMapping("/installments/{id}")
  @Operation(summary = "Edita valor, data e status (ABERTA/FECHADA) de uma parcela")
  public void editarParcela(
      @PathVariable String id, @Valid @RequestBody EditarParcela request) {
    if (!store.atualizarParcela(id, request.valor(), request.dataDesconto(), request.status())
        .isPresent()) {
      throw new CentralException(HttpStatus.NOT_FOUND, "RECURSO_NAO_ENCONTRADO",
          "Parcela não encontrada: %s".formatted(id));
    }
  }

  @DeleteMapping("/installments/{id}")
  @Operation(summary = "Exclui uma parcela")
  public ResponseEntity<Void> excluirParcela(@PathVariable String id) {
    if (!store.removerParcela(id)) {
      throw new CentralException(HttpStatus.NOT_FOUND, "RECURSO_NAO_ENCONTRADO",
          "Parcela não encontrada: %s".formatted(id));
    }
    return ResponseEntity.noContent().build();
  }

  @PostMapping("/authorizations")
  @Operation(summary = "Registra um opt-in (assinado internamente pelo mock, caminho DEV-only)")
  public ResponseEntity<Void> registrarAutorizacaoPanel(@Valid @RequestBody NovaAutorizacao request) {
    InMemoryCentralStore.RegistroAutorizacao registro =
        store.autorizar(request.beneficiarioId(), request.convenioId(), java.time.Instant.now());
    return registro.criada()
        ? ResponseEntity.status(HttpStatus.CREATED).build()
        : ResponseEntity.ok().build();
  }

  @DeleteMapping("/authorizations/{id}")
  @Operation(summary = "Revoga uma autorização")
  public ResponseEntity<Void> revogarAutorizacao(@PathVariable String id) {
    if (!store.revogarAutorizacao(id)) {
      throw new CentralException(HttpStatus.NOT_FOUND, "RECURSO_NAO_ENCONTRADO",
          "Autorização não encontrada: %s".formatted(id));
    }
    return ResponseEntity.noContent().build();
  }

  /* ── Console de caos ── */

  @GetMapping("/chaos")
  @Operation(summary = "Estado atual dos toggles do console de caos")
  public ChaosPolicy.ChaosSnapshot chaos() {
    return chaos.estado();
  }

  @PutMapping("/chaos")
  @Operation(summary = "Aplica os toggles do console de caos")
  public ChaosPolicy.ChaosSnapshot aplicarChaos(@Valid @RequestBody ChaosPolicy.ChaosRequest request) {
    chaos.aplicar(request);
    store.adicionarEvento("CHAOS_ALTERADO", "panel", "Toggles do console de caos aplicados.");
    return chaos.estado();
  }

  @PostMapping("/chaos/reset")
  @Operation(summary = "Desliga todos os toggles e restaura o delay padrão")
  public ChaosPolicy.ChaosSnapshot limparChaos() {
    chaos.limpar();
    return chaos.estado();
  }

  /* ── DTOs de requisição/resposta do painel ── */

  /** Métricas do dashboard. */
  public record MetricsResponse(
      int windowMinutes,
      List<InMemoryCentralStore.MinutoContagem> requestsPerMinute,
      LatenciaMs latencyMs,
      Totals totals,
      long activePolls) {}

  /** Percentis p50/p95 com a contagem de amostras. */
  public record LatenciaMs(long p50, long p95, int samples) {}

  /** Totais acumulados desde a inicialização. */
  public record Totals(long requests, long errors) {}

  /** Cartão de saúde. */
  public record HealthResponse(String status, List<HealthCheck> checks) {}

  public record HealthCheck(String name, String status, String detail) {}

  /** Registro agregado dos quatro cadastros. */
  public record RegistryResponse(
      List<InMemoryCentralStore.Beneficiario> beneficiaries,
      List<InMemoryCentralStore.Convenio> agreements,
      List<InstallmentSummary> installments,
      List<br.com.consigport.central.domain.Authorization> authorizations) {}

  /** Parcela enriquecida com nomes de beneficiário e convênio para a tabela. */
  public record InstallmentSummary(
      String parcelaId,
      String beneficiarioId,
      String beneficiarioName,
      String convenioId,
      String convenioName,
      BigDecimal valor,
      LocalDate dataDesconto,
      InstallmentStatus status) {}

  public record NovoBeneficiario(@jakarta.validation.constraints.NotBlank String id,
      @jakarta.validation.constraints.NotBlank String name) {}

  public record NovoConvenio(@jakarta.validation.constraints.NotBlank String id,
      @jakarta.validation.constraints.NotBlank String name) {}

  public record EditarNome(@jakarta.validation.constraints.NotBlank String name) {}

  public record NovaParcela(
      @jakarta.validation.constraints.NotBlank String parcelaId,
      @jakarta.validation.constraints.NotBlank String beneficiarioId,
      @jakarta.validation.constraints.NotBlank String convenioId,
      @jakarta.validation.constraints.NotNull BigDecimal valor,
      @jakarta.validation.constraints.NotNull LocalDate dataDesconto,
      @jakarta.validation.constraints.NotNull InstallmentStatus status) {}

  public record EditarParcela(
      @jakarta.validation.constraints.NotNull BigDecimal valor,
      @jakarta.validation.constraints.NotNull LocalDate dataDesconto,
      @jakarta.validation.constraints.NotNull InstallmentStatus status) {}

  public record NovaAutorizacao(
      @jakarta.validation.constraints.NotBlank String beneficiarioId,
      @jakarta.validation.constraints.NotBlank String convenioId) {}
}
