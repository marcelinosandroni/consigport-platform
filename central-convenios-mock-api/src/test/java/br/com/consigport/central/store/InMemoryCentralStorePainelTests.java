package br.com.consigport.central.store;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.domain.Authorization;
import br.com.consigport.central.domain.Installment;
import br.com.consigport.central.domain.Installment.InstallmentStatus;
import br.com.consigport.central.domain.Operation;
import br.com.consigport.central.domain.OperationStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Cobre os registros do painel sobre o estado em memória: os caminhos de recusa
 * (duplicado, desconhecido, bloqueado por referência), as transições de operação e as
 * estruturas de observabilidade (métricas, eventos e log).
 *
 * <p>Instância nova em cada teste: nada de Spring, nada de HTTP. O {@link ChaosPolicy}
 * é injetado no teste para que o toggle de rejeição por margem possa ser ligado sem
 * passar pelo HTTP.
 */
class InMemoryCentralStorePainelTests {

  private ChaosPolicy chaos;
  private InMemoryCentralStore store;

  @BeforeEach
  void novoStore() {
    chaos = new ChaosPolicy(6000L, 50L);
    store = new InMemoryCentralStore(new IdempotencyRegistry(), chaos);
  }

  private static InMemoryCentralStore.Beneficiario beneficiario(String id) {
    return new InMemoryCentralStore.Beneficiario(
        id, "Nome " + id, "000.000.000-00", List.of("AGR-001"),
        Instant.parse("2026-11-01T00:00:00Z"));
  }

  /** Operação guardada no store para o protocolo informado. */
  private Operation instancia(String protocolo) {
    @SuppressWarnings("unchecked")
    Map<String, Operation> operacoes = (Map<String, Operation>) store.snapshot().get("operacoes");
    return operacoes.get(protocolo);
  }

  

  /* ── fixtures ── */

  @Test
  void resetRestauraAsFixtures() {
    assertThat(store.agenda().keySet())
        .containsExactlyInAnyOrder("BEN-001", "BEN-REJ", "BEN-MARGIN", "BEN-TIMEOUT", "BEN-NOAUTH");
    assertThat(store.beneficiarios()).hasSize(5);
    assertThat(store.convenios()).hasSize(5);
    assertThat(store.eventos()).isNotEmpty();
    assertThat(store.snapshot().keySet())
        .containsExactlyInAnyOrder("beneficiarios", "autorizacoes", "operacoes", "contadores");
    assertThat(store.agendaDe("BEN-001")).hasSize(3);
    assertThat(store.agendaDe("DESCONHECIDO")).isEmpty();
    assertThat(store.possuiBeneficiario("BEN-001")).isTrue();
    assertThat(store.possuiBeneficiario("DESCONHECIDO")).isFalse();
  }

  /* ── beneficiários ── */

  @Test
  void registrarBeneficiarioCriaEDepoisRecusaODuplicado() {
    InMemoryCentralStore.RegistroBeneficiario criada =
        store.registrarBeneficiario("BEN-NOVO", "Novo Nome");
    InMemoryCentralStore.RegistroBeneficiario repetida =
        store.registrarBeneficiario("BEN-NOVO", "Outro Nome");

    assertThat(criada.criada()).isTrue();
    assertThat(criada.beneficiario().name()).isEqualTo("Novo Nome");
    assertThat(repetida.criada()).isFalse();
    assertThat(repetida.beneficiario().name()).isEqualTo("Novo Nome");
    assertThat(store.beneficiario("BEN-NOVO")).containsSame(criada.beneficiario());
  }

  @Test
  void cadastrarBeneficiarioRecusaIdJaExistente() {
    assertThat(store.cadastrarBeneficiario(beneficiario("BEN-001"))).isFalse();
    assertThat(store.cadastrarBeneficiario(beneficiario("BEN-LIVRE"))).isTrue();
    assertThat(store.beneficiario("BEN-LIVRE")).isPresent();
  }

