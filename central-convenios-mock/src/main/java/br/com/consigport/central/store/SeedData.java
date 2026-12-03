package br.com.consigport.central.store;

import br.com.consigport.central.domain.Beneficiario;
import br.com.consigport.central.domain.Convenio;
import br.com.consigport.central.domain.Installment;
import br.com.consigport.central.domain.Installment.InstallmentStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Deterministic fixtures from {@code SDD/ARCHITECTURE.md} §4 plus the registries the
 * Payroll Hub panel needs (§7 of the panel spec).
 *
 * <p>Every call builds a fresh, independent copy, so a reset never shares mutable state
 * with a previous run. The scenarios are fixed on purpose: the same state must always
 * produce the same sequence.
 */
final class SeedData {

  private static final Instant CRIADO_EM = Instant.parse("2026-12-03T14:00:00Z");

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

    return fixtures;
  }

  /** Beneficiary registry fixtures: one entry per existing agenda key. */
  static Map<String, Beneficiario> beneficiarios() {
    Map<String, Beneficiario> cadastro = new LinkedHashMap<>();
    cadastro.put("BEN-001", new Beneficiario("BEN-001", "Maria Oliveira", CRIADO_EM));
    cadastro.put("BEN-REJ", new Beneficiario("BEN-REJ", "José Almeida", CRIADO_EM));
    cadastro.put("BEN-MARGIN", new Beneficiario("BEN-MARGIN", "Ana Costa", CRIADO_EM));
    cadastro.put("BEN-TIMEOUT", new Beneficiario("BEN-TIMEOUT", "Paulo Silva", CRIADO_EM));
    return cadastro;
  }

  /** Agreement registry fixtures: `AGR-001`..`AGR-005` exist today only as strings inside installments. */
  static Map<String, Convenio> convenios() {
    Map<String, Convenio> cadastro = new LinkedHashMap<>();
    cadastro.put("AGR-001", new Convenio("AGR-001", "Convênio Folha A", CRIADO_EM));
    cadastro.put("AGR-002", new Convenio("AGR-002", "Convênio Folha B", CRIADO_EM));
    cadastro.put("AGR-003", new Convenio("AGR-003", "Convênio Folha C", CRIADO_EM));
    cadastro.put("AGR-004", new Convenio("AGR-004", "Convênio Folha D", CRIADO_EM));
    cadastro.put("AGR-005", new Convenio("AGR-005", "Convênio Folha E", CRIADO_EM));
    return cadastro;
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
