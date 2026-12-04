package br.com.consigport.adapters.in.web;

import br.com.consigport.adapters.in.web.dto.BeneficiaryPageResponse;
import br.com.consigport.adapters.in.web.dto.BeneficiarySummaryResponse;
import br.com.consigport.adapters.in.web.dto.ErrorResponse;
import br.com.consigport.application.beneficiary.QueryBeneficiaries;
import br.com.consigport.domain.beneficiary.Beneficiary;
import br.com.consigport.domain.beneficiary.BeneficiaryFilter;
import br.com.consigport.domain.shared.Page;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

/**
 * Public edge of the search of beneficiaries.
 *
 * <p>The backend answers from its own store: no call to the Central is made.
 */
@RestController
@RequestMapping("/api/v1/beneficiaries")
@Tag(name = "Beneficiaries", description = "Consulta de beneficiários por código, CPF ou nome.")
public class BeneficiaryResource {

  private static final int MAX_SIZE = 20;

  private final QueryBeneficiaries queryBeneficiaries;

  /** Builds the resource. */
  public BeneficiaryResource(QueryBeneficiaries queryBeneficiaries) {
    this.queryBeneficiaries = queryBeneficiaries;
  }

  /**
   * Lists the beneficiaries matching the keys.
   *
   * @param query fragment of code, CPF or name
   * @param code exact code of the beneficiary
   * @param cpf exact CPF of the beneficiary, only digits
   * @param name fragment of the name
   * @param activeAuthorizationOnly only beneficiaries with an active authorization
   * @param page zero-based page of the result
   * @param size items per page, at most twenty
   * @return the page of the beneficiaries
   */
  @GetMapping
  @Operation(
      operationId = "listBeneficiaries",
      summary = "Lista beneficiários por código, CPF ou nome",
      description =
          """
          Lista beneficiários correspondentes ao fragmento informado. `code` e `cpf`
          são correspondência exata; `query` e `name` são busca por prefixo ou trecho
          do nome. A resposta é limitada a vinte itens por página.
          """)
  @ApiResponse(
      responseCode = "200",
      description = "Página de beneficiários.",
      content = @Content(
          mediaType = MediaType.APPLICATION_JSON_VALUE,
          schema = @Schema(implementation = BeneficiaryPageResponse.class)))
  @ApiResponse(
      responseCode = "400",
      description = "Requisição inválida.",
      content = @Content(
          mediaType = MediaType.APPLICATION_JSON_VALUE,
          schema = @Schema(implementation = ErrorResponse.class)))
  @ApiResponse(
      responseCode = "500",
      description = "Erro interno inesperado.",
      content = @Content(
          mediaType = MediaType.APPLICATION_JSON_VALUE,
          schema = @Schema(implementation = ErrorResponse.class)))
  public ResponseEntity<BeneficiaryPageResponse> list(
      @RequestParam(required = false) String query,
      @RequestParam(required = false) String code,
      @RequestParam(required = false) String cpf,
      @RequestParam(required = false) String name,
      @RequestParam(defaultValue = "false") boolean activeAuthorizationOnly,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size) {

    if (page < 0) {
      throw new IllegalArgumentException("page must not be negative");
    }
    if (size < 1 || size > MAX_SIZE) {
      throw new IllegalArgumentException("size must be between 1 and 20");
    }

    BeneficiaryFilter filter =
        new BeneficiaryFilter(query, code, cpf, name, activeAuthorizationOnly, page, size);

    Page<Beneficiary> result = queryBeneficiaries.execute(filter);

    int totalPages =
        result.totalElements() == 0
            ? 0
            : (int) ((result.totalElements() + result.size() - 1) / result.size());

    return ResponseEntity.ok(
        new BeneficiaryPageResponse(
            toResponses(result.items()),
            result.page(),
            result.size(),
            result.totalElements(),
            totalPages));
  }

  private static List<BeneficiarySummaryResponse> toResponses(List<Beneficiary> beneficiaries) {
    return beneficiaries.stream()
        .map(
            beneficiary ->
                new BeneficiarySummaryResponse(
                    beneficiary.beneficiaryId().value(),
                    beneficiary.name(),
                    beneficiary.cpfMasked(),
                    beneficiary.agreementId().value(),
                    beneficiary.activeAuthorization(),
                    beneficiary.openInstallments()))
        .toList();
  }
}