  @Test
  void atualizarBeneficiarioEditaPreservandoACriacao() {
    assertThat(store.atualizarBeneficiario("DESCONHECIDO", beneficiario("DESCONHECIDO")))
        .isEmpty();

    InMemoryCentralStore.Beneficiario editado =
        store.atualizarBeneficiario(
            "BEN-001",
            new InMemoryCentralStore.Beneficiario(
                "BEN-001", "Maria Editada", "999.999.999-99", List.of("AGR-002", "AGR-003"),
                Instant.parse("2020-01-01T00:00:00Z")))
        .orElseThrow();

    assertThat(editado.name()).isEqualTo("Maria Editada");
    assertThat(editado.cpf()).isEqualTo("999.999.999-99");
    assertThat(editado.convenioIds()).containsExactly("AGR-002", "AGR-003");
    assertThat(editado.createdAt()).isEqualTo(Instant.parse("2026-11-01T00:00:00Z"));
    assertThat(store.beneficiario("BEN-001")).containsSame(editado);
  }

  @Test
  void removerBeneficiarioDesconhecidoDevolveVazio() {
    assertThat(store.removerBeneficiario("DESCONHECIDO")).isEmpty();
  }

  @Test
  void removerBeneficiarioNomeiaAsReferenciasQueBloqueiam() {
    InMemoryCentralStore.Remocao porParcelaAberta =
        store.removerBeneficiario("BEN-001").orElseThrow();
    assertThat(porParcelaAberta.removida()).isFalse();
    assertThat(porParcelaAberta.bloqueadoPor()).contains("PAR-001", "PAR-002", "PAR-003");
    assertThat(store.beneficiario("BEN-001")).isPresent();

    String autorizacao = store.autorizar("BEN-REJ", "AGR-003", Instant.now())
        .autorizacao().autorizacaoId();
    InMemoryCentralStore.Remocao porAutorizacao =
        store.removerBeneficiario("BEN-REJ").orElseThrow();
    assertThat(porAutorizacao.removida()).isFalse();
    assertThat(porAutorizacao.bloqueadoPor()).contains(autorizacao, "PAR-101");
  }

  @Test
  void removerBeneficiarioLivreRemove() {
    store.registrarBeneficiario("BEN-LIVRE", "Livre");

    InMemoryCentralStore.Remocao remocao = store.removerBeneficiario("BEN-LIVRE").orElseThrow();

    assertThat(remocao.removida()).isTrue();
    assertThat(remocao.bloqueadoPor()).isEmpty();
    assertThat(store.beneficiario("BEN-LIVRE")).isEmpty();
  }

  @Test
  void beneficiarioReferenciadoDependeDeAutorizacaoOuParcelaAberta() {
    assertThat(store.beneficiarioReferenciado("BEN-001")).isTrue();
    assertThat(store.beneficiarioReferenciado("DESCONHECIDO")).isFalse();

    store.registrarBeneficiario("BEN-LIVRE", "Livre");
    String autorizacao = store.autorizar("BEN-LIVRE", "AGR-001", Instant.now())
        .autorizacao().autorizacaoId();
    assertThat(store.beneficiarioReferenciado("BEN-LIVRE")).isTrue();

    assertThat(store.revogarAutorizacao(autorizacao)).isTrue();
    assertThat(store.beneficiarioReferenciado("BEN-LIVRE")).isFalse();
  }

  @Test
  @DisplayName("Parcela fechada não bloqueia a remoção do beneficiário")
  void apenasParcelasFechadasNaoBloqueiamARemocao() {
    for (String parcela : new String[] {"PAR-001", "PAR-002", "PAR-003"}) {
      store.atualizarParcela(parcela, new BigDecimal("1.00"), LocalDate.of(2026, 12, 5),
          InstallmentStatus.FECHADA);
    }
    assertThat(store.beneficiarioReferenciado("BEN-001")).isFalse();

    InMemoryCentralStore.Remocao remocao = store.removerBeneficiario("BEN-001").orElseThrow();

    assertThat(remocao.removida()).isTrue();
    assertThat(remocao.bloqueadoPor()).isEmpty();
    assertThat(store.beneficiario("BEN-001")).isEmpty();
  }

