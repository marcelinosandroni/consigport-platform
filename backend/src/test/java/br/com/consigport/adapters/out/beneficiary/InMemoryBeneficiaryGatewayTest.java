package br.com.consigport.adapters.out.beneficiary;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.consigport.domain.beneficiary.Beneficiary;
import br.com.consigport.domain.beneficiary.BeneficiaryFilter;
import br.com.consigport.domain.shared.Page;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * The search over the fixed roster of beneficiaries.
 *
 * <p>Every key of the filter is proven alone and combined with the others, the page is
 * walked from the first to the last page and the limits of the page are clamped the
 * way the contract of the API defines.
 */
class InMemoryBeneficiaryGatewayTest {

  private static final String WHOLE_ROSTER = "BEN-001,BEN-REJ,BEN-MARGIN,BEN-TIMEOUT";

  private InMemoryBeneficiaryGateway gateway;

  @BeforeEach
  void setUp() {
    gateway = new InMemoryBeneficiaryGateway();
  }

  @Test
  @DisplayName("the whole roster when the filter asks for nothing")
  void returnsTheWholeRosterWhenTheFilterAsksForNothing() {
    Page<Beneficiary> page = gateway.findPage(filter(null, null, null, null, false, 0, 10));

    assertThat(idsOf(page)).containsExactly("BEN-001", "BEN-REJ", "BEN-MARGIN", "BEN-TIMEOUT");
    assertThat(page.page()).isZero();
    assertThat(page.size()).isEqualTo(10);
    assertThat(page.totalElements()).isEqualTo(4);
    assertThat(page.totalPages()).isEqualTo(1);
    assertThat(page.isLast()).isTrue();
  }

  @Test
  @DisplayName("every beneficiary of the roster when the filter carries the agreement")
  void exposesTheStoreOfEveryBeneficiary() {
    Page<Beneficiary> page = gateway.findPage(filter(null, null, null, null, false, 0, 10));

    assertThat(page.items())
        .extracting(
            beneficiary ->
                beneficiary.beneficiaryId().value()
                    + "|"
                    + beneficiary.name()
                    + "|"
                    + beneficiary.cpfMasked()
                    + "|"
                    + beneficiary.agreementId().value()
                    + "|"
                    + beneficiary.activeAuthorization()
                    + "|"
                    + beneficiary.openInstallments())
        .containsExactly(
            "BEN-001|Ana Souza|***.456.789-**|AGR-001|true|3",
            "BEN-REJ|Carlos Reis|***.321.654-**|AGR-003|false|1",
            "BEN-MARGIN|Marina Alves|***.222.111-**|AGR-004|false|0",
            "BEN-TIMEOUT|Luiz Mendes|***.444.333-**|AGR-005|true|2");
  }

  @Test
  @DisplayName("the whole roster when every key of the filter is blank")
  void ignoresBlankFilterKeys() {
    Page<Beneficiary> page =
        gateway.findPage(filter("   ", "  ", " ", "\t", false, 0, 10));

    assertThat(idsOf(page)).containsExactlyElementsOf(List.of(WHOLE_ROSTER.split(",")));
  }

  @Test
  @DisplayName("the beneficiary of the exact code when the filter carries the code")
  void findsTheBeneficiaryOfTheExactCode() {
    assertThat(idsOf(gateway.findPage(filter(null, "BEN-MARGIN", null, null, false, 0, 10))))
        .containsExactly("BEN-MARGIN");
  }

  @Test
  @DisplayName("the beneficiary of the exact code when the code carries surrounding spaces")
  void trimsTheCodeBeforeComparing() {
    assertThat(idsOf(gateway.findPage(filter(null, "  BEN-TIMEOUT  ", null, null, false, 0, 10))))
        .containsExactly("BEN-TIMEOUT");
  }

  @Test
  @DisplayName("nothing when the code matches no beneficiary of the roster")
  void answersAnEmptyPageForAnUnknownCode() {
    Page<Beneficiary> page = gateway.findPage(filter(null, "BEN-404", null, null, false, 0, 10));

    assertThat(page.items()).isEmpty();
    assertThat(page.totalElements()).isZero();
    assertThat(page.totalPages()).isZero();
    assertThat(page.isLast()).isTrue();
  }

  @Test
  @DisplayName("the beneficiary of the raw CPF when the filter carries the CPF")
  void findsTheBeneficiaryOfTheRawCpf() {
    assertThat(idsOf(gateway.findPage(filter(null, null, "12345678901", null, false, 0, 10))))
        .containsExactly("BEN-001");
    assertThat(idsOf(gateway.findPage(filter(null, null, "11122233344", null, false, 0, 10))))
        .containsExactly("BEN-MARGIN");
  }

