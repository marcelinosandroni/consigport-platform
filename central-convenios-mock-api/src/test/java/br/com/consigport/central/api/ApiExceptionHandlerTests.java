package br.com.consigport.central.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
 * Cobre o conselheiro de exceções nos dois caminhos que os testes de controller não
 * alcançam: o corpo ilegível e a violação de tamanho máximo de um campo.
 */
class ApiExceptionHandlerTests {

  private MockMvc mvc;

  @BeforeEach
  void resetState() {
    mvc =
        MockMvcBuilders.standaloneSetup(
                new AuthorizationController(
                    new InMemoryCentralStore(
                        new IdempotencyRegistry(), new ChaosPolicy(6000L, 50L))))
            .setControllerAdvice(new ApiExceptionHandler())
            .build();
  }

  @Test
  void corpoIlegivelRespondeQuatrocentos() throws Exception {
    mvc.perform(
            post("/autorizacoes")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{beneficiarioId: }"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.codigo").value("REQUISICAO_INVALIDA"))
        .andExpect(jsonPath("$.mensagem").value("Requisição inválida."));
  }

  @Test
  @DisplayName("Um campo acima do tamanho máximo é recusado com mensagem própria")
  void campoAcimaDoTamanhoMaximoEhRecusado() throws Exception {
    String longo = "B".repeat(65);

    mvc.perform(
            post("/autorizacoes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"beneficiarioId\":\"%s\",\"convenioId\":\"AGR-001\"}".formatted(longo)))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.codigo").value("REQUISICAO_INVALIDA"))
        .andExpect(jsonPath("$.mensagem").value("O campo beneficiarioId excede o tamanho máximo."));
  }
}