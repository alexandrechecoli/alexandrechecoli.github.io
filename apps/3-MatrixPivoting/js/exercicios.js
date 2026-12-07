/* Exercícios prontos, tirados das aulas de PO I.
   M: matriz aumentada [A | b] (números ou frações em texto, ex. '1/2').
   base: variáveis da forma canônica pedida (1 = x1).
   aula: número de operações elementares da solução mostrada na aula (só para comparação;
   sem o campo quando a aula não resolve o sistema). */
(function (raiz) {
  'use strict';

  const EXERCICIOS = [
    {
      id: 'revA', grupo: 'Revisão de Álgebra', nome: 'Exemplo A',
      M: [[0, 2, 2, 2, 10], [1, -2, -1, 1, 2]], base: [1, 2], aula: 2,
    },
    {
      id: 'revB', grupo: 'Revisão de Álgebra', nome: 'Exemplo B',
      M: [[1, 3, 6], [3, 1, 6]], base: [1, 2], aula: 3,
    },
    {
      id: 'revC', grupo: 'Revisão de Álgebra', nome: 'Exemplo C',
      M: [[1, 1, 1, 1, 6], [3, 6, 1, 1, 2], [1, 4, 3, 1, 10]], base: [1, 2, 3], aula: 8,
    },
    {
      id: 'revD', grupo: 'Revisão de Álgebra', nome: 'Exemplo D',
      M: [[1, 1, 1, 1, 6], [3, 6, 1, 1, 2], [1, 4, 3, 1, 10]], base: [2, 3, 4], aula: 7,
    },
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = { EXERCICIOS };
  else raiz.EXERCICIOS = EXERCICIOS;
})(this);