  @Test
  @DisplayName("Uma leitura de status com mais de trinta segundos não conta como poll ativo")
  void leituraAntigaNaoContaComoPollAtivo() throws Exception {
    Operation operacao = store.criarOperacao("BEN-001", List.of("PAR-001"), Instant.now());
    store.tocarLeituraDeStatus(operacao.protocolo());
    assertThat(store.activePolls()).isOne();

    java.lang.reflect.Field campo =
        InMemoryCentralStore.class.getDeclaredField("ultimaLeituraDeStatus");
    campo.setAccessible(true);
    @SuppressWarnings("unchecked")
    java.util.concurrent.ConcurrentMap<String, Instant> leituras =
        (java.util.concurrent.ConcurrentMap<String, Instant>) campo.get(store);
    leituras.put(operacao.protocolo(), Instant.now().minusSeconds(31));

    assertThat(store.activePolls()).isZero();
  }

  /* ── convênios ── */

  @Test
  void registrarConvenioCriaEDepoisRecusaODuplicado() {
    InMemoryCentralStore.RegistroConvenio criado =
        store.registrarConvenio("AGR-099", "Novo Convênio");
    InMemoryCentralStore.RegistroConvenio repetido = store.registrarConvenio("AGR-001", "Outro");

    assertThat(criado.criada()).isTrue();
    assertThat(criado.convenio().name()).isEqualTo("Novo Convênio");
    assertThat(repetido.criada()).isFalse();
    assertThat(repetido.convenio().name()).isEqualTo("Convênio Folha A");
  }

  @Test
  void atualizarConvenioEditaPreservandoACriacao() {
    assertThat(store.atualizarConvenio("DESCONHECIDO", "Novo Nome")).isEmpty();
    assertThat(store.convenioReferenciado("AGR-001")).isTrue();
    assertThat(store.convenioReferenciado("AGR-999")).isFalse();

    InMemoryCentralStore.Convenio editado =
        store.atualizarConvenio("AGR-001", "Convênio Renomeado").orElseThrow();

    assertThat(editado.name()).isEqualTo("Convênio Renomeado");
    assertThat(editado.createdAt()).isEqualTo(Instant.parse("2026-11-05T00:00:00Z"));
  }

  @Test
  void removerConvenioDesconhecidoDevolveVazio() {
    assertThat(store.removerConvenio("DESCONHECIDO")).isEmpty();
  }

  @Test
  void removerConvenioReferenciadoEhBloqueadoELivreRemove() {
    InMemoryCentralStore.Remocao bloqueado = store.removerConvenio("AGR-002").orElseThrow();
    assertThat(bloqueado.removida()).isFalse();
    assertThat(bloqueado.bloqueadoPor()).containsExactlyInAnyOrder("PAR-003", "PAR-401");

    InMemoryCentralStore.Remocao semReferencia =
        store.removerConvenio(store.registrarConvenio("AGR-099", "Livre").convenio().id())
            .orElseThrow();
    assertThat(semReferencia.removida()).isTrue();
    assertThat(store.convenios()).extracting(InMemoryCentralStore.Convenio::id)
        .doesNotContain("AGR-099");
  }

  /* ── parcelas ── */

  @Test
  void registrarParcelaRecusaBeneficiarioOuConvenioDesconhecido() {
    assertThat(store.registrarParcela("PAR-X", "DESCONHECIDO", "AGR-001", BigDecimal.ONE,
        LocalDate.of(2026, 12, 5), InstallmentStatus.ABERTA).motivo())
        .isEqualTo("Beneficiário desconhecido: DESCONHECIDO");
    assertThat(store.registrarParcela("PAR-X", "BEN-001", "DESCONHECIDO", BigDecimal.ONE,
        LocalDate.of(2026, 12, 5), InstallmentStatus.ABERTA).motivo())
        .isEqualTo("Convênio desconhecido: DESCONHECIDO");
    assertThat(store.registrarParcela("PAR-001", "BEN-001", "AGR-001", BigDecimal.ONE,
        LocalDate.of(2026, 12, 5), InstallmentStatus.ABERTA).motivo())
        .isEqualTo("Parcela já existente: PAR-001");
    assertThat(store.agendaDe("BEN-001")).hasSize(3);
  }

