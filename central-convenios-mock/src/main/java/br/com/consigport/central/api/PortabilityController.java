package br.com.consigport.central.api;

import br.com.consigport.central.api.dto.PortabilityAcceptedResponse;
import br.com.consigport.central.api.dto.PortabilityRequest;
import br.com.consigport.central.api.dto.StatusResponse;
import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.chaos.ChaosState;
import br.com.consigport.central.domain.Installment;
import br.com.consigport.central.domain.Installment.InstallmentStatus;
import br.com.consigport.central.domain.Operation;
import br.com.consigport.central.domain.OperationStatus;
import br.com.consigport.central.security.CanonicalRequest;
import br.com.consigport.central.store.IdempotencyRegistry;
import br.com.consigport.central.store.InMemoryCentralStore;
import br.com.consigport.central.store.TransitionScheduler;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Submission of portability operations.
 *
 * <p>Mirrors {@code POST /operacoes-portabilidade}: the operation is accepted with a
 * protocol and starts as {@code PENDENTE}; the confirmation is asynchronous (task 1.5).
 * Installments that do not belong to the beneficiary, or that are not {@code ABERTA},
 * produce {@code 422 PARCELA_INVALIDA} (BR-04).
 *
 * <p>Honors the panel-driven chaos toggles: {@code Central sleeping} answers
 * {@code 503} with {@code Retry-After: 30}, {@code Force timeout on status} sleeps
 * before answering, and {@code Reject by margin} rejects every new operation with
 * {@code MARGEM_CONSIGNADA_INSUFICIENTE}.
 */
@RestController
@RequestMapping("/operacoes-portabilidade")
@Tag(name = "Portabilidade")
public class PortabilityController {

  private final InMemoryCentralStore store;
  private final TransitionScheduler scheduler;
  private final IdempotencyRegistry idempotencia;
  private final ChaosPolicy chaosPolicy;
  private final ChaosState chaos;

  public PortabilityController(
      InMemoryCentralStore store,
      TransitionScheduler scheduler,
      IdempotencyRegistry idempotencia,
      ChaosPolicy chaosPolicy,
      ChaosState chaos) {
    this.store = store;
    this.scheduler = scheduler;
    this.idempotencia = idempotencia;
    this.chaosPolicy = chaosPolicy;
    this.chaos = chaos;
  }

  @PostMapping
  @io.swagger.v3.oas.annotations.Operation(summary = "Registra uma operação de portabilidade")
  public synchronized ResponseEntity<PortabilityAcceptedResponse> registrar(
      @Valid @RequestBody PortabilityRequest request,
      @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
      HttpServletRequest servletRequest) {
    if (chaos.sleeping()) {
      return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
          .header(HttpHeaders.RETRY_AFTER, "30")
          .build();
    }
    if (chaos.rejectByMargin()) {
      throw new CentralException(
          HttpStatus.UNPROCESSABLE_ENTITY,
          "MARGEM_CONSIGNADA_INSUFICIENTE",
          "Rejeição forçada pelo cenário de margem insuficiente do painel.");
    }
    if (idempotencyKey == null || idempotencyKey.isBlank()) {
      throw new CentralException(
          HttpStatus.BAD_REQUEST,
          "REQUISICAO_INVALIDA",
          "O header Idempotency-Key é obrigatório.");
    }

    String canonicalBody =
        (String) servletRequest.getAttribute(CanonicalRequest.CANONICAL_BODY_ATTRIBUTE);
    String payloadHash = CanonicalRequest.sha256Hex(canonicalBody == null ? "" : canonicalBody);

    var existente = idempotencia.buscar(idempotencyKey);
    if (existente.isPresent()) {
      if (!existente.get().payloadHash().equals(payloadHash)) {
        throw new CentralException(
            HttpStatus.CONFLICT,
            "IDEMPOTENCIA_CONFLITO",
            "A Idempotency-Key já foi usada com outro payload.");
      }
      return ResponseEntity.status(HttpStatus.ACCEPTED)
          .body(new PortabilityAcceptedResponse(existente.get().protocolo()));
    }

    validarParcelas(request.beneficiarioId(), request.parcelas());

    Operation operacao =
        store.criarOperacao(request.beneficiarioId(), request.parcelas(), Instant.now());
    idempotencia.registrar(
        idempotencyKey, new IdempotencyRegistry.Entry(payloadHash, operacao.protocolo()));
    scheduler.agendar(operacao);
    return ResponseEntity.status(HttpStatus.ACCEPTED)
        .body(new PortabilityAcceptedResponse(operacao.protocolo()));
  }

  @GetMapping("/{protocolo}")
  @io.swagger.v3.oas.annotations.Operation(summary = "Consulta o status da operação")
  public ResponseEntity<StatusResponse> consultarStatus(
      @PathVariable String protocolo,
      @RequestHeader(value = "X-Mock-Force-Error", required = false) String forceError,
      @RequestHeader(value = "X-Mock-Delay-Ms", required = false) String delayMs) {
    if (chaos.sleeping()) {
      return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
          .header(HttpHeaders.RETRY_AFTER, "30")
          .build();
    }
    chaosPolicy.aplicarErroForcado(forceError);

    Operation operacao =
        store
            .operacao(protocolo)
            .orElseThrow(
                () ->
                    new CentralException(
                        HttpStatus.NOT_FOUND,
                        "OPERACAO_NAO_ENCONTRADA",
                        "Operação não encontrada para o protocolo informado."));

    store.registrarLeituraDeStatus(protocolo);

    if (chaos.statusForceTimeout()) {
      dormir(chaos.confirmationDelaySeconds() * 1000L);
    }
    chaosPolicy.aplicarAtraso(delayMs);
    chaosPolicy.aplicarTimeoutDeterministico(operacao.protocolo(), operacao.beneficiarioId());

    if (operacao.status() == OperationStatus.PENDENTE) {
      return ResponseEntity.status(HttpStatus.NO_CONTENT)
          .header(HttpHeaders.RETRY_AFTER, "2")
          .build();
    }
    return ResponseEntity.ok(new StatusResponse(operacao.status(), operacao.motivoRejeicao()));
  }

  private void validarParcelas(String beneficiarioId, List<String> parcelas) {
    List<Installment> agenda = store.agendaDe(beneficiarioId);
    for (String parcelaId : parcelas) {
      Installment parcela =
          agenda.stream()
              .filter(candidata -> candidata.parcelaId().equals(parcelaId))
              .findFirst()
              .orElseThrow(
                  () ->
                      new CentralException(
                          HttpStatus.UNPROCESSABLE_ENTITY,
                          "PARCELA_INVALIDA",
                          "A parcela %s não existe.".formatted(parcelaId)));
      if (parcela.status() != InstallmentStatus.ABERTA) {
        throw new CentralException(
            HttpStatus.UNPROCESSABLE_ENTITY,
            "PARCELA_INVALIDA",
            "A parcela %s não está aberta.".formatted(parcelaId));
      }
    }
  }

  private static void dormir(long millis) {
    try {
      Thread.sleep(millis);
    } catch (InterruptedException exception) {
      Thread.currentThread().interrupt();
    }
  }
}
