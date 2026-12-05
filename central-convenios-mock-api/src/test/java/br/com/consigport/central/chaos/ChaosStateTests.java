package br.com.consigport.central.chaos;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.consigport.central.api.CentralException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Cobre o estado dos toggles do console de caos do painel: patch parcial (só os campos
 * presentes mudam), os limites do atraso de confirmação em [2, 10], o instante em que
 * cada toggle foi ligado e o snapshot devolvido ao front.
 */
class ChaosStateTests {

  private ChaosState estado;

  @BeforeEach
  void novoEstado() {
    estado = new ChaosState();
  }

  private static ChaosState.ChaosPatch patch(
      Boolean agendaForceError,
      Boolean statusForceTimeout,
      Boolean rejectByMargin,
      Integer confirmationDelaySeconds,
      Boolean sleeping) {
    return new ChaosState.ChaosPatch(
        agendaForceError, statusForceTimeout, rejectByMargin, confirmationDelaySeconds, sleeping);
  }

  @Test
  void tudoDesligadoNoInicio() {
    ChaosState.ChaosSnapshot snapshot = estado.snapshot();

    assertThat(snapshot.agendaForceError()).isFalse();
    assertThat(snapshot.statusForceTimeout()).isFalse();
    assertThat(snapshot.rejectByMargin()).isFalse();
    assertThat(snapshot.sleeping()).isFalse();
    assertThat(snapshot.confirmationDelaySeconds()).isEqualTo(ChaosState.DELAY_MIN_SECONDS);
    assertThat(snapshot.activeSinceSeconds()).isZero();
    assertThat(estado.anyActive()).isFalse();
  }

  @Test
  void patchSemCamposNaoMudaNada() {
    ChaosState.ChaosSnapshot antes = estado.snapshot();

    ChaosState.ChaosSnapshot depois = estado.aplicar(patch(null, null, null, null, null));

    assertThat(depois).isEqualTo(antes);
    assertThat(estado.anyActive()).isFalse();
  }

  @Test
  void repetirOMesmoValorNaoReativaOToggle() {
    estado.aplicar(patch(true, null, null, null, null));
    estado.aplicar(patch(null, true, null, null, null));
    estado.aplicar(patch(null, null, true, null, null));
    estado.aplicar(patch(null, null, null, null, true));

    estado.aplicar(patch(true, null, null, null, null));
    estado.aplicar(patch(null, true, null, null, null));
    estado.aplicar(patch(null, null, true, null, null));
    ChaosState.ChaosSnapshot repetido = estado.aplicar(patch(null, null, null, null, true));

    assertThat(estado.agendaForceError()).isTrue();
    assertThat(estado.statusForceTimeout()).isTrue();
    assertThat(estado.rejectByMargin()).isTrue();
    assertThat(estado.sleeping()).isTrue();
    assertThat(repetido.agendaForceError()).isTrue();
    assertThat(repetido.statusForceTimeout()).isTrue();
    assertThat(repetido.rejectByMargin()).isTrue();
    assertThat(repetido.sleeping()).isTrue();
    assertThat(repetido.activeSinceSeconds()).isGreaterThanOrEqualTo(0);
    assertThat(estado.confirmationDelaySeconds()).isEqualTo(ChaosState.DELAY_MIN_SECONDS);
  }

  @Test
  void cadaToggleLigaEDesliga() {
    estado.aplicar(patch(true, null, null, null, null));
    assertThat(estado.agendaForceError()).isTrue();
    assertThat(estado.anyActive()).isTrue();
    estado.aplicar(patch(false, null, null, null, null));
    assertThat(estado.agendaForceError()).isFalse();
    assertThat(estado.anyActive()).isFalse();

    estado.aplicar(patch(null, true, null, null, null));
    assertThat(estado.statusForceTimeout()).isTrue();
    assertThat(estado.anyActive()).isTrue();
    estado.aplicar(patch(null, false, null, null, null));
    assertThat(estado.statusForceTimeout()).isFalse();
    assertThat(estado.anyActive()).isFalse();

    estado.aplicar(patch(null, null, true, null, null));
    assertThat(estado.rejectByMargin()).isTrue();
    assertThat(estado.anyActive()).isTrue();
    estado.aplicar(patch(null, null, false, null, null));
    assertThat(estado.rejectByMargin()).isFalse();
    assertThat(estado.anyActive()).isFalse();

    estado.aplicar(patch(null, null, null, null, true));
    assertThat(estado.sleeping()).isTrue();
    assertThat(estado.anyActive()).isTrue();
    estado.aplicar(patch(null, null, null, null, false));
    assertThat(estado.sleeping()).isFalse();
    assertThat(estado.anyActive()).isFalse();
  }

  @Test
  void atrasoDeConfirmacaoAceitaOsLimites() {
    assertThat(estado.aplicar(patch(null, null, null, 2, null)).confirmationDelaySeconds())
        .isEqualTo(2);
    assertThat(estado.aplicar(patch(null, null, null, 10, null)).confirmationDelaySeconds())
        .isEqualTo(10);
  }

  @Test
  void atrasoDeConfirmacaoForaDaFaixaEhRecusado() {
    for (int invalido : new int[] {1, 11}) {
      assertThatThrownBy(() -> estado.aplicar(patch(null, null, null, invalido, null)))
          .isInstanceOf(CentralException.class)
          .hasMessageContaining("entre 2 e 10");
    }
    assertThat(estado.snapshot().confirmationDelaySeconds())
        .isEqualTo(ChaosState.DELAY_MIN_SECONDS);
  }

  @Test
  void resetRestauraOsPadroes() {
    estado.aplicar(patch(true, true, true, 8, true));

    estado.reset();

    assertThat(estado.snapshot())
        .isEqualTo(
            new ChaosState.ChaosSnapshot(false, false, false, ChaosState.DELAY_MIN_SECONDS, false, 0));
    assertThat(estado.anyActive()).isFalse();
  }

  @Test
  @DisplayName("O snapshot informa há quantos segundos o toggle mais antigo está ligado")
  void snapshotInformaOTempoDoToggleMaisAntigo() throws Exception {
    estado.aplicar(patch(true, null, null, null, null));
    Thread.sleep(1100);

    assertThat(estado.snapshot().activeSinceSeconds()).isGreaterThanOrEqualTo(1);

    estado.aplicar(patch(null, null, null, null, true));

    assertThat(estado.snapshot().activeSinceSeconds()).isGreaterThanOrEqualTo(1);
  }

  @Test
  void snapshotsIguaisSaoComparaveis() {
    ChaosState.ChaosPatch patch = patch(true, false, false, 4, false);

    assertThat(patch).isEqualTo(patch(true, false, false, 4, false));
    assertThat(patch).hasSameHashCodeAs(patch(true, false, false, 4, false));
    assertThat(patch).isNotEqualTo(patch(false, false, false, 4, false));
    assertThat(estado.snapshot()).isEqualTo(estado.snapshot());
    assertThat(estado.snapshot()).hasSameHashCodeAs(estado.snapshot());
  }
}