  @Test
  @DisplayName("the beneficiary of the raw CPF when the CPF carries surrounding spaces")
  void trimsTheCpfBeforeComparing() {
    assertThat(idsOf(gateway.findPage(filter(null, null, "  98765432100 ", null, false, 0, 10))))
        .containsExactly("BEN-REJ");
  }

  @Test
  @DisplayName("nothing when the CPF matches no beneficiary of the roster")
  void answersAnEmptyPageForAnUnknownCpf() {
    Page<Beneficiary> page =
        gateway.findPage(filter(null, null, "00000000000", null, false, 0, 10));

    assertThat(page.items()).isEmpty();
    assertThat(page.totalElements()).isZero();
  }

  @Test
  @DisplayName("the beneficiary whose code contains the query")
  void findsTheBeneficiaryByTheQueryOnTheCode() {
    assertThat(idsOf(gateway.findPage(filter("ben-margin", null, null, null, false, 0, 10))))
        .containsExactly("BEN-MARGIN");
    assertThat(idsOf(gateway.findPage(filter("ben", null, null, null, false, 0, 10))))
        .containsExactly("BEN-001", "BEN-REJ", "BEN-MARGIN", "BEN-TIMEOUT");
  }

  @Test
  @DisplayName("the beneficiary whose name contains the query")
  void findsTheBeneficiaryByTheQueryOnTheName() {
    assertThat(idsOf(gateway.findPage(filter("alves", null, null, null, false, 0, 10))))
        .containsExactly("BEN-MARGIN");
    assertThat(idsOf(gateway.findPage(filter("MENDES", null, null, null, false, 0, 10))))
        .containsExactly("BEN-TIMEOUT");
  }

  @Test
  @DisplayName("nothing when the query matches neither the code nor the name")
  void answersAnEmptyPageForAQueryThatMatchesNothing() {
    Page<Beneficiary> page = gateway.findPage(filter("zzz", null, null, null, false, 0, 10));

    assertThat(page.items()).isEmpty();
    assertThat(page.totalElements()).isZero();
  }

  @Test
  @DisplayName("the beneficiary whose name contains the fragment")
  void findsTheBeneficiaryByNameFragment() {
    assertThat(idsOf(gateway.findPage(filter(null, null, null, "souza", false, 0, 10))))
        .containsExactly("BEN-001");
    assertThat(idsOf(gateway.findPage(filter(null, null, null, "reis", false, 0, 10))))
        .containsExactly("BEN-REJ");
  }

  @Test
  @DisplayName("nothing when the name fragment matches no beneficiary")
  void answersAnEmptyPageForANameThatMatchesNothing() {
    Page<Beneficiary> page = gateway.findPage(filter(null, null, null, "zzz", false, 0, 10));

    assertThat(page.items()).isEmpty();
    assertThat(page.totalElements()).isZero();
  }

  @Test
  @DisplayName("only the beneficiaries with an active authorization when asked")
  void filtersByTheActiveAuthorization() {
    Page<Beneficiary> page = gateway.findPage(filter(null, null, null, null, true, 0, 10));

    assertThat(idsOf(page)).containsExactly("BEN-001", "BEN-TIMEOUT");
    assertThat(page.totalElements()).isEqualTo(2);
  }

  @Test
  @DisplayName("the beneficiary of the code when the code and the authorization are combined")
  void combinesTheCodeWithTheActiveAuthorization() {
    assertThat(idsOf(gateway.findPage(filter(null, "BEN-001", null, null, true, 0, 10))))
        .containsExactly("BEN-001");
    assertThat(idsOf(gateway.findPage(filter(null, "BEN-REJ", null, null, true, 0, 10))))
        .isEmpty();
  }

  @Test
  @DisplayName("the beneficiary of the CPF when the CPF and the name are combined")
  void combinesTheCpfWithTheName() {
    assertThat(idsOf(gateway.findPage(filter(null, null, "98765432100", "Reis", false, 0, 10))))
        .containsExactly("BEN-REJ");
    assertThat(idsOf(gateway.findPage(filter(null, null, "98765432100", "Alves", false, 0, 10))))
        .isEmpty();
  }

  @Test
  @DisplayName("the beneficiaries with an active authorization when the query is combined")
  void combinesTheQueryWithTheActiveAuthorization() {
    // "Ana Souza" holds the fragment; "Luiz Mendes" does not, so the active
    // authorization is not enough to keep it.
    Page<Beneficiary> page = gateway.findPage(filter("a", null, null, null, true, 0, 10));

    assertThat(idsOf(page)).containsExactly("BEN-001");
  }

  @Test
  @DisplayName("the beneficiary when the name fragment and the code are combined")
  void combinesTheNameWithTheCode() {
    assertThat(idsOf(gateway.findPage(filter(null, "BEN-MARGIN", null, "marina", false, 0, 10))))
        .containsExactly("BEN-MARGIN");
    assertThat(idsOf(gateway.findPage(filter(null, "BEN-MARGIN", null, "carlos", false, 0, 10))))
        .isEmpty();
  }

