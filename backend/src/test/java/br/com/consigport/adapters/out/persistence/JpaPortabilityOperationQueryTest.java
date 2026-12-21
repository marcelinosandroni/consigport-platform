package br.com.consigport.adapters.out.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.consigport.domain.portability.InstallmentSnapshot;
import br.com.consigport.domain.portability.Money;
import br.com.consigport.domain.portability.OperationFilter;
import br.com.consigport.domain.portability.OperationStatus;
import br.com.consigport.domain.portability.PortabilityOperation;
import br.com.consigport.domain.portability.ReceivingAccount;
import br.com.consigport.domain.portability.RejectionReason;
import br.com.consigport.domain.shared.AgreementId;
import br.com.consigport.domain.shared.BeneficiaryId;
import br.com.consigport.domain.shared.IdempotencyKey;
import br.com.consigport.domain.shared.InstallmentId;
import br.com.consigport.domain.shared.Page;
import br.com.consigport.domain.portability.OperationSummary;
import br.com.consigport.support.PostgreSqlTestSupport;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * The read models of the operations over PostgreSQL 16, in the corners the other tests
 * do not walk.
 *
 * <p>An operation that was rejected carries the reason of the Central in both read
 * models — the aggregate and the detail — and a page that starts far beyond the end of
 * the result set answers empty instead of failing.
 */
@SpringBootTest
class JpaPortabilityOperationQueryTest extends PostgreSqlTestSupport {

  @Autowired private JpaPortabilityOperationRepository operations;
  @Autowired private JdbcTemplate jdbc;

  @BeforeEach
  void clean() {
    jdbc.execute("TRUNCATE TABLE operation_events, portability_operations, authorizations");
  }

  @Test
  @DisplayName("the reason of the rejection in both read models")
  void readsTheReasonOfTheRejectionInBothReadModels() {
    PortabilityOperation rejected =
        sampleOperation().submit("PRT-20261127-0001").reject(new RejectionReason.MarginInsufficient());
    operations.save(rejected);

    assertThat(operations.findDetailById(rejected.id()).orElseThrow().rejectionReason())
        .isEqualTo(new RejectionReason.MarginInsufficient());
    assertThat(operations.findById(rejected.id()).orElseThrow().rejectionReason())
        .isEqualTo(new RejectionReason.MarginInsufficient());
    assertThat(operations.findByIdempotencyKey(rejected.idempotencyKey()).orElseThrow()
            .rejectionReason())
        .isEqualTo(new RejectionReason.MarginInsufficient());
    assertThat(operations.findByProtocol("PRT-20261127-0001").orElseThrow().rejectionReason())
        .isEqualTo(new RejectionReason.MarginInsufficient());
  }

  @Test
  @DisplayName("the read models of an operation that was never rejected")
  void readsAnOperationThatWasNeverRejected() {
    PortabilityOperation created = sampleOperation();
    operations.save(created);

    assertThat(operations.findById(created.id()).orElseThrow().rejectionReason()).isNull();
    assertThat(operations.findDetailById(created.id()).orElseThrow().rejectionReason()).isNull();
  }

  @Test
  @DisplayName("an empty page when the page starts far beyond the end of the result set")
  void answersAnEmptyPageFarBeyondTheEndOfTheResultSet() {
    operations.save(sampleOperation());
    operations.save(sampleOperation());

    Page<OperationSummary> ofEvery = operations.list(new OperationFilter.All(), 1_000_000_000, 4);
    assertThat(ofEvery.items()).isEmpty();
    assertThat(ofEvery.totalElements()).isEqualTo(2);

    Page<OperationSummary> ofStatus =
        operations.list(new OperationFilter.WithStatus(OperationStatus.CREATED), 1_000_000_000, 4);
    assertThat(ofStatus.items()).isEmpty();
    assertThat(ofStatus.totalElements()).isEqualTo(2);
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