  @Test
  void registrarParcelaValidaGravaNaAgenda() {
    InMemoryCentralStore.RegistroParcela registro =
        store.registrarParcela("PAR-010", "BEN-001", "AGR-002", new BigDecimal("77.00"),
            LocalDate.of(2027, 3, 5), InstallmentStatus.ABERTA);

    assertThat(registro.ok()).isTrue();
    assertThat(registro.motivo()).isNull();
    assertThat(store.agendaDe("BEN-001"))
        .hasSize(4)
        .last()
        .satisfies(p -> {
          assertThat(p.parcelaId()).isEqualTo("PAR-010");
          assertThat(p.valor()).isEqualByComparingTo("77.00");
        });
  }

  @Test
  void atualizarParcelaEditaQuandoExiste() {
    assertThat(store.atualizarParcela("PAR-999", BigDecimal.ONE, LocalDate.of(2026, 12, 5),
        InstallmentStatus.FECHADA)).isEmpty();

    Installment editada =
        store.atualizarParcela("PAR-001", new BigDecimal("999.99"), LocalDate.of(2027, 4, 5),
            InstallmentStatus.FECHADA).orElseThrow();

    assertThat(editada.valor()).isEqualByComparingTo("999.99");
    assertThat(editada.status()).isEqualTo(InstallmentStatus.FECHADA);
    assertThat(store.agendaDe("BEN-001").get(0).status()).isEqualTo(InstallmentStatus.FECHADA);
  }

  @Test
  void removerParcelaRemoveQuandoExiste() {
    assertThat(store.removerParcela("PAR-999")).isFalse();
    assertThat(store.removerParcela("PAR-001")).isTrue();
    assertThat(store.agendaDe("BEN-001")).hasSize(2);
  }

  /* ── autorizações ── */

  @Test
  void autorizarCriaUmaVezEDevolveAExistente() {
    InMemoryCentralStore.RegistroAutorizacao criada =
        store.autorizar("BEN-001", "AGR-001", Instant.now());
    InMemoryCentralStore.RegistroAutorizacao repetida =
        store.autorizar("BEN-001", "AGR-001", Instant.now());

    assertThat(criada.criada()).isTrue();
    assertThat(criada.autorizacao().autorizacaoId()).startsWith("AUT-");
    assertThat(repetida.criada()).isFalse();
    assertThat(repetida.autorizacao().autorizacaoId())
        .isEqualTo(criada.autorizacao().autorizacaoId());
    assertThat(store.possuiAutorizacao("BEN-001")).isTrue();
    assertThat(store.possuiAutorizacao("BEN-REJ")).isFalse();
    assertThat(store.autorizacoes()).hasSize(1);

    String id = criada.autorizacao().autorizacaoId();
    assertThat(store.revogarAutorizacao(id)).isTrue();
    assertThat(store.revogarAutorizacao(id)).isFalse();
    assertThat(store.autorizacoes()).isEmpty();
  }

  @Test
  void registrarAutorizacaoPermiteConsultarPelaChave() {
    Authorization autorizacao =
        new Authorization("AUT-20261205-0009", "BEN-REJ", "AGR-003", Instant.now());
    store.registrarAutorizacao(autorizacao);

    assertThat(store.autorizar("BEN-REJ", "AGR-003", Instant.now()).autorizacao())
        .isEqualTo(autorizacao);
  }

  /* ── operações ── */

  @Test
  void criarOperacaoGeraProtocoloSequencialPendente() {
    Operation primeira = store.criarOperacao("BEN-001", List.of("PAR-001"), Instant.now());
    Operation segunda = store.criarOperacao("BEN-001", List.of("PAR-002"), Instant.now());

    assertThat(primeira.protocolo()).matches("PRT-\\d{8}-0001");
    assertThat(segunda.protocolo()).matches("PRT-\\d{8}-0002");
    assertThat(primeira.status()).isEqualTo(OperationStatus.PENDENTE);
    assertThat(store.operacao(primeira.protocolo())).contains(primeira);
    assertThat(store.operacao("PRT-20261205-9999")).isEmpty();
  }

  @Test
  void activePollsContaSomentePendenteComLeituraProxima() {
    Operation operacao = store.criarOperacao("BEN-001", List.of("PAR-001"), Instant.now());
    assertThat(store.activePolls()).isZero();

    store.tocarLeituraDeStatus(operacao.protocolo());
    assertThat(store.activePolls()).isOne();

    store.concluir(operacao);
    assertThat(store.activePolls()).isZero();
  }

