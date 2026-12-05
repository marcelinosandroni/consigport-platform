package br.com.consigport.adapters.out.central;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

/**
 * The canonical forms of the signer, beyond the shared vector.
 *
 * <p>The vector proves the happy path; these tests prove the guards of the signer — a
 * secret that is missing, a body that is not JSON — and the canonicalization of the
 * payloads that are not a JSON object.
 */
class HmacSignerCanonicalFormsTest {

  private final HmacSigner signer = new HmacSigner("consigport-hmac-test-secret-2026");

  @Nested
  @DisplayName("the secret")
  class Secret {

    @Test
    @DisplayName("refuses a null secret")
    void refusesANullSecret() {
      assertThatThrownBy(() -> new HmacSigner(null))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("secret must not be blank");
    }

    @Test
    @DisplayName("refuses a blank secret")
    void refusesABlankSecret() {
      assertThatThrownBy(() -> new HmacSigner("   "))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("secret must not be blank");
    }
  }

  @Test
  @DisplayName("an empty body when there is no body at all")
  void canonicalizesTheAbsenceOfABody() {
    assertThat(signer.canonicalBody(null)).isEmpty();
    assertThat(signer.canonicalBody("")).isEmpty();
    assertThat(signer.canonicalBody("   ")).isEmpty();
  }

  @Test
  @DisplayName("a body that is not a JSON object as it is")
  void canonicalizesABodyThatIsNotAnObject() {
    assertThat(signer.canonicalBody("[1,2]")).isEqualTo("[1,2]");
    assertThat(signer.canonicalBody("\"just-a-string\"")).isEqualTo("\"just-a-string\"");
    assertThat(signer.canonicalBody("42")).isEqualTo("42");
  }

  @Test
  @DisplayName("the failure of a body that is not JSON")
  void refusesABodyThatIsNotJson() {
    assertThatThrownBy(() -> signer.canonicalBody("not json at all"))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("body is not valid JSON")
        .hasCauseInstanceOf(com.fasterxml.jackson.core.JsonProcessingException.class);
  }

  @Test
  @DisplayName("the keys of a payload sorted, the nested ones too")
  void sortsTheKeysOfThePayloadWhenItIsSerialized() {
    Map<String, Object> nested = new LinkedHashMap<>();
    nested.put("zeta", 3);
    nested.put("alpha", 4);
    Map<String, Object> payload = new LinkedHashMap<>();
    payload.put("second", "two");
    payload.put("first", nested);

    assertThat(signer.canonicalJson(payload))
        .isEqualTo("{\"first\":{\"alpha\":4,\"zeta\":3},\"second\":\"two\"}");
  }

  @Test
  @DisplayName("the same signature whatever the shape of the payload")
  void signsTheSamePayloadWhateverItsJavaType() {
    String canonical = signer.canonicalJson(Map.of("beneficiarioId", "BEN-001"));

    assertThat(canonical).isEqualTo("{\"beneficiarioId\":\"BEN-001\"}");
    assertThat(signer.sign("POST", "/operacoes-portabilidade", 1795435205, canonical))
        .isEqualTo(
            signer.sign(
                "POST",
                "/operacoes-portabilidade",
                1795435205,
                "{\"beneficiarioId\":\"BEN-001\"}"));
  }

  @Test
  @DisplayName("the SHA-256 of a value in lowercase hexadecimal")
  void hashesAValueInLowercaseHexadecimal() {
    assertThat(signer.sha256Hex(""))
        .isEqualTo("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  }
}