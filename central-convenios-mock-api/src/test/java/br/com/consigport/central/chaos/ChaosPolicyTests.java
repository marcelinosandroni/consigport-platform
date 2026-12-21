package br.com.consigport.central.chaos;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.consigport.central.api.CentralException;
import java.util.SortedMap;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Cobre a política determinística de caos do mock: os limites do atraso de confirmação,
 * os headers {@code X-Mock-*} honrados (e os ignorados) e o atraso das duas primeiras
 * leituras de status de um beneficiário {@code -TIMEOUT}.
 */
class ChaosPolicyTests {

  @BeforeEach
  void novaPolitica() {
    // Sem estado compartilhado: cada teste cria a sua.
  }

  private ChaosPolicy politica() {
    return new ChaosPolicy(50L, 50L);
  }

  private static ChaosPolicy.ChaosRequest requisicao(
      boolean agendaForceError, boolean statusForceTimeout, boolean rejectByMargin,
      int confirmationDelaySeconds, boolean sleeping) {
    return new ChaosPolicy.ChaosRequest(
        agendaForceError, statusForceTimeout, rejectByMargin, confirmationDelaySeconds, sleeping);
  }

  @Test
  void estadoInicialTemTudoDesligado() {
    ChaosPolicy politica = politica();

    assertThat(politica.estado().agendaForceError()).isFalse();
    assertThat(politica.estado().statusForceTimeout()).isFalse();
    assertThat(politica.estado().rejectByMargin()).isFalse();
    assertThat(politica.estado().sleeping()).isFalse();
    assertThat(politica.estado().confirmationDelaySeconds()).isZero();
    assertThat(politica.confirmationDelayMillis()).isZero();
    assertThat(politica.contadores()).isEmpty();
  }

  @Test
  void aplicarAceitaOsLimitesDoAtraso() {
    ChaosPolicy politica = politica();

    politica.aplicar(requisicao(true, true, true, 2, true));
    assertThat(politica.estado())
        .isEqualTo(new ChaosPolicy.ChaosSnapshot(true, true, true, 2, true));
    assertThat(politica.confirmationDelayMillis()).isEqualTo(2000L);

    politica.aplicar(requisicao(false, false, false, 10, false));
    assertThat(politica.estado()).isEqualTo(new ChaosPolicy.ChaosSnapshot(false, false, false, 10, false));

    politica.limpar();
    assertThat(politica.estado())
        .isEqualTo(new ChaosPolicy.ChaosSnapshot(false, false, false, 0, false));
  }

  @Test
  void aplicarRecusaAtrasoForaDaFaixaEPreservaOValorAnterior() {
    ChaosPolicy politica = politica();
    politica.aplicar(requisicao(true, false, false, 5, false));

    for (int invalido : new int[] {1, 11}) {
      assertThatThrownBy(() -> politica.aplicar(requisicao(false, false, false, invalido, false)))
          .isInstanceOf(CentralException.class)
          .hasMessageContaining("entre 2 e 10");
    }

    assertThat(politica.estado()).isEqualTo(new ChaosPolicy.ChaosSnapshot(true, false, false, 5, false));
  }

  @Test
  void erroForcadoHonraSomenteQuinhentosQuinhentosEDoisETrezentos() {
    ChaosPolicy politica = politica();

    assertThatThrownBy(() -> politica.aplicarErroForcado("500"))
        .isInstanceOf(CentralException.class)
        .satisfies(e -> {
          CentralException central = (CentralException) e;
          assertThat(central.status().value()).isEqualTo(500);
          assertThat(central.codigo()).isEqualTo("ERRO_FORCADO");
        });
    assertThatThrownBy(() -> politica.aplicarErroForcado("502"))
        .isInstanceOf(CentralException.class)
        .satisfies(e -> assertThat(((CentralException) e).status().value()).isEqualTo(502));
    assertThatThrownBy(() -> politica.aplicarErroForcado("503"))
        .isInstanceOf(CentralException.class)
        .satisfies(e -> assertThat(((CentralException) e).status().value()).isEqualTo(503));

    // Qualquer outro valor — inclusive texto e vazio — é ignorado.
    politica.aplicarErroForcado(null);
    politica.aplicarErroForcado("");
    politica.aplicarErroForcado("404");
    politica.aplicarErroForcado("nao-e-numero");
  }

