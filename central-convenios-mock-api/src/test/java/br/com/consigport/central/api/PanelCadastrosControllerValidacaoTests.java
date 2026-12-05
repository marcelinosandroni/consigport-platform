package br.com.consigport.central.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.store.IdempotencyRegistry;
import br.com.consigport.central.store.InMemoryCentralStore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/**
 * Cobre as recusas de {@code PUT /_panel/beneficiarios/{id}} que o CRUD feliz não
 * alcança: identificador do corpo divergente da URL e corpo sem a lista de convênios.
 */
class PanelCadastrosControllerValidacaoTests {

  private InMemoryCentralStore store;
  private MockMvc mvc;

  @BeforeEach
  void resetState() {
    store = new InMemoryCentralStore(new IdempotencyRegistry(), new ChaosPolicy(6000L, 50L));
    mvc =
        MockMvcBuilders.standaloneSetup(new PanelCadastrosController(store))
            .setControllerAdvice(new ApiExceptionHandler())
            .build();
  }

  @Test
  void identificadorDoCorpoDivergenteDaUrlEhRecusado() throws Exception {
    mvc.perform(
            put("/_panel/beneficiarios/BEN-001")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"id\":\"BEN-999\",\"name\":\"Outro Nome\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.codigo").value("REQUISICAO_INVALIDA"));
  }

  @Test
  @DisplayName("Uma edição sem lista de convênios grava lista vazia")
  void edicaoSemConveniosGravaListaVazia() throws Exception {
    mvc.perform(
            put("/_panel/beneficiarios/BEN-001")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"id\":\"BEN-001\",\"name\":\"Maria Editada\",\"cpf\":\"111.111.111-11\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.name").value("Maria Editada"))
        .andExpect(jsonPath("$.convenioIds").isEmpty());
  }
}