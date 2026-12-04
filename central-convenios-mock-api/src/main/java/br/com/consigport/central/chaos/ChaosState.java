package br.com.consigport.central.chaos;

import br.com.consigport.central.api.CentralException;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/**
 * State of the panel-driven chaos toggles (§4.3 of the Payroll Hub panel spec).
 *
 * <p>Header-driven chaos ({@code X-Mock-*}) is orthogonal and untouched; this is the
 * surface the panel flips from the chaos console. Defaults: every toggle off and the
 * confirmation delay at its 2-second floor. All of it dies with the process.
 */
@Component
public class ChaosState {

  public static final int DELAY_MIN_SECONDS = 2;
  public static final int DELAY_MAX_SECONDS = 10;

  private volatile boolean agendaForceError;
  private volatile boolean statusForceTimeout;
  private volatile boolean rejectByMargin;
  private volatile int confirmationDelaySeconds = DELAY_MIN_SECONDS;
  private volatile boolean sleeping;
  /** Toggle name → instant it was turned on; absent while the toggle is off. */
  private final ConcurrentMap<String, Instant> desde = new ConcurrentHashMap<>();

  public ChaosState() {
    reset();
  }

  /** Current state, with how many seconds the first active toggle has been on. */
  public ChaosSnapshot snapshot() {
    Instant maisAntigo = desde.values().stream().min(Instant::compareTo).orElse(null);
    long ativoEmSegundos =
        maisAntigo == null ? 0 : Duration.between(maisAntigo, Instant.now()).getSeconds();
    return new ChaosSnapshot(
        agendaForceError, statusForceTimeout, rejectByMargin,
        confirmationDelaySeconds, sleeping, ativoEmSegundos);
  }

  /**
   * Partial update: only present fields change. The confirmation delay must stay in
   * {@code [2, 10]} seconds, otherwise {@code 400 REQUISICAO_INVALIDA} is thrown.
   */
  public ChaosSnapshot aplicar(ChaosPatch patch) {
    if (patch.agendaForceError() != null && patch.agendaForceError() != agendaForceError) {
      agendaForceError = patch.agendaForceError();
      registrar(Toggle.AGENDA_FORCE_ERROR, agendaForceError);
    }
    if (patch.statusForceTimeout() != null && patch.statusForceTimeout() != statusForceTimeout) {
      statusForceTimeout = patch.statusForceTimeout();
      registrar(Toggle.STATUS_FORCE_TIMEOUT, statusForceTimeout);
    }
    if (patch.rejectByMargin() != null && patch.rejectByMargin() != rejectByMargin) {
      rejectByMargin = patch.rejectByMargin();
      registrar(Toggle.REJECT_BY_MARGIN, rejectByMargin);
    }
    if (patch.sleeping() != null && patch.sleeping() != sleeping) {
      sleeping = patch.sleeping();
      registrar(Toggle.SLEEPING, sleeping);
    }
    if (patch.confirmationDelaySeconds() != null) {
      int delay = patch.confirmationDelaySeconds();
      if (delay < DELAY_MIN_SECONDS || delay > DELAY_MAX_SECONDS) {
        throw new CentralException(
            HttpStatus.BAD_REQUEST,
            "REQUISICAO_INVALIDA",
            "O atraso de confirmação deve ficar entre 2 e 10 segundos.");
      }
      confirmationDelaySeconds = delay;
    }
    return snapshot();
  }

  /** Restores the defaults: every toggle off, delay at 2 seconds. */
  public void reset() {
    agendaForceError = false;
    statusForceTimeout = false;
    rejectByMargin = false;
    confirmationDelaySeconds = DELAY_MIN_SECONDS;
    sleeping = false;
    desde.clear();
  }

  public boolean agendaForceError() {
    return agendaForceError;
  }

  public boolean statusForceTimeout() {
    return statusForceTimeout;
  }

  public boolean rejectByMargin() {
    return rejectByMargin;
  }

  public int confirmationDelaySeconds() {
    return confirmationDelaySeconds;
  }

  public boolean sleeping() {
    return sleeping;
  }

  /** True when at least one toggle is on. */
  public boolean anyActive() {
    return agendaForceError || statusForceTimeout || rejectByMargin || sleeping;
  }

  private void registrar(Toggle toggle, boolean agoraLigado) {
    if (agoraLigado) {
      desde.putIfAbsent(toggle.name(), Instant.now());
    } else {
      desde.remove(toggle.name());
    }
  }

  private enum Toggle {
    AGENDA_FORCE_ERROR,
    STATUS_FORCE_TIMEOUT,
    REJECT_BY_MARGIN,
    SLEEPING
  }

  /** Patch sent by {@code PUT /_panel/chaos}: absent fields keep their value. */
  public record ChaosPatch(
      Boolean agendaForceError,
      Boolean statusForceTimeout,
      Boolean rejectByMargin,
      Integer confirmationDelaySeconds,
      Boolean sleeping) {}

  /** Snapshot returned by {@code GET /_panel/chaos}. */
  public record ChaosSnapshot(
      boolean agendaForceError,
      boolean statusForceTimeout,
      boolean rejectByMargin,
      int confirmationDelaySeconds,
      boolean sleeping,
      long activeSinceSeconds) {}
}
