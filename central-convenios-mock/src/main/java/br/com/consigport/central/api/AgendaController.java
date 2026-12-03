package br.com.consigport.central.api;

import br.com.consigport.central.api.dto.InstallmentResponse;
import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.chaos.ChaosState;
import br.com.consigport.central.domain.Installment.InstallmentStatus;
import br.com.consigport.central.store.InMemoryCentralStore;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Future installments of an authorized beneficiary.
 *
 * <p>Mirrors {@code GET /beneficiarios/{beneficiarioId}/agenda}: the contract returns a
 * bare array of {@code Parcela}, so no envelope is added here.
 *
 * <p>Header-driven chaos ({@code X-Mock-*}) is handled by {@link ChaosPolicy} and left
 * untouched. The panel-driven toggles live in {@link ChaosState}: {@code Central
 * sleeping} answers {@code 503} with {@code Retry-After: 30}, and {@code Force 500 on
 * agenda} answers {@code 500} until switched off.
 */
@RestController
@RequestMapping("/beneficiarios")
@Tag(name = "Agenda")
public class AgendaController {

  private final InMemoryCentralStore store;
  private final ChaosPolicy chaosPolicy;
  private final ChaosState chaos;

  public AgendaController(
      InMemoryCentralStore store, ChaosPolicy chaosPolicy, ChaosState chaos) {
    this.store = store;
    this.chaosPolicy = chaosPolicy;
    this.chaos = chaos;
  }

  @GetMapping("/{beneficiarioId}/agenda")
  @Operation(summary = "Consulta a agenda de descontos futuros")
  public ResponseEntity<List<InstallmentResponse>> consultar(
      @PathVariable String beneficiarioId, HttpServletRequest request) {
    chaosPolicy.aplicarErroForcado(request.getHeader("X-Mock-Force-Error"));
    chaosPolicy.aplicarAtraso(request.getHeader("X-Mock-Delay-Ms"));

    if (chaos.sleeping()) {
      return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
          .header(HttpHeaders.RETRY_AFTER, "30")
          .build();
    }
    if (chaos.agendaForceError()) {
      throw new CentralException(
          HttpStatus.INTERNAL_SERVER_ERROR,
          "ERRO_FORCADO",
          "Agenda forçada a falhar pelo painel.");
    }

    if (!store.possuiBeneficiario(beneficiarioId)) {
      throw new CentralException(
          HttpStatus.NOT_FOUND, "BENEFICIARIO_NAO_ENCONTRADO", "Beneficiário não encontrado.");
    }
    if (!store.possuiAutorizacao(beneficiarioId)) {
      throw new CentralException(
          HttpStatus.FORBIDDEN,
          "SEM_AUTORIZACAO",
          "O beneficiário não possui autorização para este convênio.");
    }
    return ResponseEntity.ok(
        store.agendaDe(beneficiarioId).stream()
            .filter(installment -> installment.status() == InstallmentStatus.ABERTA)
            .map(InstallmentResponse::from)
            .toList());
  }
}
