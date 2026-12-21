package br.com.consigport.central.store;

import br.com.consigport.central.domain.Operation;

/** Decide como uma operação aceita será processada até o estado terminal. */
public interface ProcessingPlanner {

  /**
   * Devolve o plano de processamento da operação.
   *
   * @param operacao a operação recém-aceita ({@code PENDENTE})
   * @return o caminho até o estado terminal, com atrasos e falhas transitórias
   */
  ProcessingPlan planFor(Operation operacao);
}
