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

/** Covers the panel registry endpoints: beneficiaries and agreements. */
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
    mvc.perform(get("/_panel/beneficiarios"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(6)))
        .andExpect(jsonPath("$[0].id").value("BEN-001"))
        .andExpect(jsonPath("$[0].name").value("Jo\u00e3o da Silva"))
        .andExpect(jsonPath("$[0].cpf").value("111.222.333-44"))
        .andExpect(jsonPath("$[0].installmentCount").value(3));

    mvc.perform(get("/_panel/convenios"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(5)))
        .andExpect(jsonPath("$[0].id").value("AGR-001"))
        .andExpect(jsonPath("$[0].name").value("Conv\u00eanio Folha A"));
  }

  @Test
  void freeTextSearchFiltersByIdNameAndCpf() throws Exception {
    String filtrado = mvc.perform(get("/_panel/beneficiarios").param("q", "BEN-002")).andReturn().getResponse().getContentAsString();
    org.junit.jupiter.api.Assertions.assertTrue(filtrado.contains("\"id\":\"BEN-002\""), filtrado);
    org.junit.jupiter.api.Assertions.assertTrue(filtrado.contains("\"name\":\"Maria Oliveira Santos\""), filtrado);

    String margem = mvc.perform(get("/_panel/beneficiarios").param("q", "margem")).andReturn().getResponse().getContentAsString();
    org.junit.jupiter.api.Assertions.assertTrue(margem.contains("\"id\":\"BEN-MARGIN\""), margem);

    String cpf = mvc.perform(get("/_panel/beneficiarios").param("q", "222.333")).andReturn().getResponse().getContentAsString();
    org.junit.jupiter.api.Assertions.assertTrue(cpf.contains("\"id\":\"BEN-002\""), cpf);
  }

  @Test
  void convenioFilterShowsOnlyEnrolledBeneficiaries() throws Exception {
    mvc.perform(get("/_panel/beneficiarios").param("convenio", "AGR-001"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(2)))
        .andExpect(jsonPath("$[*].id", hasItem("BEN-001")))
        .andExpect(jsonPath("$[*].id", hasItem("BEN-003")));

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

    mvc.perform(get("/_panel/beneficiarios"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(7)))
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

    mvc.perform(get("/_panel/beneficiarios")).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(6)));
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
        {"id":"BEN-002","name":"Maria da Silva","cpf":"333.333.333-33","convenioIds":["AGR-001","AGR-005"]}
        """;
    var resultado = mvc.perform(put("/_panel/beneficiarios/BEN-002").contentType(MediaType.APPLICATION_JSON).content(body)).andReturn();
    String atualizado = resultado.getResponse().getContentAsString();
    org.junit.jupiter.api.Assertions.assertEquals(200, resultado.getResponse().getStatus(), atualizado);
    org.junit.jupiter.api.Assertions.assertTrue(atualizado.contains("\"name\":\"Maria da Silva\""), atualizado);
    org.junit.jupiter.api.Assertions.assertTrue(atualizado.contains("\"cpf\":\"333.333.333-33\""), atualizado);

    String depois = mvc.perform(get("/_panel/beneficiarios")).andReturn().getResponse().getContentAsString();
    org.junit.jupiter.api.Assertions.assertTrue(depois.contains("\"id\":\"BEN-002\""), depois);
    org.junit.jupiter.api.Assertions.assertTrue(depois.contains("\"name\":\"Maria da Silva\""), depois);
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
    mvc.perform(delete("/_panel/beneficiarios/BEN-002")).andExpect(status().isNoContent());
    mvc.perform(get("/_panel/beneficiarios")).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(5)));
  }

  @Test
  void deleteReferencedBeneficiaryIsRefusedAndNamesTheBlockingRecords() throws Exception {
    mvc.perform(delete("/_panel/beneficiarios/BEN-001"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.codigo").value("BENEFICIARIO_REFERENCIADO"))
        .andExpect(jsonPath("$.mensagem").value(
            "N\u00e3o \u00e9 poss\u00edvel remover o benefici\u00e1rio BEN-001: parcela PAR-001, parcela PAR-002, parcela PAR-003. Quite ou remova esses registros primeiro."));
    mvc.perform(get("/_panel/beneficiarios")).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(6)));
  }

  @Test
  void deleteUnknownBeneficiaryIsNotFound() throws Exception {
    mvc.perform(delete("/_panel/beneficiarios/BEN-DESCONHECIDO"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.codigo").value("BENEFICIARIO_NAO_ENCONTRADO"));
  }

  @Test
  void resetRestoresTheSeedFixtures() throws Exception {
    mvc.perform(delete("/_panel/beneficiarios/BEN-002")).andExpect(status().isNoContent());
    mvc.perform(post("/_admin/reset")).andExpect(status().isNoContent());
    mvc.perform(get("/_panel/beneficiarios"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(6)))
        .andExpect(jsonPath("$[*].id", hasItem("BEN-002")))
        .andExpect(jsonPath("$[*].name", hasItem("Maria Oliveira Santos")));
    mvc.perform(get("/_panel/convenios")).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(5)));
  }
}
