package br.com.consigport.domain.shared;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/**
 * Invariants of the {@link Cpf} value object.
 *
 * <p>The number is normalized to its eleven digits in the constructor and the check
 * digits are part of the contract: a malformed value never reaches the domain.
 */
class CpfTest {

  @Test
  void keepsAValidNumberAsItsElevenDigits() {
    assertThat(new Cpf("52998224725").value()).isEqualTo("52998224725");
  }

  @Test
  void stripsTheMaskAndConvergesOnTheSameValue() {
    Cpf masked = new Cpf("529.982.247-25");

    assertThat(masked.value()).isEqualTo("52998224725");
    assertThat(masked).isEqualTo(new Cpf("52998224725"));
  }

  @Test
  void ignoresSurroundingWhitespace() {
    assertThat(new Cpf(" 529.982.247-25 ").value()).isEqualTo("52998224725");
  }

  @Test
  void printsTheNormalizedNumber() {
    assertThat(new Cpf("529.982.247-25")).hasToString("52998224725");
  }

  @Test
  void comparesByNormalizedValue() {
    assertThat(new Cpf("529.982.247-25")).isEqualTo(new Cpf("52998224725"));
    assertThat(new Cpf("52998224725")).isNotEqualTo(new Cpf("11144477735"));
  }

  @Test
  void acceptsASecondKnownNumber() {
    assertThat(new Cpf("111.444.777-35").value()).isEqualTo("11144477735");
  }

  @Test
  void rejectsAFirstCheckDigitThatDoesNotMatch() {
    assertThatThrownBy(() -> new Cpf("52998224735"))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("cpf has an invalid check digit");
  }

  @Test
  void rejectsASecondCheckDigitThatDoesNotMatch() {
    assertThatThrownBy(() -> new Cpf("52998224724"))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("cpf has an invalid check digit");
  }

  @Test
  void rejectsASequenceOfTheSameDigit() {
    assertThatThrownBy(() -> new Cpf("11111111111"))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("cpf must not repeat the same digit");
  }

  @Test
  void rejectsARepeatedSequenceEvenWhenMasked() {
    assertThatThrownBy(() -> new Cpf("000.000.000-00"))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("cpf must not repeat the same digit");
  }

  @Test
  void rejectsNumbersShorterOrLongerThanElevenDigits() {
    assertThatThrownBy(() -> new Cpf("5299822472"))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("cpf must have 11 digits");
    assertThatThrownBy(() -> new Cpf("529982247250"))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("cpf must have 11 digits");
  }

  @Test
  void rejectsANullNumber() {
    assertThatThrownBy(() -> new Cpf(null))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("cpf must not be blank");
  }

  @ParameterizedTest
  @ValueSource(strings = {"", "   "})
  void rejectsABlankNumber(String raw) {
    assertThatThrownBy(() -> new Cpf(raw))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("cpf must not be blank");
  }

  @ParameterizedTest
  @ValueSource(strings = {"5299822472a", "abc", "529-982-247-25a"})
  void rejectsCharactersThatAreNotDigits(String raw) {
    assertThatThrownBy(() -> new Cpf(raw))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("cpf must have only digits");
  }
}
