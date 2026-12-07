package br.com.consigport.central.api;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.store.IdempotencyRegistry;
import br.com.consigport.central.store.InMemoryCentralStore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/**
 * Cobre os endpoints de cadastro do painel (beneficiários e convênios).
 *
 * <p>Os dados seguem o seed canônico do SDD/ARCHITECTURE.md §4 — quatro
 * cenários de beneficiário: {@code BEN-001} (caminho feliz, 3 parcelas),
 * {@code BEN-REJ}, {@code BEN-MARGIN} e {@code BEN-TIMEOUT}. Todos os seeds
 * têm ao menos uma parcela na agenda, então o "delete sem referência" cria o
 * próprio beneficiário antes de removê-lo.
 */
class PanelCadastrosControllerTests {

  private InMemoryCentralStore store;
  private MockMvc mvc;

  @BeforeEach
  void resetState() {
    store = new InMemoryCentralStore(new IdempotencyRegistry(), new ChaosPolicy(6000L, 50L));
    mvc =
        MockMvcBuilders.standaloneSetup(
                new PanelCadastrosController(store), new AdminController(store))
            .setControllerAdvice(new ApiExceptionHandler())
            .build();
  }

  @Test
  void listReturnsTheSeedBeneficiariesAndAgreements() throws Exception {
    // Seed canônico §4: BEN-001, BEN-REJ, BEN-MARGIN, BEN-TIMEOUT, BEN-NOAUTH.
    mvc.perform(get("/_panel/beneficiarios"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(5)))
        .andExpect(jsonPath("$[*].id", hasItem("BEN-001")))
        .andExpect(jsonPath("$[?(@.id == 'BEN-001')].name", hasItem("Maria Oliveira")))
        .andExpect(jsonPath("$[?(@.id == 'BEN-001')].cpf", hasItem("111.111.111-11")))
        .andExpect(jsonPath("$[?(@.id == 'BEN-001')].installmentCount", hasItem(3)));

    mvc.perform(get("/_panel/convenios"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(5)))
        .andExpect(jsonPath("$[?(@.id == 'AGR-001')].name", hasItem("Conv\u00eanio Folha A")));
  }

  @Test
  void freeTextSearchFiltersByIdNameAndCpf() throws Exception {
    String porId =
        mvc.perform(get("/_panel/beneficiarios").param("q", "BEN-REJ"))
            .andReturn().getResponse().getContentAsString();
    org.junit.jupiter.api.Assertions.assertTrue(porId.contains("\"id\":\"BEN-REJ\""), porId);
    org.junit.jupiter.api.Assertions.assertTrue(porId.contains("\"name\":\"Jo\u00e3o Silva\""), porId);

    String porNome =
        mvc.perform(get("/_panel/beneficiarios").param("q", "carlos"))
            .andReturn().getResponse().getContentAsString();
    org.junit.jupiter.api.Assertions.assertTrue(porNome.contains("\"id\":\"BEN-MARGIN\""), porNome);
    org.junit.jupiter.api.Assertions.assertTrue(porNome.contains("\"name\":\"Carlos Mendes\""), porNome);

    String porCpf =
        mvc.perform(get("/_panel/beneficiarios").param("q", "333.333"))
            .andReturn().getResponse().getContentAsString();
    org.junit.jupiter.api.Assertions.assertTrue(porCpf.contains("\"id\":\"BEN-MARGIN\""), porCpf);
  }

  @Test
  void convenioFilterShowsOnlyEnrolledBeneficiaries() throws Exception {
    // BEN-001 é o único inscrito em AGR-001.
    mvc.perform(get("/_panel/beneficiarios").param("convenio", "AGR-001"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(1)))
        .andExpect(jsonPath("$[*].id", hasItem("BEN-001")));

    mvc.perform(get("/_panel/beneficiarios").param("convenio", "AGR-999"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(0)));
  }

  @Test
  void createBeneficiaryReturnsCreatedAndPersistsIt() throws Exception {
    String body = """
        {"id":"BEN-100","name":"Ana Pereira","cpf":"111.111.111-11","convenioIds":["AGR-002"]}
        """;
    mvc.perform(post("/_panel/beneficiarios").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isCreated())
        .andExpect(header().exists("Location"))
        .andExpect(jsonPath("$.id").value("BEN-100"))
        .andExpect(jsonPath("$.name").value("Ana Pereira"))
        .andExpect(jsonPath("$.cpf").value("111.111.111-11"));

    // 5 do seed + 1 criado.
    mvc.perform(get("/_panel/beneficiarios"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(6)))
        .andExpect(jsonPath("$[*].id", hasItem("BEN-100")));
  }