  @Test
  @DisplayName("Uma tarefa agendada antes do reset não muta a operação nova de mesmo protocolo")
  void concluirIgnoraInstanciaSubstituidaPeloReset() {
    Operation agendada = store.criarOperacao("BEN-001", List.of("PAR-001"), Instant.now());

    store.reset();
    Operation nova = store.criarOperacao("BEN-001", List.of("PAR-001"), Instant.now());
    store.concluir(agendada);

    assertThat(store.operacao(nova.protocolo()).orElseThrow().status())
        .isEqualTo(OperationStatus.PENDENTE);
  }

  @Test
  @DisplayName("Concluir uma operação já concluída não repete a transição")
  void concluirNaoRepeteATransicaoDeUmaOperacaoConcluida() {
    Operation criada = store.criarOperacao("BEN-001", List.of("PAR-001"), Instant.now());

    store.concluir(criada);
    Operation concluida = instancia(criada.protocolo());
    assertThat(concluida).isNotSameAs(criada);

    store.concluir(concluida);

    assertThat(instancia(criada.protocolo())).isSameAs(concluida);
    assertThat(concluida.status()).isEqualTo(OperationStatus.CONFIRMADA);
  }

  @Test
  void concluirConfirmaQuandoAMargemBasta() {
    String protocolo =
        store.criarOperacao("BEN-001", List.of("PAR-001", "PAR-002"), Instant.now()).protocolo();

    store.concluir(instancia(protocolo));

    Operation operacao = instancia(protocolo);
    assertThat(operacao.status()).isEqualTo(OperationStatus.CONFIRMADA);
    assertThat(operacao.motivoRejeicao()).isNull();
  }

  @Test
  void concluirRejeitaBeneficiarioRejMargemAcimaDoLimiteEParcelaInexistente() {
    String sufixo =
        store.criarOperacao("BEN-REJ", List.of("PAR-101"), Instant.now()).protocolo();
    String margem =
        store.criarOperacao("BEN-MARGIN", List.of("PAR-301"), Instant.now()).protocolo();
    String inexistente =
        store.criarOperacao("BEN-001", List.of("PAR-999"), Instant.now()).protocolo();

    store.concluir(instancia(sufixo));
    store.concluir(instancia(margem));
    store.concluir(instancia(inexistente));

    assertThat(instancia(sufixo).status()).isEqualTo(OperationStatus.REJEITADA);
    assertThat(instancia(sufixo).motivoRejeicao())
        .isEqualTo("MARGEM_CONSIGNADA_INSUFICIENTE");
    assertThat(instancia(margem).status()).isEqualTo(OperationStatus.REJEITADA);
    assertThat(instancia(inexistente).status()).isEqualTo(OperationStatus.CONFIRMADA);
    assertThat(instancia(inexistente).motivoRejeicao()).isNull();
  }

  @Test
  void concluirRejeitaQuandoOToggleDeMargemEstaLigado() {
    chaos.aplicar(new ChaosPolicy.ChaosRequest(false, false, true, 2, false));
    assertThat(chaos.rejectByMargin()).isTrue();

    String protocolo =
        store.criarOperacao("BEN-001", List.of("PAR-001"), Instant.now()).protocolo();
    store.concluir(instancia(protocolo));

    assertThat(instancia(protocolo).status()).isEqualTo(OperationStatus.REJEITADA);
    assertThat(instancia(protocolo).motivoRejeicao())
        .isEqualTo("MARGEM_CONSIGNADA_INSUFICIENTE");
  }

  /* ── métricas, eventos e log ── */

  @Test
  void metricaIncrementaTotaisESoContaErroAcimaDeQuatrocentos() {
    store.registrarMetrica("GET", "/a", 200, 10, "backend");
    store.registrarMetrica("GET", "/b", 404, 20, "backend");

    assertThat(store.totalRequisicoes()).isEqualTo(2);
    assertThat(store.totalErros()).isOne();
    assertThat(store.logDeRequisicoes()).hasSize(2);
  }

