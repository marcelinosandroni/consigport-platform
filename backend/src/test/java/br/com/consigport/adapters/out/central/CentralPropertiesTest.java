package br.com.consigport.adapters.out.central;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

/**
 * The configuration of the integration with the Central.
 *
 * <p>The record validates itself when it is built: every value that the environment
 * must provide is proven alone, with the message of the rule it broke, and the
 * boundary values that are still accepted are proven too.
 */
class CentralPropertiesTest {

  private static final String BASE_URL = "http://localhost:9090";
  private static final String HMAC_SECRET = "consigport-hmac-test-secret-2026";

  @Test
  @DisplayName("the values it was built with")
  void keepsTheValuesItWasBuiltWith() {
    CentralProperties properties =
        new CentralProperties(
            BASE_URL,
            HMAC_SECRET,
            5,
            Duration.ofMillis(500),
            Duration.ofSeconds(1),
            Duration.ofSeconds(2),
            Duration.ofSeconds(3));

    assertThat(properties.baseUrl()).isEqualTo(BASE_URL);
    assertThat(properties.hmacSecret()).isEqualTo(HMAC_SECRET);
    assertThat(properties.maxAttempts()).isEqualTo(5);
    assertThat(properties.retryDelay()).isEqualTo(Duration.ofMillis(500));
    assertThat(properties.connectTimeout()).isEqualTo(Duration.ofSeconds(1));
    assertThat(properties.readTimeout()).isEqualTo(Duration.ofSeconds(2));
    assertThat(properties.pollInterval()).isEqualTo(Duration.ofSeconds(3));
  }

  @Test
  @DisplayName("the boundary values of the timeouts and of the attempts")
  void acceptsTheBoundaryValues() {
    CentralProperties properties =
        new CentralProperties(
            BASE_URL,
            HMAC_SECRET,
            1,
            Duration.ZERO,
            Duration.ZERO,
            Duration.ZERO,
            Duration.ofMillis(1));

    assertThat(properties.maxAttempts()).isEqualTo(1);
    assertThat(properties.retryDelay()).isZero();
    assertThat(properties.connectTimeout()).isZero();
    assertThat(properties.readTimeout()).isZero();
    assertThat(properties.pollInterval()).isEqualTo(Duration.ofMillis(1));
  }

  @Nested
  @DisplayName("the base URL")
  class BaseUrl {

    @Test
    @DisplayName("refuses a null base URL")
    void refusesANullBaseUrl() {
      assertThatThrownBy(
              () ->
                  new CentralProperties(
                      null,
                      HMAC_SECRET,
                      3,
                      Duration.ofMillis(500),
                      Duration.ofSeconds(1),
                      Duration.ofSeconds(2),
                      Duration.ofSeconds(3)))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("baseUrl must not be blank");
    }

    @Test
    @DisplayName("refuses a blank base URL")
    void refusesABlankBaseUrl() {
      assertThatThrownBy(
              () ->
                  new CentralProperties(
                      "   ",
                      HMAC_SECRET,
                      3,
                      Duration.ofMillis(500),
                      Duration.ofSeconds(1),
                      Duration.ofSeconds(2),
                      Duration.ofSeconds(3)))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("baseUrl must not be blank");
    }
  }

  @Nested
  @DisplayName("the secret of the HMAC")
  class HmacSecret {

    @Test
    @DisplayName("refuses a null secret")
    void refusesANullSecret() {
      assertThatThrownBy(
              () ->
                  new CentralProperties(
                      BASE_URL,
                      null,
                      3,
                      Duration.ofMillis(500),
                      Duration.ofSeconds(1),
                      Duration.ofSeconds(2),
                      Duration.ofSeconds(3)))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("hmacSecret must not be blank");
    }

    @Test
    @DisplayName("refuses a blank secret")
    void refusesABlankSecret() {
      assertThatThrownBy(
              () ->
                  new CentralProperties(
                      BASE_URL,
                      " ",
                      3,
                      Duration.ofMillis(500),
                      Duration.ofSeconds(1),
                      Duration.ofSeconds(2),
                      Duration.ofSeconds(3)))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("hmacSecret must not be blank");
    }
  }

  @Test
  @DisplayName("refuses an attempt count below one")
  void refusesAnAttemptCountBelowOne() {
    assertThatThrownBy(
            () ->
                new CentralProperties(
                    BASE_URL,
                    HMAC_SECRET,
                    0,
                    Duration.ofMillis(500),
                    Duration.ofSeconds(1),
                    Duration.ofSeconds(2),
                    Duration.ofSeconds(3)))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("maxAttempts must be at least 1");
  }