  @Test
  void duplicateIdIsRejected() throws Exception {
    String body = """
        {"id":"BEN-001","name":"Qualquer","cpf":"000.000.000-00","convenioIds":[]}
        """;
    mvc.perform(post("/_panel/beneficiarios").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.codigo").value("BENEFICIARIO_DUPLICADO"))
        .andExpect(jsonPath("$.mensagem").value("O identificador BEN-001 j\u00e1 est\u00e1 cadastrado."));

    mvc.perform(get("/_panel/beneficiarios"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(5)));
  }

  @Test
  void missingRequiredFieldsIsRejected() throws Exception {
    String body = """
        {"id":"","name":"","cpf":null,"convenioIds":null}
        """;
    mvc.perform(post("/_panel/beneficiarios").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.codigo").value("REQUISICAO_INVALIDA"));
  }

  @Test
  void updateEditsNameCpfAndConvenios() throws Exception {
    String body = """
        {"id":"BEN-REJ","name":"Jo\u00e3o Atualizado","cpf":"222.999.888-77","convenioIds":["AGR-001"]}
        """;
    var resultado =
        mvc.perform(put("/_panel/beneficiarios/BEN-REJ").contentType(MediaType.APPLICATION_JSON).content(body))
            .andReturn();
    String atualizado = resultado.getResponse().getContentAsString();
    org.junit.jupiter.api.Assertions.assertEquals(200, resultado.getResponse().getStatus(), atualizado);
    org.junit.jupiter.api.Assertions.assertTrue(atualizado.contains("\"name\":\"Jo\u00e3o Atualizado\""), atualizado);
    org.junit.jupiter.api.Assertions.assertTrue(atualizado.contains("\"cpf\":\"222.999.888-77\""), atualizado);

    String depois = mvc.perform(get("/_panel/beneficiarios")).andReturn().getResponse().getContentAsString();
    org.junit.jupiter.api.Assertions.assertTrue(depois.contains("\"id\":\"BEN-REJ\""), depois);
    org.junit.jupiter.api.Assertions.assertTrue(depois.contains("\"name\":\"Jo\u00e3o Atualizado\""), depois);
  }

  @Test
  void updateUnknownBeneficiaryIsNotFound() throws Exception {
    mvc.perform(put("/_panel/beneficiarios/BEN-DESCONHECIDO")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"id\":\"BEN-DESCONHECIDO\",\"name\":\"X\",\"cpf\":\"000.000.000-00\",\"convenioIds\":[]}"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.codigo").value("BENEFICIARIO_NAO_ENCONTRADO"));
  }

  @Test
  void deleteUnreferencedBeneficiarySucceeds() throws Exception {
    // Todo seed tem parcela; cria um sem referência e remove.
    String body = """
        {"id":"BEN-200","name":"Sem Parcelas","cpf":"999.999.999-99","convenioIds":[]}
        """;
    mvc.perform(post("/_panel/beneficiarios").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isCreated());

    mvc.perform(delete("/_panel/beneficiarios/BEN-200")).andExpect(status().isNoContent());
    mvc.perform(get("/_panel/beneficiarios"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(5)));
  }

  @Test
  void deleteReferencedBeneficiaryIsRefusedAndNamesTheBlockingRecords() throws Exception {
    // BEN-001 tem PAR-001/002/003: recusado e nomeia os bloqueadores.
    mvc.perform(delete("/_panel/beneficiarios/BEN-001"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.codigo").value("BENEFICIARIO_BLOQUEADO"))
        .andExpect(jsonPath("$.mensagem",
            org.hamcrest.Matchers.containsString("PAR-001")))
        .andExpect(jsonPath("$.mensagem",
            org.hamcrest.Matchers.containsString("PAR-002")))
        .andExpect(jsonPath("$.mensagem",
            org.hamcrest.Matchers.containsString("PAR-003")));
    mvc.perform(get("/_panel/beneficiarios"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(5)));
  }

  @Test
  void deleteUnknownBeneficiaryIsNotFound() throws Exception {
    mvc.perform(delete("/_panel/beneficiarios/BEN-DESCONHECIDO"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.codigo").value("BENEFICIARIO_NAO_ENCONTRADO"));
  }

  @Test
  void resetRestoresTheSeedFixtures() throws Exception {
    String body = """
        {"id":"BEN-100","name":"Ana Pereira","cpf":"111.111.111-11","convenioIds":[]}
        """;
    mvc.perform(post("/_panel/beneficiarios").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isCreated());

    mvc.perform(post("/_admin/reset")).andExpect(status().isNoContent());

    mvc.perform(get("/_panel/beneficiarios"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(5)))
        .andExpect(jsonPath("$[*].id", hasItem("BEN-001")))
        .andExpect(jsonPath("$[*].id", hasItem("BEN-REJ")))
        .andExpect(jsonPath("$[*].name", hasItem("Maria Oliveira")));
    mvc.perform(get("/_panel/convenios"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(5)));
  }
}