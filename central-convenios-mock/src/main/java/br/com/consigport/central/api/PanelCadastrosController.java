package br.com.consigport.central.api;

import br.com.consigport.central.api.dto.BeneficiarioListItem;
import br.com.consigport.central.api.dto.BeneficiarioRequest;
import br.com.consigport.central.domain.Beneficiario;
import br.com.consigport.central.domain.Convenio;
import br.com.consigport.central.store.InMemoryCentralStore;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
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
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/**
 * Cadastros do painel do Payroll Hub: benefici\u00e1rios e conv\u00e9nios sobre o
 * estado em mem\u00f3ria do mock.
 *
 * <p>Endpoints apenas do ambiente DEV/MOCK: mesmo que a assinatura HMAC n\u00e3o
 * seja exigida aqui, o painel n\u00e3o existe em produ\u00e7\u00e3o
 * ({@code MOCK_PANEL_ENABLED=false} desativa todas as rotas {@code /_panel/*}).
 */
@RestController
@RequestMapping("/_panel")
@Tag(name = "Panel", description = "Cadastros do painel do Payroll Hub (somente DEV/MOCK)")
public class PanelCadastrosController {

  private final InMemoryCentralStore store;

  public PanelCadastrosController(InMemoryCentralStore store) {
    this.store = store;
  }

  /**
   * Lists beneficiaries, optionally filtered by a free-text query (id, name or CPF)
   * and/or by agreement id.
   */
  @GetMapping("/beneficiarios")
  @Operation(summary = "Lista benefici\u00e1rios cadastrados")
  public List<BeneficiarioListItem> listar(
      @Parameter(description = "Busca livre por ID, nome ou CPF") @RequestParam(required = false) String q,
      @Parameter(description = "Filtra por conv\u00eanio (AGR-001..AGR-005)") @RequestParam(required = false) String convenio) {
    String termo = q == null ? "" : q.trim().toLowerCase();
    return store.beneficiarios().stream()
        .filter(beneficiario -> convenio == null || beneficiario.convenioIds().contains(convenio))
        .filter(beneficiario -> termo.isEmpty()
            || matches(beneficiario.id(), termo)
            || matches(beneficiario.name(), termo)
            || matches(beneficiario.cpf(), termo))
        .map(beneficiario -> new BeneficiarioListItem(
            beneficiario.id(),
            beneficiario.name(),
            beneficiario.cpf(),
            beneficiario.convenioIds(),
            beneficiario.createdAt(),
            store.agendaDe(beneficiario.id()).size()))
        .toList();
  }

  private static boolean matches(String valor, String termo) {
    return valor.toLowerCase().contains(termo);
  }

  /** Registers a new beneficiary. Duplicate identifier answers {@code 409}. */
  @PostMapping("/beneficiarios")
  @Operation(summary = "Cadastra um benefici\u00e1rio")
  @ResponseStatus(HttpStatus.CREATED)
  public ResponseEntity<Beneficiario> cadastrar(@Valid @RequestBody BeneficiarioRequest request) {
    Beneficiario novo =
        new Beneficiario(
            request.id(),
            request.name(),
            request.cpf(),
            request.convenioIds() == null ? List.of() : request.convenioIds(),
            Instant.now());
    if (!store.cadastrarBeneficiario(novo)) {
      throw new CentralException(
          HttpStatus.CONFLICT,
          "BENEFICIARIO_DUPLICADO",
          "O identificador %s j\u00e1 est\u00e1 cadastrado.".formatted(request.id()));
    }
    URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(novo.id()).toUri();
    return ResponseEntity.created(location).body(novo);
  }

  /** Edits name, CPF and enrolled agreements of an existing beneficiary. */
  @PutMapping("/beneficiarios/{id}")
  @Operation(summary = "Edita nome, CPF e conv\u00e9nios de um benefici\u00e1rio")
  public Beneficiario atualizar(@PathVariable String id, @Valid @RequestBody BeneficiarioRequest request) {
    if (!request.id().equals(id)) {
      throw new CentralException(
          HttpStatus.BAD_REQUEST, "REQUISICAO_INVALIDA", "O identificador do corpo confere com o da URL.");
    }
    Beneficiario existente =
        store.beneficiario(id).orElseThrow(() -> new CentralException(HttpStatus.NOT_FOUND, "BENEFICIARIO_NAO_ENCONTRADO", "Benefici\u00e1rio n\u00e3o encontrado."));
    Beneficiario atualizado =
        new Beneficiario(id, request.name(), request.cpf(), convenios(request), existente.createdAt());
    if (!store.atualizarBeneficiario(id, atualizado)) {
      throw new CentralException(HttpStatus.NOT_FOUND, "BENEFICIARIO_NAO_ENCONTRADO", "Benefici\u00e1rio n\u00e3o encontrado.");
    }
    return atualizado;
  }

  private List<String> convenios(BeneficiarioRequest request) {
    return request.convenioIds() == null ? List.of() : request.convenioIds();
  }

  /**
   * Removes a beneficiary. Refused with {@code 409} when installments or authorizations
   * still reference it, naming the blocking records.
   */
  @DeleteMapping("/beneficiarios/{id}")
  @Operation(summary = "Remove um benefici\u00e1rio, bloqueado quando referenciado")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void remover(@PathVariable String id) {
    InMemoryCentralStore.Remocao remocao = store.removerBeneficiario(id);
    if (remocao.removida()) {
      return;
    }
    if (remocao.parcelas().isEmpty() && remocao.autorizacoes().isEmpty()) {
      throw new CentralException(HttpStatus.NOT_FOUND, "BENEFICIARIO_NAO_ENCONTRADO", "Benefici\u00e1rio n\u00e3o encontrado.");
    }
    StringBuilder mensagem = new StringBuilder("N\u00e3o \u00e9 poss\u00edvel remover o benefici\u00e1rio ").append(id).append(": ");
    boolean primeiro = true;
    for (String parcela : remocao.parcelas()) {
      if (!primeiro) {
        mensagem.append(", ");
      }
      mensagem.append("parcela ").append(parcela);
      primeiro = false;
    }
    for (String autorizacao : remocao.autorizacoes()) {
      if (!primeiro) {
        mensagem.append(", ");
      }
      mensagem.append("autoriza\u00e7\u00e3o ").append(autorizacao);
      primeiro = false;
    }
    mensagem.append(". Quite ou remova esses registros primeiro.");
    throw new CentralException(HttpStatus.CONFLICT, "BENEFICIARIO_REFERENCIADO", mensagem.toString());
  }

  /** Lists all agreements (conv\u00e9nios). */
  @GetMapping("/convenios")
  @Operation(summary = "Lista conv\u00eanios cadastrados")
  public List<Convenio> convenios() {
    return store.convenios();
  }
}