  @Test
  @DisplayName("the first page of the requested size")
  void returnsTheFirstPageOfTheRequestedSize() {
    Page<Beneficiary> page = gateway.findPage(filter(null, null, null, null, false, 0, 2));

    assertThat(idsOf(page)).containsExactly("BEN-001", "BEN-REJ");
    assertThat(page.page()).isZero();
    assertThat(page.size()).isEqualTo(2);
    assertThat(page.totalElements()).isEqualTo(4);
    assertThat(page.totalPages()).isEqualTo(2);
    assertThat(page.isLast()).isFalse();
  }

  @Test
  @DisplayName("the second page of the requested size")
  void returnsTheSecondPageOfTheRequestedSize() {
    Page<Beneficiary> page = gateway.findPage(filter(null, null, null, null, false, 1, 2));

    assertThat(idsOf(page)).containsExactly("BEN-MARGIN", "BEN-TIMEOUT");
    assertThat(page.page()).isEqualTo(1);
    assertThat(page.totalPages()).isEqualTo(2);
    assertThat(page.isLast()).isTrue();
  }

  @Test
  @DisplayName("the whole roster when the pages are walked one item at a time")
  void walksTheRosterPageByPage() {
    List<String> ids = new java.util.ArrayList<>();
    Page<Beneficiary> first = gateway.findPage(filter(null, null, null, null, false, 0, 1));
    ids.addAll(idsOf(first));
    Page<Beneficiary> second = gateway.findPage(filter(null, null, null, null, false, 1, 1));
    ids.addAll(idsOf(second));
    Page<Beneficiary> third = gateway.findPage(filter(null, null, null, null, false, 2, 1));
    ids.addAll(idsOf(third));
    Page<Beneficiary> fourth = gateway.findPage(filter(null, null, null, null, false, 3, 1));
    ids.addAll(idsOf(fourth));

    assertThat(ids)
        .containsExactly("BEN-001", "BEN-REJ", "BEN-MARGIN", "BEN-TIMEOUT");
  }

  @Test
  @DisplayName("a page of one item when the requested size is smaller than one")
  void clampsTheSizeToOneWhenTheSizeIsTooSmall() {
    Page<Beneficiary> page = gateway.findPage(filter(null, null, null, null, false, 0, 0));

    assertThat(page.items()).hasSize(1);
    assertThat(page.size()).isEqualTo(1);
    assertThat(page.totalElements()).isEqualTo(4);
  }

  @Test
  @DisplayName("a page of twenty items when the requested size is bigger than twenty")
  void clampsTheSizeToTwentyWhenTheSizeIsTooBig() {
    Page<Beneficiary> page = gateway.findPage(filter(null, null, null, null, false, 0, 50));

    assertThat(page.size()).isEqualTo(20);
    assertThat(page.items()).hasSize(4);
    assertThat(page.totalElements()).isEqualTo(4);
  }

  @Test
  @DisplayName("the first page when the requested page is negative")
  void treatsANegativePageAsTheFirstOne() {
    Page<Beneficiary> page = gateway.findPage(filter(null, null, null, null, false, -5, 2));

    assertThat(idsOf(page)).containsExactly("BEN-001", "BEN-REJ");
    assertThat(page.page()).isZero();
  }

  @Test
  @DisplayName("an empty page when the requested page is beyond the end of the roster")
  void answersAnEmptyPageBeyondTheEndOfTheRoster() {
    Page<Beneficiary> page = gateway.findPage(filter(null, null, null, null, false, 99, 2));

    assertThat(page.items()).isEmpty();
    assertThat(page.page()).isEqualTo(99);
    assertThat(page.size()).isEqualTo(2);
    assertThat(page.totalElements()).isEqualTo(4);
    assertThat(page.isLast()).isTrue();
  }

  @Test
  @DisplayName("an empty page when the filters exclude the whole roster")
  void answersAnEmptyPageWhenTheFiltersExcludeTheRoster() {
    Page<Beneficiary> page =
        gateway.findPage(filter(null, "BEN-001", null, null, true, 0, 2));

    assertThat(idsOf(page)).containsExactly("BEN-001");

    page = gateway.findPage(filter(null, "BEN-REJ", "12345678901", null, false, 0, 2));

    assertThat(page.items()).isEmpty();
    assertThat(page.totalElements()).isZero();
    assertThat(page.totalPages()).isZero();
  }

  private static BeneficiaryFilter filter(
      String query,
      String code,
      String cpf,
      String name,
      boolean activeAuthorizationOnly,
      int page,
      int size) {
    return new BeneficiaryFilter(query, code, cpf, name, activeAuthorizationOnly, page, size);
  }

  private static List<String> idsOf(Page<Beneficiary> page) {
    return page.items().stream().map(beneficiary -> beneficiary.beneficiaryId().value()).toList();
  }
}