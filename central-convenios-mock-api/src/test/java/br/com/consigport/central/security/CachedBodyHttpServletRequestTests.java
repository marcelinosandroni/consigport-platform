package br.com.consigport.central.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import jakarta.servlet.ServletInputStream;
import java.io.BufferedReader;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

/**
 * Cobre o wrapper que mantém o corpo legível depois de o filtro HMAC o ter consumido:
 * leitura byte a byte, em bloco e via {@code getReader}, mais o contrato de stream
 * síncrono ({@code isFinished}, {@code isReady} e a recusa de leitura assíncrona).
 */
class CachedBodyHttpServletRequestTests {

  private static CachedBodyHttpServletRequest corpo(String conteudo) {
    MockHttpServletRequest original = new MockHttpServletRequest("POST", "/autorizacoes");
    return new CachedBodyHttpServletRequest(original, conteudo.getBytes(StandardCharsets.UTF_8));
  }

  @Test
  void corpoPodeSerLidoByteAByteEDepoisEmBloco() throws Exception {
    CachedBodyHttpServletRequest requisicao = corpo("{\"beneficiarioId\":\"BEN-001\"}");
    ServletInputStream stream = requisicao.getInputStream();

    assertThat(stream.isReady()).isTrue();
    assertThat(stream.isFinished()).isFalse();

    assertThat(stream.read()).isEqualTo((int) '{');
    assertThat(stream.isFinished()).isFalse();

    byte[] resto = stream.readAllBytes();
    assertThat(new String(resto, StandardCharsets.UTF_8))
        .isEqualTo("\"beneficiarioId\":\"BEN-001\"}");
    assertThat(stream.isFinished()).isTrue();
  }

  @Test
  void leituraAssincronaNaoEhSuportada() throws Exception {
    ServletInputStream stream = corpo("{}").getInputStream();

    assertThatThrownBy(() -> stream.setReadListener(null))
        .isInstanceOf(UnsupportedOperationException.class)
        .hasMessageContaining("Leitura assíncrona não suportada no mock.");
  }

  @Test
  @DisplayName("O reader devolve o mesmo corpo já consumido")
  void readerDevolveOCorpo() throws Exception {
    CachedBodyHttpServletRequest requisicao = corpo("{\"a\":1}");

    try (BufferedReader reader = requisicao.getReader()) {
      assertThat(reader.readLine()).isEqualTo("{\"a\":1}");
    }
  }
}