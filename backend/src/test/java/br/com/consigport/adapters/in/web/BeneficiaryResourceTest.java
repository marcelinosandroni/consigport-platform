package br.com.consigport.adapters.in.web;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.consigport.domain.beneficiary.BeneficiaryFilter;
import br.com.consigport.application.beneficiary.QueryBeneficiaries;
import br.com.consigport.support.FixedClockConfig;
import br.com.consigport.config.MessageSourceConfig;
import br.com.consigport.domain.beneficiary.Beneficiary;
import br.com.consigport.domain.shared.AgreementId;
import br.com.consigport.domain.shared.BeneficiaryId;
import br.com.consigport.domain.shared.Page;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.mockito.ArgumentMatcher;

/** The public edge of the search of beneficiaries. */
@WebMvcTest(BeneficiaryResource.class)
@Import({FixedClockConfig.class, MessageSourceConfig.class})
class BeneficiaryResourceTest {

  private static final Beneficiary BEN_001 =
      new Beneficiary(
          new BeneficiaryId("BEN-001"),
          "Ana Souza",
          "***.456.789-**",
          new AgreementId("AGR-001"),
          true,
          3);

  @Autowired private MockMvc mvc;
  @MockitoBean private QueryBeneficiaries queryBeneficiaries;

  private static Page<Beneficiary> pageOf(Beneficiary... beneficiaries) {
    return new Page<>(List.of(beneficiaries), 0, 20, beneficiaries.length);
  }

  @Test
  void listsTheBeneficiaryOfTheFragment() throws Exception {
    when(queryBeneficiaries.execute(any(BeneficiaryFilter.class)))
        .thenReturn(pageOf(BEN_001));

    mvc.perform(get("/api/v1/beneficiaries").param("query", "001"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.items[0].beneficiaryId").value("BEN-001"))
        .andExpect(jsonPath("$.items[0].name").value("Ana Souza"))
        .andExpect(jsonPath("$.items[0].cpfMasked").value("***.456.789-**"))
        .andExpect(jsonPath("$.items[0].agreementId").value("AGR-001"))
        .andExpect(jsonPath("$.items[0].activeAuthorization").value(true))
        .andExpect(jsonPath("$.items[0].openInstallments").value(3))
        .andExpect(jsonPath("$.totalElements").value(1));
  }

  @Test
  void matchesTheExactCode() throws Exception {
    when(queryBeneficiaries.execute(any(BeneficiaryFilter.class)))
        .thenReturn(pageOf(BEN_001));

    mvc.perform(get("/api/v1/beneficiaries").param("code", "BEN-001"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.items[0].beneficiaryId").value("BEN-001"))
        .andExpect(jsonPath("$.totalElements").value(1));
  }

  @Test
  void matchesTheExactCpf() throws Exception {
    when(queryBeneficiaries.execute(any(BeneficiaryFilter.class)))
        .thenReturn(pageOf(BEN_001));

    mvc.perform(get("/api/v1/beneficiaries").param("cpf", "12345678901"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.items[0].beneficiaryId").value("BEN-001"));
  }

  @Test
  void filtersByActiveAuthorizationOnly() throws Exception {
    when(queryBeneficiaries.execute(
            argThat(
                (ArgumentMatcher<BeneficiaryFilter>)
                    filter -> filter.activeAuthorizationOnly())))
        .thenReturn(pageOf(BEN_001));

    mvc.perform(get("/api/v1/beneficiaries").param("activeAuthorizationOnly", "true"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(1));
  }

  @Test
  void returnsAllWhenActiveAuthorizationOnlyIsNotSet() throws Exception {
    when(queryBeneficiaries.execute(
            argThat(
                (ArgumentMatcher<BeneficiaryFilter>)
                    filter -> !filter.activeAuthorizationOnly())))
        .thenReturn(pageOf(BEN_001));

    mvc.perform(get("/api/v1/beneficiaries"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(1));
  }

  @Test
  void paginatesTheResult() throws Exception {
    when(queryBeneficiaries.execute(any(BeneficiaryFilter.class)))
        .thenReturn(new Page<>(List.of(BEN_001), 0, 1, 4));

    mvc.perform(get("/api/v1/beneficiaries").param("size", "1"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.items.length()").value(1))
        .andExpect(jsonPath("$.size").value(1))
        .andExpect(jsonPath("$.totalElements").value(4))
        .andExpect(jsonPath("$.totalPages").value(4));
  }

  @Test
  void answersAnEmptyPageWhenNothingMatches() throws Exception {
    when(queryBeneficiaries.execute(any(BeneficiaryFilter.class)))
        .thenReturn(new Page<>(List.of(), 0, 20, 0));

    mvc.perform(get("/api/v1/beneficiaries").param("query", "ZZZ"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.items.length()").value(0))
        .andExpect(jsonPath("$.totalElements").value(0));
  }

  @Test
  void rejectsASizeAboveTheLimit() throws Exception {
    mvc.perform(get("/api/v1/beneficiaries").param("size", "21"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
  }
}
