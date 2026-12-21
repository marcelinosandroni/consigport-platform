package br.com.consigport.adapters.out.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.persistence.PersistenceException;
import java.sql.SQLException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * The recognition of the unique violations of PostgreSQL.
 *
 * <p>The check walks the chain of causes, because the driver wraps the failure of the
 * database in the exception of the persistence provider: every shape of that chain is
 * proven, from a naked {@link SQLException} to a failure that never leaves the chain.
 */
class UniqueViolationsTest {

  private static final String UNIQUE_VIOLATION = "23505";
  private static final String FOREIGN_KEY_VIOLATION = "23503";
  private static final String IDEMPOTENCY_KEY_CONSTRAINT =
      "uk_portability_operations_idempotency_key";

  @Test
  @DisplayName("a naked unique violation")
  void recognizesANakedUniqueViolation() {
    SQLException violation = uniqueViolation();

    assertThat(UniqueViolations.isUniqueViolation(violation)).isTrue();
    assertThat(UniqueViolations.isUniqueViolationOn(violation, IDEMPOTENCY_KEY_CONSTRAINT))
        .isTrue();
  }

  @Test
  @DisplayName("a unique violation wrapped by the persistence provider")
  void recognizesAWrappedUniqueViolation() {
    Throwable failure = new PersistenceException("flush failed", uniqueViolation());

    assertThat(UniqueViolations.isUniqueViolation(failure)).isTrue();
    assertThat(UniqueViolations.isUniqueViolationOn(failure, IDEMPOTENCY_KEY_CONSTRAINT)).isTrue();
  }

  @Test
  @DisplayName("a unique violation at the end of a long chain of causes")
  void recognizesAUniqueViolationAtTheEndOfTheChain() {
    Throwable failure =
        new PersistenceException(
            "flush failed",
            new IllegalStateException(
                "could not execute statement", uniqueViolation()));

    assertThat(UniqueViolations.isUniqueViolation(failure)).isTrue();
    assertThat(UniqueViolations.isUniqueViolationOn(failure, IDEMPOTENCY_KEY_CONSTRAINT)).isTrue();
  }

  @Test
  @DisplayName("a failure that is not a violation at all")
  void refusesAFailureThatIsNotAViolation() {
    assertThat(UniqueViolations.isUniqueViolation(new RuntimeException("boom"))).isFalse();
    assertThat(UniqueViolations.isUniqueViolation(new PersistenceException("boom"))).isFalse();
    assertThat(
            UniqueViolations.isUniqueViolation(
                new PersistenceException("boom", new IllegalStateException("cause"))))
        .isFalse();
  }

  @Test
  @DisplayName("no failure at all")
  void refusesTheAbsenceOfAFailure() {
    assertThat(UniqueViolations.isUniqueViolation(null)).isFalse();
    assertThat(UniqueViolations.isUniqueViolationOn(null, IDEMPOTENCY_KEY_CONSTRAINT)).isFalse();
  }

  @Test
  @DisplayName("a failure of the database that is not a unique violation")
  void refusesAnotherViolationOfTheDatabase() {
    SQLException foreignKey = new SQLException("foreign key", FOREIGN_KEY_VIOLATION);

    assertThat(UniqueViolations.isUniqueViolation(foreignKey)).isFalse();
    assertThat(UniqueViolations.isUniqueViolationOn(foreignKey, IDEMPOTENCY_KEY_CONSTRAINT))
        .isFalse();
    assertThat(
            UniqueViolations.isUniqueViolation(
                new PersistenceException("flush failed", foreignKey)))
        .isFalse();
  }

  @Test
  @DisplayName("a violation without a message to search the constraint in")
  void refusesAViolationWithoutAMessage() {
    SQLException violation = new SQLException(null, UNIQUE_VIOLATION);

    assertThat(UniqueViolations.isUniqueViolation(violation)).isTrue();
    assertThat(UniqueViolations.isUniqueViolationOn(violation, IDEMPOTENCY_KEY_CONSTRAINT))
        .isFalse();
  }

  @Test
  @DisplayName("a violation of another constraint")
  void refusesAViolationOfAnotherConstraint() {
    SQLException violation = uniqueViolation();

    assertThat(UniqueViolations.isUniqueViolationOn(violation, "uk_authorizations_pair"))
        .isFalse();
  }

  @Test
  @DisplayName("a chain of causes that never ends")
  // A throwable whose cause is itself would walk the chain forever: the guard of the
  // loop stops it and answers that the write did not break a unique constraint.
  void stopsOnAChainOfCausesThatNeverEnds() {
    assertThat(UniqueViolations.isUniqueViolation(new SelfCausedThrowable())).isFalse();
    assertThat(
            UniqueViolations.isUniqueViolation(
                new PersistenceException("flush failed", new SelfCausedThrowable())))
        .isFalse();
  }

  private static SQLException uniqueViolation() {
    return new SQLException(
        "duplicate key value violates unique constraint \"" + IDEMPOTENCY_KEY_CONSTRAINT + "\"",
        UNIQUE_VIOLATION);
  }

  /** A failure that answers itself as its own cause. */
  private static final class SelfCausedThrowable extends RuntimeException {

    private static final long serialVersionUID = 1L;

    @Override
    public synchronized Throwable getCause() {
      return this;
    }
  }
}