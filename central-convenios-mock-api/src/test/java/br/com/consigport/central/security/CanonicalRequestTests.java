package br.com.consigport.central.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Cobre a forma canônica assinada pelo HMAC: corpo vazio, corpo que não é objeto,
 * corpo inválido e o formato da string canônica.
 */
class CanonicalRequestTests {

  @Test
  void corpoVazioOuEmBrancoNaoTemFormaCanonica() {
    assertThat(CanonicalRequest.canonicalJson(null)).isEmpty();
    assertThat(CanonicalRequest.canonicalJson("")).isEmpty();
    assertThat(CanonicalRequest.canonicalJson("   ")).isEmpty();
  }

  @Test
  void corpoObjetoTemChavesOrdenadasESemAssinatura() {
    String canonico =
        CanonicalRequest.canonicalJson(
            "{\"b\":2,\"a\":1,\"assinatura\":\"cfd6a19397032e89d21d7a0321725f71ae78985c6cfdfd71eef2d01d5c49510c\"}");

    assertThat(canonico).isEqualTo("{\"a\":1,\"b\":2}");
  }

  @Test
  @DisplayName("Um corpo que não é objeto é devolvido como estiver")
  void corpoQueNaoEhObjetoTemChavesOrdenadas() {
    assertThat(CanonicalRequest.canonicalJson("[3,1,2]")).isEqualTo("[3,1,2]");
    assertThat(CanonicalRequest.canonicalJson("\"texto\"")).isEqualTo("\"texto\"");
  }

  @Test
  void corpoInvalidoEhRecusado() {
    assertThatThrownBy(() -> CanonicalRequest.canonicalJson("{nao-e-json"))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessageContaining("Corpo JSON inválido.");
  }

  @Test
  void sha256HexEhDeterministico() {
    assertThat(CanonicalRequest.sha256Hex(""))
        .isEqualTo("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    assertThat(CanonicalRequest.sha256Hex("ConsigPort"))
        .isEqualTo(CanonicalRequest.sha256Hex("ConsigPort"));
    assertThat(CanonicalRequest.sha256Hex("ConsigPort"))
        .isNotEqualTo(CanonicalRequest.sha256Hex("consigport"));
  }

  @Test
  void stringCanonicaJuntaMetodoCaminhoTimestampEHash() {
    String canonica = CanonicalRequest.canonicalString("POST", "/autorizacoes", 1763592000L, "");

    assertThat(canonica).isEqualTo(
        "POST\n/autorizacoes\n1763592000\n" + CanonicalRequest.sha256Hex(""));
  }
}