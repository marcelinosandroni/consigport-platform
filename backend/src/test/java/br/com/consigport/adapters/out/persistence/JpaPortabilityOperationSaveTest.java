package br.com.consigport.adapters.out.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.consigport.domain.portability.ConcurrentOperationUpdateException;
import br.com.consigport.domain.portability.IdempotencyKeyAlreadyUsedException;
import br.com.consigport.domain.portability.InstallmentSnapshot;
import br.com.consigport.domain.portability.Money;
import br.com.consigport.domain.portability.PortabilityOperation;
import br.com.consigport.domain.portability.ReceivingAccount;
import br.com.consigport.domain.shared.AgreementId;
import br.com.consigport.domain.shared.BeneficiaryId;
import br.com.consigport.domain.shared.IdempotencyKey;
import br.com.consigport.domain.shared.InstallmentId;
import jakarta.persistence.EntityManager;
import jakarta.persistence.OptimisticLockException;
import jakarta.persistence.PersistenceException;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

/**
 * The guard of the write of an operation, proven with a persistence context that fails
 * on the flush.
 *
 * <p>The unique constraint of the idempotency key, the optimistic lock and a failure
 * that is neither one nor the other are answered with different exceptions of the
 * domain: the adapter is the only place that knows the translation.
 */
class JpaPortabilityOperationSaveTest {

  private static final String UNIQUE_VIOLATION_SQL_STATE = "23505";
  private static final String IDEMPOTENCY_KEY_CONSTRAINT =
      "uk_portability_operations_idempotency_key";

  private EntityManager entityManager;
  private JpaPortabilityOperationRepository repository;

  @BeforeEach
  void setUp() {
    entityManager = mock(EntityManager.class);
    repository =
        new JpaPortabilityOperationRepository(
            entityManager, Clock.fixed(Instant.parse("2026-11-27T10:15:30Z"), ZoneOffset.UTC));
  }

  @Test
  @DisplayName("the new row persisted when the flush succeeds")
  void persistsTheRowWhenTheFlushSucceeds() {
    stubANewRow();

    repository.save(sampleOperation());

    verify(entityManager).persist(any(PortabilityOperationJpaEntity.class));
  }

  @Nested
  @DisplayName("the flush that fails")
  class FlushThatFails {

    @Test
    @DisplayName("the refusal of an idempotency key that is already in use")
    void refusesAnIdempotencyKeyThatIsAlreadyInUse() {
      stubANewRow();
      failTheFlushWith(new PersistenceException("flush failed", uniqueViolation()));

      assertThatThrownBy(() -> repository.save(sampleOperation()))
          .isInstanceOf(IdempotencyKeyAlreadyUsedException.class);
    }

    @Test
    @DisplayName("the refusal of a write that lost the optimistic lock")
    void refusesAWriteThatLostTheOptimisticLock() {
      stubANewRow();
      failTheFlushWith(new OptimisticLockException("Row was updated or deleted"));

      assertThatThrownBy(() -> repository.save(sampleOperation()))
          .isInstanceOf(ConcurrentOperationUpdateException.class);
    }

    @Test
    @DisplayName("the optimistic lock at the end of the chain of causes")
    void findsTheOptimisticLockAtTheEndOfTheChainOfCauses() {
      stubANewRow();
      failTheFlushWith(
          new PersistenceException(
              "flush failed",
              new IllegalStateException(
                  "could not execute statement",
                  new OptimisticLockException("Row was updated or deleted"))));

      assertThatThrownBy(() -> repository.save(sampleOperation()))
          .isInstanceOf(ConcurrentOperationUpdateException.class);
    }

    @Test
    @DisplayName("the failure that is neither a unique violation nor a lost lock")
    void rethrowsTheFailureItDoesNotTranslate() {
      stubANewRow();
      PersistenceException failure =
          new PersistenceException(
              "flush failed",
              new IllegalStateException(
                  "could not execute statement", new SQLException("connection reset", "08006")));
      failTheFlushWith(failure);

      assertThatThrownBy(() -> repository.save(sampleOperation())).isSameAs(failure);
    }

    @Test
    @DisplayName("the unique violation of another constraint is not the idempotency key")
    void rethrowsTheUniqueViolationOfAnotherConstraint() {
      stubANewRow();
      failTheFlushWith(
          new PersistenceException(
              "flush failed",
              new SQLException(
                  "duplicate key value violates unique constraint \"portability_operations_pkey\"",
                  UNIQUE_VIOLATION_SQL_STATE)));

      assertThatThrownBy(() -> repository.save(sampleOperation()))
          .isInstanceOf(PersistenceException.class)
          .isNotInstanceOf(IdempotencyKeyAlreadyUsedException.class);
    }

    @Test
    @DisplayName("a chain of causes that never ends")
    // A throwable whose cause is itself would walk the chain forever: the guard of the
    // loop stops it and the failure is rethrown as it is.
    void rethrowsAFailureWhoseChainOfCausesNeverEnds() {
      stubANewRow();
      PersistenceException failure =
          new PersistenceException("flush failed", new SelfCausedThrowable());
      failTheFlushWith(failure);

      assertThatThrownBy(() -> repository.save(sampleOperation())).isSameAs(failure);
    }

    private void failTheFlushWith(PersistenceException failure) {
      doThrow(failure).when(entityManager).flush();
    }
  }

  @Test
  @DisplayName("the row that is already in the persistence context is merged")
  void mergesTheRowThatIsAlreadyInThePersistenceContext() {
    when(entityManager.find(any(), any())).thenReturn(new PortabilityOperationJpaEntity());
    when(entityManager.contains(any())).thenReturn(true);

    repository.save(sampleOperation());

    verify(entityManager).merge(any(PortabilityOperationJpaEntity.class));
  }

  private void stubANewRow() {
    when(entityManager.find(any(), any())).thenReturn(null);
    when(entityManager.contains(any())).thenReturn(false);
  }

  private static SQLException uniqueViolation() {
    return new SQLException(
        "duplicate key value violates unique constraint \"" + IDEMPOTENCY_KEY_CONSTRAINT + "\"",
        UNIQUE_VIOLATION_SQL_STATE);
  }

  /** A failure that answers itself as its own cause. */
  private static final class SelfCausedThrowable extends RuntimeException {

    private static final long serialVersionUID = 1L;

    @Override
    public synchronized Throwable getCause() {
      return this;
    }
  }

  private static PortabilityOperation sampleOperation() {
    return PortabilityOperation.create(
        new PortabilityOperation.OperationId(UUID.randomUUID()),
        new IdempotencyKey(UUID.randomUUID()),
        new BeneficiaryId("BEN-001"),
        new AgreementId("AGR-001"),
        List.of(
            new InstallmentSnapshot(
                new InstallmentId("PAR-001"),
                new AgreementId("AGR-001"),
                new Money(new BigDecimal("450.00")),
                LocalDate.parse("2026-12-05"))),
        "CREDOR-CESSIONARIO",
        new ReceivingAccount("001", "1234", "56789-0"),
        Instant.parse("2026-11-27T10:15:30Z"));
  }
}