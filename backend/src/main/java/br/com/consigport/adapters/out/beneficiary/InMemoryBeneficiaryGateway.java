package br.com.consigport.adapters.out.beneficiary;

import br.com.consigport.domain.beneficiary.Beneficiary;
import br.com.consigport.domain.beneficiary.BeneficiaryFilter;
import br.com.consigport.domain.beneficiary.BeneficiaryGateway;
import br.com.consigport.domain.shared.AgreementId;
import br.com.consigport.domain.shared.BeneficiaryId;
import br.com.consigport.domain.shared.Page;
import java.util.ArrayList;
import java.util.List;

/**
 * The fixed roster of beneficiaries of the ConsigPort store.
 *
 * <p>The scenarios are the same of the mock of the Central: {@code BEN-001} the
 * happy path, {@code BEN-REJ} rejected, {@code BEN-MARGIN} over the margin and
 * {@code BEN-TIMEOUT} the slow one. The state is built fresh on every instance,
 * so a test never leaks into another.
 */
public class InMemoryBeneficiaryGateway implements BeneficiaryGateway {

  private final List<Beneficiary> roster;

  /** Builds the store with the fixed fixtures. */
  public InMemoryBeneficiaryGateway() {
    this.roster = List.of(
        beneficiary("BEN-001", "Ana Souza", "12345678901", "***.456.789-**", "AGR-001", true, 3),
        beneficiary("BEN-REJ", "Carlos Reis", "98765432100", "***.321.654-**", "AGR-003", false, 1),
        beneficiary(
            "BEN-MARGIN", "Marina Alves", "11122233344", "***.222.111-**", "AGR-004", false, 0),
        beneficiary(
            "BEN-TIMEOUT", "Luiz Mendes", "22233344455", "***.444.333-**", "AGR-005", true, 2));
  }

  @Override
  public Page<Beneficiary> findPage(BeneficiaryFilter filter) {
    List<Beneficiary> filtered = new ArrayList<>(roster);

    if (filter.code() != null && !filter.code().isBlank()) {
      final String code = filter.code().trim();
      filtered.removeIf(beneficiary -> !beneficiary.beneficiaryId().value().equals(code));
    }

    if (filter.cpf() != null && !filter.cpf().isBlank()) {
      final String cpf = filter.cpf().trim();
      filtered.removeIf(beneficiary -> !matchesCpf(beneficiary, cpf));
    }

    if (filter.query() != null && !filter.query().isBlank()) {
      final String fragment = filter.query().trim().toLowerCase();
      filtered.removeIf(
          beneficiary ->
              beneficiary.beneficiaryId().value().toLowerCase().indexOf(fragment) < 0
                  && beneficiary.name().toLowerCase().indexOf(fragment) < 0);
    }

    if (filter.name() != null && !filter.name().isBlank()) {
      final String fragment = filter.name().trim().toLowerCase();
      filtered.removeIf(beneficiary -> beneficiary.name().toLowerCase().indexOf(fragment) < 0);
    }

    if (filter.activeAuthorizationOnly()) {
      filtered.removeIf(beneficiary -> !beneficiary.activeAuthorization());
    }

    int size = Math.max(1, Math.min(filter.size(), 20));
    int page = Math.max(0, filter.page());
    int from = Math.min(page * size, filtered.size());
    List<Beneficiary> pageItems = filtered.subList(from, Math.min(from + size, filtered.size()));

    return new Page<>(pageItems, page, size, filtered.size());
  }

  private static boolean matchesCpf(Beneficiary beneficiary, String cpf) {
    return rawCpfOf(beneficiary.beneficiaryId().value()).equals(cpf);
  }

  private static String rawCpfOf(String beneficiaryId) {
    return switch (beneficiaryId) {
      case "BEN-001" -> "12345678901";
      case "BEN-REJ" -> "98765432100";
      case "BEN-MARGIN" -> "11122233344";
      case "BEN-TIMEOUT" -> "22233344455";
      default -> null;
    };
  }

  private static Beneficiary beneficiary(
      String beneficiaryId,
      String name,
      String rawCpf,
      String cpfMasked,
      String agreementId,
      boolean activeAuthorization,
      int openInstallments) {
    return new Beneficiary(
        new BeneficiaryId(beneficiaryId),
        name,
        cpfMasked,
        new AgreementId(agreementId),
        activeAuthorization,
        openInstallments);
  }
}
