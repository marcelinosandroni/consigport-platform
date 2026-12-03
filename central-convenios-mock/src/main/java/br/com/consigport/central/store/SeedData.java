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

    return fixtures;
  }

  /** Beneficiaries: one entry per agenda key, plus the ones the panel lists first. */
  static Map<String, Beneficiario> beneficiarios() {
    Map<String, Beneficiario> beneficiarios = new LinkedHashMap<>();
    Instant criadoEm = Instant.parse("2026-12-03T00:00:00Z");
    beneficiarios.put(
        "BEN-001", new Beneficiario("BEN-001", "João da Silva", "111.222.333-44", List.of("AGR-001"), criadoEm));
    beneficiarios.put(
        "BEN-002", new Beneficiario("BEN-002", "Maria Oliveira Santos", "222.333.444-55", List.of("AGR-002"), criadoEm));
    beneficiarios.put(
        "BEN-003",
        new Beneficiario("BEN-003", "Carlos Eduardo Lima", "333.444.555-66", List.of("AGR-001", "AGR-003"), criadoEm));
    beneficiarios.put(
        "BEN-REJ",
        new Beneficiario("BEN-REJ", "Benefici\u00e1rio Rejeitado", "444.555.666-77", List.of("AGR-003"), criadoEm));
    beneficiarios.put(
        "BEN-MARGIN",
        new Beneficiario("BEN-MARGIN", "Margem Insuficiente", "555.666.777-88", List.of("AGR-004"), criadoEm));
    beneficiarios.put(
        "BEN-TIMEOUT",
        new Beneficiario("BEN-TIMEOUT", "Timeout de Status", "666.777.888-99", List.of("AGR-005"), criadoEm));
    return beneficiarios;
  }

  /** Agreements: {@code AGR-001..AGR-005}, named for the first time. */
  static Map<String, Convenio> convenios() {
    Map<String, Convenio> convenios = new LinkedHashMap<>();
    Instant criadoEm = Instant.parse("2026-12-03T00:00:00Z");
    convenios.put("AGR-001", new Convenio("AGR-001", "Conv\u00eanio Folha A", criadoEm));
    convenios.put("AGR-002", new Convenio("AGR-002", "Conv\u00eanio Folha B", criadoEm));
    convenios.put("AGR-003", new Convenio("AGR-003", "Conv\u00eanio INSS", criadoEm));
    convenios.put("AGR-004", new Convenio("AGR-004", "Conv\u00eanio Estadual", criadoEm));
    convenios.put("AGR-005", new Convenio("AGR-005", "Conv\u00eanio Municipal", criadoEm));
    return convenios;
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
