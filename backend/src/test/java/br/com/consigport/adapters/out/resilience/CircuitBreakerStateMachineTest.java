package br.com.consigport.adapters.out.resilience;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.consigport.support.MutableClock;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

/**
 * The state machine of the circuit, proven without waiting.
 *
 * <p>The window, the failure threshold, the open duration and the half-open calls are
 * all injected: the transitions of the circuit — closed, open, half-open and closed
 * again — are driven by hand, on both sides of the open duration.
 */
class CircuitBreakerStateMachineTest {

  private static final Instant NOW = Instant.parse("2026-11-27T10:15:30Z");
  private static final Duration OPEN_DURATION = Duration.ofSeconds(10);

  private MutableClock clock;
  private CircuitBreaker circuit;

  @BeforeEach
  void setUp() {
    clock = new MutableClock(NOW);
    circuit = new CircuitBreaker(4, 0.5, OPEN_DURATION, 2, clock);
  }

  @Test
  @DisplayName("the boundary values of every argument of the circuit")
  void acceptsTheBoundaryValues() {
    CircuitBreaker boundary =
        new CircuitBreaker(1, 1.0, Duration.ZERO, 1, clock);

    assertThat(boundary.allowsCall()).isTrue();
    boundary.recordFailure();

    assertThat(boundary.isOpen()).isTrue();
  }

  @Test
  @DisplayName("the window of one call")
  void opensOnTheFirstFailureWhenTheWindowHoldsOneCall() {
    CircuitBreaker tiny = new CircuitBreaker(1, 1.0, OPEN_DURATION, 1, clock);

    tiny.recordSuccess();

    assertThat(tiny.isOpen()).isFalse();

    tiny.recordFailure();

    assertThat(tiny.isOpen()).isTrue();
  }

  @Nested
  @DisplayName("the arguments")
  class Arguments {

    @Test
    @DisplayName("refuses a window smaller than one")
    void refusesAWindowSmallerThanOne() {
      assertThatThrownBy(() -> new CircuitBreaker(0, 0.5, OPEN_DURATION, 3, clock))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("windowSize must be positive");
    }

    @Test
    @DisplayName("refuses a threshold that is not above zero")
    void refusesAThresholdThatIsNotAboveZero() {
      assertThatThrownBy(() -> new CircuitBreaker(10, 0.0, OPEN_DURATION, 3, clock))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("failureThreshold must be between 0 and 1");
    }

    @Test
    @DisplayName("refuses a threshold above one")
    void refusesAThresholdAboveOne() {
      assertThatThrownBy(() -> new CircuitBreaker(10, 1.5, OPEN_DURATION, 3, clock))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("failureThreshold must be between 0 and 1");
    }

    @Test
    @DisplayName("refuses a null open duration")
    void refusesANullOpenDuration() {
      assertThatThrownBy(() -> new CircuitBreaker(10, 0.5, null, 3, clock))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("openDuration must not be negative");
    }

    @Test
    @DisplayName("refuses a negative open duration")
    void refusesANegativeOpenDuration() {
      assertThatThrownBy(
              () -> new CircuitBreaker(10, 0.5, Duration.ofSeconds(-1), 3, clock))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("openDuration must not be negative");
    }

    @Test
    @DisplayName("refuses a half-open call count smaller than one")
    void refusesAHalfOpenCallCountSmallerThanOne() {
      assertThatThrownBy(() -> new CircuitBreaker(10, 0.5, OPEN_DURATION, 0, clock))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("halfOpenCalls must be positive");
    }
  }

  @Test
  @DisplayName("the outcome of a call that arrives while the circuit is open")
  void remembersTheOutcomeOfACallThatArrivesWhileTheCircuitIsOpen() {
    openTheCircuit();

    circuit.recordFailure();

    assertThat(circuit.isOpen()).isTrue();
    assertThat(circuit.allowsCall()).isFalse();

    circuit.recordSuccess();

    assertThat(circuit.isOpen()).isTrue();
    assertThat(circuit.allowsCall()).isFalse();
  }

  @Test
  @DisplayName("the probe of the dependency when the caller does not ask first")
  void letsTheFirstProbeThroughWhenTheCallerDoesNotAskFirst() {
    openTheCircuit();
    clock.advance(OPEN_DURATION);

    circuit.recordFailure();

    assertThat(circuit.isOpen()).isTrue();
    assertThat(circuit.allowsCall()).isFalse();
  }

  @Test
  @DisplayName("the recovery of the dependency when the caller does not ask first")
  void closesTheCircuitWhenTheProbesSucceedWithoutAskingFirst() {
    openTheCircuit();
    clock.advance(OPEN_DURATION);

    circuit.recordSuccess();

    assertThat(circuit.isOpen()).isFalse();
    assertThat(circuit.allowsCall()).isTrue();

    circuit.recordSuccess();

    assertThat(circuit.isOpen()).isFalse();
    assertThat(circuit.allowsCall()).isTrue();
    assertThat(circuit.allowsCall()).isTrue();
  }

  @Test
  @DisplayName("the circuit again after a half-open probe fails")
  void opensTheCircuitAgainWhenTheProbeFails() {
    openTheCircuit();
    clock.advance(OPEN_DURATION);

    assertThat(circuit.allowsCall()).isTrue();

    circuit.recordFailure();

    assertThat(circuit.isOpen()).isTrue();
    assertThat(circuit.allowsCall()).isFalse();
  }

  @Test
  @DisplayName("the circuit closed again after the probes succeed")
  void closesTheCircuitAfterTheProbesSucceed() {
    openTheCircuit();
    clock.advance(OPEN_DURATION);

    assertThat(circuit.allowsCall()).isTrue();

    circuit.recordSuccess();
    circuit.recordSuccess();

    assertThat(circuit.isOpen()).isFalse();
    assertThat(circuit.allowsCall()).isTrue();
  }

  private void openTheCircuit() {
    // windowSize 4, threshold 0.5: two failures out of four calls open the circuit.
    circuit.recordSuccess();
    circuit.recordSuccess();
    circuit.recordFailure();
    circuit.recordFailure();

    assertThat(circuit.isOpen()).isTrue();
  }
}