  @Nested
  @DisplayName("the retry delay")
  class RetryDelay {

    @Test
    @DisplayName("refuses a null retry delay")
    void refusesANullRetryDelay() {
      assertThatThrownBy(
              () ->
                  new CentralProperties(
                      BASE_URL,
                      HMAC_SECRET,
                      3,
                      null,
                      Duration.ofSeconds(1),
                      Duration.ofSeconds(2),
                      Duration.ofSeconds(3)))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("retryDelay must not be negative");
    }

    @Test
    @DisplayName("refuses a negative retry delay")
    void refusesANegativeRetryDelay() {
      assertThatThrownBy(
              () ->
                  new CentralProperties(
                      BASE_URL,
                      HMAC_SECRET,
                      3,
                      Duration.ofSeconds(-1),
                      Duration.ofSeconds(1),
                      Duration.ofSeconds(2),
                      Duration.ofSeconds(3)))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("retryDelay must not be negative");
    }
  }

  @Nested
  @DisplayName("the connect timeout")
  class ConnectTimeout {

    @Test
    @DisplayName("refuses a null connect timeout")
    void refusesANullConnectTimeout() {
      assertThatThrownBy(
              () ->
                  new CentralProperties(
                      BASE_URL,
                      HMAC_SECRET,
                      3,
                      Duration.ofMillis(500),
                      null,
                      Duration.ofSeconds(2),
                      Duration.ofSeconds(3)))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("connectTimeout must not be negative");
    }

    @Test
    @DisplayName("refuses a negative connect timeout")
    void refusesANegativeConnectTimeout() {
      assertThatThrownBy(
              () ->
                  new CentralProperties(
                      BASE_URL,
                      HMAC_SECRET,
                      3,
                      Duration.ofMillis(500),
                      Duration.ofSeconds(-1),
                      Duration.ofSeconds(2),
                      Duration.ofSeconds(3)))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("connectTimeout must not be negative");
    }
  }

  @Nested
  @DisplayName("the read timeout")
  class ReadTimeout {

    @Test
    @DisplayName("refuses a null read timeout")
    void refusesANullReadTimeout() {
      assertThatThrownBy(
              () ->
                  new CentralProperties(
                      BASE_URL,
                      HMAC_SECRET,
                      3,
                      Duration.ofMillis(500),
                      Duration.ofSeconds(1),
                      null,
                      Duration.ofSeconds(3)))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("readTimeout must not be negative");
    }

    @Test
    @DisplayName("refuses a negative read timeout")
    void refusesANegativeReadTimeout() {
      assertThatThrownBy(
              () ->
                  new CentralProperties(
                      BASE_URL,
                      HMAC_SECRET,
                      3,
                      Duration.ofMillis(500),
                      Duration.ofSeconds(1),
                      Duration.ofSeconds(-1),
                      Duration.ofSeconds(3)))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("readTimeout must not be negative");
    }
  }

  @Nested
  @DisplayName("the poll interval")
  class PollInterval {

    @Test
    @DisplayName("refuses a null poll interval")
    void refusesANullPollInterval() {
      assertThatThrownBy(
              () ->
                  new CentralProperties(
                      BASE_URL,
                      HMAC_SECRET,
                      3,
                      Duration.ofMillis(500),
                      Duration.ofSeconds(1),
                      Duration.ofSeconds(2),
                      null))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("pollInterval must be positive");
    }

    @Test
    @DisplayName("refuses a negative poll interval")
    void refusesANegativePollInterval() {
      assertThatThrownBy(
              () ->
                  new CentralProperties(
                      BASE_URL,
                      HMAC_SECRET,
                      3,
                      Duration.ofMillis(500),
                      Duration.ofSeconds(1),
                      Duration.ofSeconds(2),
                      Duration.ofSeconds(-1)))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("pollInterval must be positive");
    }

    @Test
    @DisplayName("refuses a zero poll interval")
    void refusesAZeroPollInterval() {
      assertThatThrownBy(
              () ->
                  new CentralProperties(
                      BASE_URL,
                      HMAC_SECRET,
                      3,
                      Duration.ofMillis(500),
                      Duration.ofSeconds(1),
                      Duration.ofSeconds(2),
                      Duration.ZERO))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("pollInterval must be positive");
    }
  }
}