  @Test
  void latenciaEhZeroSemAmostrasECalculaPercentisComAmostras() {
    assertThat(store.latencia()).isEqualTo(new InMemoryCentralStore.LatenciaPercentil(0L, 0L, 0));

    store.registrarMetrica("GET", "/a", 200, 10, "backend");
    store.registrarMetrica("GET", "/b", 200, 20, "backend");
    store.registrarMetrica("GET", "/c", 200, 30, "backend");

    InMemoryCentralStore.LatenciaPercentil percentis = store.latencia();
    assertThat(percentis.samples()).isEqualTo(3);
    assertThat(percentis.p50()).isEqualTo(20L);
    assertThat(percentis.p95()).isEqualTo(30L);
  }

  @Test
  void anelDeAmostrasNaoPassaDeQuinhentas() {
    for (int i = 0; i < 505; i++) {
      store.registrarMetrica("GET", "/a", 200, i, "backend");
    }
    assertThat(store.latencia().samples()).isEqualTo(500);
  }

  @Test
  void requisicoesPorMinutoTemQuinzeBuckets() {
    store.registrarMetrica("GET", "/a", 200, 1, "backend");

    List<InMemoryCentralStore.MinutoContagem> buckets = store.requisicoesPorMinuto();

    assertThat(buckets).hasSize(15);
    assertThat(buckets.get(14).minuto()).matches("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}");
    assertThat(store.requisicoesPorMinuto()).hasSize(15);
  }

  @Test
  void eventosELogNaoPassamDeCemEntradas() {
    for (int i = 0; i < 105; i++) {
      store.adicionarEvento("TESTE", "test", "evento %d".formatted(i));
    }
    for (int i = 0; i < 105; i++) {
      store.registrarMetrica("GET", "/a", 200, 1, "backend");
    }

    assertThat(store.eventos()).hasSize(100);
    assertThat(store.eventos().get(0).detalhe()).isEqualTo("evento 104");
    assertThat(store.logDeRequisicoes()).hasSize(100);
  }

  @Test
  @DisplayName("Registros do store são valores comparáveis")
  void registrosSaoValoresComparaveis() {
    store.registrarMetrica("GET", "/a", 200, 5, "backend");

    InMemoryCentralStore.Beneficiario semeado =
        new InMemoryCentralStore.Beneficiario(
            "BEN-001", "Maria Oliveira", "111.111.111-11", List.of("AGR-001"),
            Instant.parse("2026-11-01T00:00:00Z"));
    assertThat(store.beneficiario("BEN-001").orElseThrow())
        .isEqualTo(semeado)
        .hasSameHashCodeAs(semeado);
    InMemoryCentralStore.Convenio convenioSemeado =
        store.convenios().stream()
            .filter(c -> c.id().equals("AGR-001"))
            .findFirst()
            .orElseThrow();
    assertThat(convenioSemeado)
        .isEqualTo(new InMemoryCentralStore.Convenio("AGR-001", "Convênio Folha A",
            Instant.parse("2026-11-05T00:00:00Z")));
    assertThat(store.registrarBeneficiario("BEN-CMP", "Cmp").beneficiario())
        .isNotEqualTo(beneficiario("BEN-001"));
    for (InMemoryCentralStore.Evento evento : store.eventos()) {
      assertThat(evento).isEqualTo(evento).hasSameHashCodeAs(evento);
    }
    for (InMemoryCentralStore.EntradaDeLog entrada : store.logDeRequisicoes()) {
      assertThat(entrada).isEqualTo(entrada).hasSameHashCodeAs(entrada);
    }
    assertThat(store.latencia()).isEqualTo(new InMemoryCentralStore.LatenciaPercentil(5L, 5L, 1));
    assertThat(store.requisicoesPorMinuto().get(0))
        .isEqualTo(store.requisicoesPorMinuto().get(0));
    InMemoryCentralStore.MetricSample amostra =
        new InMemoryCentralStore.MetricSample(Instant.now(), 1L);
    assertThat(amostra)
        .isEqualTo(new InMemoryCentralStore.MetricSample(amostra.instante(), 1L))
        .hasSameHashCodeAs(new InMemoryCentralStore.MetricSample(amostra.instante(), 1L));
  }
}