  @Test
  void atrasoDeHeaderSomenteDormeQuandoPositivo() {
    ChaosPolicy politica = politica();

    politica.aplicarAtraso(null);
    politica.aplicarAtraso("");
    politica.aplicarAtraso("0");
    politica.aplicarAtraso("-25");
    politica.aplicarAtraso("nao-e-numero");

    long inicio = System.nanoTime();
    politica.aplicarAtraso("40");
    assertThat((System.nanoTime() - inicio) / 1_000_000L).isGreaterThanOrEqualTo(30L);
  }

  @Test
  @DisplayName("O atraso determinístico só dorme nas duas primeiras leituras")
  void atrasoDeterministicoContaAsLeituras() {
    ChaosPolicy politica = politica();

    // Beneficiário sem o sufixo -TIMEOUT (ou nulo) não dorme.
    politica.aplicarTimeoutDeterministico("PRT-1", "BEN-001");
    politica.aplicarTimeoutDeterministico("PRT-1", null);
    assertThat(politica.contadores()).isEmpty();

    long inicio = System.nanoTime();
    politica.aplicarTimeoutDeterministico("PRT-2", "BEN-TIMEOUT");
    politica.aplicarTimeoutDeterministico("PRT-2", "BEN-TIMEOUT");
    long dormido = (System.nanoTime() - inicio) / 1_000_000L;
    assertThat(dormido).isGreaterThanOrEqualTo(90L);

    SortedMap<String, Integer> contadores = politica.contadores();
    assertThat(contadores).containsExactly(java.util.Map.entry("PRT-2", 2));

    inicio = System.nanoTime();
    politica.aplicarTimeoutDeterministico("PRT-2", "BEN-TIMEOUT");
    assertThat((System.nanoTime() - inicio) / 1_000_000L).isLessThan(90L);
    assertThat(politica.contadores()).containsExactly(java.util.Map.entry("PRT-2", 3));
  }

  @Test
  void resetLimpaLeiturasEToggles() {
    ChaosPolicy politica = politica();
    politica.aplicarTimeoutDeterministico("PRT-2", "BEN-TIMEOUT");
    politica.aplicar(requisicao(true, true, true, 4, true));

    politica.reset();

    assertThat(politica.contadores()).isEmpty();
    assertThat(politica.estado()).isEqualTo(new ChaosPolicy.ChaosSnapshot(false, false, false, 0, false));
  }

  @Test
  void dormirEhInterrompivel() throws Exception {
    Thread interrompivel =
        new Thread(
            () -> ChaosPolicy.dormir(60_000L),
            "dormir-interrompivel");
    interrompivel.start();
    interrompivel.interrupt();
    interrompivel.join(5_000L);

    assertThat(interrompivel.isAlive()).isFalse();
    // O tratamento da interrupção rearma a flag: sinal de que o caminho foi exercitado.
    assertThat(interrompivel.isInterrupted()).isTrue();
  }

  @Test
  void snapshotsIguaisSaoComparaveis() {
    ChaosPolicy.ChaosSnapshot snapshot =
        new ChaosPolicy.ChaosSnapshot(true, false, true, 3, false);

    assertThat(snapshot).isEqualTo(new ChaosPolicy.ChaosSnapshot(true, false, true, 3, false));
    assertThat(snapshot).hasSameHashCodeAs(new ChaosPolicy.ChaosSnapshot(true, false, true, 3, false));
    assertThat(snapshot).isNotEqualTo(new ChaosPolicy.ChaosSnapshot(false, false, true, 3, false));
  }
}