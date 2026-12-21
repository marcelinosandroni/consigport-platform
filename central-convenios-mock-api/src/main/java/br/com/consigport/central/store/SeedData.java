package br.com.consigport.central.store;

import br.com.consigport.central.domain.Installment;
import br.com.consigport.central.domain.Installment.InstallmentStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Deterministic fixtures from {@code SDD/ARCHITECTURE.md} §4.
 *
 * <p>Every call builds a fresh, independent copy, so a reset never shares mutable state
 * with a previous run. The scenarios are fixed on purpose: the same state must always
 * produce the same sequence.
 */
final class SeedData {

  private SeedData() {
    // Utility class.
  }

  /** Returns the agenda fixtures keyed by beneficiary identifier. */
  static Map<String, List<Installment>> fixtures() {
    Map<String, List<Installment>> fixtures = new LinkedHashMap<>();

    // Happy path: three open installments, confirmed after the delay.
    fixtures.put(
        "BEN-001",
        List.of(
            parcela("PAR-001", "AGR-001", "450.00", "2026-12-05"),
            parcela("PAR-002", "AGR-001", "300.00", "2027-01-05"),
            parcela("PAR-003", "AGR-002", "1200.00", "2027-02-05")));

    // Rejected because the beneficiary identifier ends in -REJ.
    fixtures.put(
        "BEN-REJ", List.of(parcela("PAR-101", "AGR-003", "250.00", "2026-12-15")));

    // Rejected because the sum of the installments exceeds 5000.00.
    fixtures.put(
        "BEN-MARGIN", List.of(parcela("PAR-301", "AGR-004", "6000.00", "2026-12-20")));

    // The first two status reads sleep before answering.
    fixtures.put(
        "BEN-TIMEOUT", List.of(parcela("PAR-201", "AGR-005", "500.00", "2026-12-25")));

    // Exists in the Central but is never granted an opt-in: the E2E of the
    // agenda needs a beneficiary that the 403 path can name without another
    // test authorizing it first.
    fixtures.put(
        "BEN-NOAUTH", List.of(parcela("PAR-401", "AGR-002", "200.00", "2026-12-10")));

    return fixtures;
  }

  /** Beneficiaries of the panel registry: one per existing agenda key. */
  static Map<String, InMemoryCentralStore.Beneficiario> beneficiarios() {
    Map<String, InMemoryCentralStore.Beneficiario> map = new LinkedHashMap<>();
    map.put("BEN-001", new InMemoryCentralStore.Beneficiario("BEN-001", "Maria Oliveira", "111.111.111-11", List.of("AGR-001"), Instant.parse("2026-11-01T00:00:00Z")));
    map.put("BEN-REJ", new InMemoryCentralStore.Beneficiario("BEN-REJ", "João Silva", "222.222.222-22", List.of("AGR-002"), Instant.parse("2026-11-02T00:00:00Z")));
    map.put("BEN-MARGIN", new InMemoryCentralStore.Beneficiario("BEN-MARGIN", "Carlos Mendes", "333.333.333-33", List.of("AGR-003"), Instant.parse("2026-11-03T00:00:00Z")));
    map.put("BEN-TIMEOUT", new InMemoryCentralStore.Beneficiario("BEN-TIMEOUT", "Fernanda Lima", "444.444.444-44", List.of("AGR-004"), Instant.parse("2026-11-04T00:00:00Z")));
    map.put("BEN-NOAUTH", new InMemoryCentralStore.Beneficiario("BEN-NOAUTH", "Ana Souza", "555.555.555-55", List.of("AGR-002"), Instant.parse("2026-11-05T00:00:00Z")));
    return map;
  }

  /** Agreements of the panel registry: AGR-001..AGR-005. */
  static Map<String, InMemoryCentralStore.Convenio> convenios() {
    Map<String, InMemoryCentralStore.Convenio> map = new LinkedHashMap<>();
    String[] nomes = {"Convênio Folha A", "Convênio Folha B", "Convênio Folha C",
        "Convênio Folha D", "Convênio Folha E"};
    for (int i = 0; i < 5; i++) {
      String id = "AGR-%03d".formatted(i + 1);
      map.put(id, new InMemoryCentralStore.Convenio(id, nomes[i], Instant.parse("2026-11-05T00:00:00Z")));
    }
    return map;
  }

  private static Installment parcela(
      String parcelaId, String convenioId, String valor, String dataDesconto) {
    return new Installment(
        parcelaId,
        convenioId,
        new BigDecimal(valor),
        LocalDate.parse(dataDesconto),
        InstallmentStatus.ABERTA);
  }
}
