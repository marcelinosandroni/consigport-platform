package br.com.consigport.domain.shared;

/**
 * Cadastro de Pessoas Físicas (CPF), the Brazilian individual taxpayer number.
 *
 * <p>A strong type in place of a loose {@code String}. The raw text may arrive masked
 * ({@code 529.982.247-25}) and is normalized to the eleven digits, so the check digits
 * are verified once, at the boundary, and every later comparison is by value.
 */
public record Cpf(String value) {

  private static final int LENGTH = 11;
  private static final int FIRST_CHECK_DIGIT_WEIGHT = 10;
  private static final int SECOND_CHECK_DIGIT_WEIGHT = 11;

  /**
   * Validates and normalizes the number.
   *
   * @param value the raw number, masked or not
   * @throws IllegalArgumentException when the number is blank, carries a character
   *     other than a digit or a mask separator, does not have eleven digits, repeats the
   *     same digit eleven times, or fails the check digit verification
   */
  public Cpf {
    if (value == null || value.isBlank()) {
      throw new IllegalArgumentException("cpf must not be blank");
    }
    String digits = value.trim().replace(".", "").replace("-", "");
    if (!isMadeOfDigits(digits)) {
      throw new IllegalArgumentException("cpf must have only digits");
    }
    if (digits.length() != LENGTH) {
      throw new IllegalArgumentException("cpf must have 11 digits");
    }
    if (hasASingleRepeatedDigit(digits)) {
      throw new IllegalArgumentException("cpf must not repeat the same digit");
    }
    if (!hasValidCheckDigits(digits)) {
      throw new IllegalArgumentException("cpf has an invalid check digit");
    }
    value = digits;
  }

  /**
   * Returns the normalized number, without the mask separators.
   *
   * @return the eleven digits
   */
  @Override
  public String toString() {
    return value;
  }

  private static boolean isMadeOfDigits(String value) {
    return value.chars().allMatch(character -> character >= '0' && character <= '9');
  }

  private static boolean hasASingleRepeatedDigit(String digits) {
    return digits.chars().distinct().count() == 1;
  }

  private static boolean hasValidCheckDigits(String digits) {
    return checkDigit(digits, FIRST_CHECK_DIGIT_WEIGHT) == digits.charAt(9) - '0'
        && checkDigit(digits, SECOND_CHECK_DIGIT_WEIGHT) == digits.charAt(10) - '0';
  }

  /**
   * Computes one check digit over the leading digits.
   *
   * <p>The weights run from {@code weight} down to 2, over the first {@code weight - 1}
   * digits: module 11 of the weighted sum, zero when the remainder is lower than two.
   */
  private static int checkDigit(String digits, int weight) {
    int sum = 0;
    for (int index = 0; index < weight - 1; index++) {
      sum += (digits.charAt(index) - '0') * (weight - index);
    }
    int remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  }
}
