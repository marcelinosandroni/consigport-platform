package br.com.consigport.central.security;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.consigport.central.api.AdminController;
import br.com.consigport.central.api.AgendaController;
import br.com.consigport.central.api.ApiExceptionHandler;
import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.store.IdempotencyRegistry;
import br.com.consigport.central.store.InMemoryCentralStore;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/**
 * Cobre o filtro HMAC no modo sem validação ({@code mock.hmac.enabled=false}), que é o
 * caminho usado pelos testes focados: ele segue consumindo o corpo canônico, inclusive
 * recusando um corpo que não é JSON, e devolve a cadeia nos caminhos abertos.
 */
class HmacFilterValidacaoTests {

  private static final String SECRET = "consigport-hmac-test-secret-2026";

  private InMemoryCentralStore store;
  private MockMvc mvc;

  @BeforeEach
  void resetState() {
    store =
        new InMemoryCentralStore(
            new IdempotencyRegistry(), new ChaosPolicy(6000L, 50L));
    HmacFilter filtro =
        new HmacFilter(new HmacValidator(SECRET, 300), false, new ObjectMapper().findAndRegisterModules());
    mvc =
        MockMvcBuilders.standaloneSetup(
                new AgendaController(store, new ChaosPolicy(6000L, 50L)), new AdminController(store))
            .addFilter(filtro)
            .setControllerAdvice(new ApiExceptionHandler())
            .build();
  }

  @Test
  void corpoQueNaoEhJsonEhRecusadoComQuatrocentos() throws Exception {
    mvc.perform(
            post("/autorizacoes")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{nao-e-json"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.codigo").value("REQUISICAO_INVALIDA"));
  }

  @Test
  @DisplayName("Um caminho protegido com query passa o corpo canônico adiante")
  void caminhoProtegidoComQueryChegaAoController() throws Exception {
    mvc.perform(get("/beneficiarios/BEN-001/agenda").param("x", "1"))
        .andExpect(status().isForbidden());
  }

  @Test
  void caminhoAbertoNaoEhFiltrado() throws Exception {
    mvc.perform(get("/_admin/state"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.beneficiarios").exists());
  }
}