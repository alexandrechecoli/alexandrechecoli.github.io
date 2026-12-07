/* Frações exatas com BigInt: as contas do pivoteamento nunca usam decimais.
   Carregado pelo index.html (global Fracao) e pelos testes no Node (require). */
(function (raiz) {
  'use strict';

  function mdc(a, b) {
    if (a < 0n) a = -a;
    if (b < 0n) b = -b;
    while (b) { const t = a % b; a = b; b = t; }
    return a;
  }

  class Fracao {
    constructor(n, d = 1n) {
      n = BigInt(n);
      d = BigInt(d);
      if (d === 0n) throw new Error('Divisão por zero.');
      if (d < 0n) { n = -n; d = -d; }
      const g = mdc(n, d) || 1n;
      this.n = n / g;
      this.d = d / g;
    }

    /* "3", "-2", "1/2", "-12/5", "0.5", "1,25". Devolve null se não for número. */
    static ler(texto) {
      const s = String(texto).trim().replace(/[−–]/g, '-').replace(',', '.');
      let m = s.match(/^([+-]?)(\d+)\/(\d+)$/);
      if (m) {
        if (/^0+$/.test(m[3])) return null;
        const f = new Fracao(BigInt(m[2]), BigInt(m[3]));
        return m[1] === '-' ? f.neg() : f;
      }
      m = s.match(/^([+-]?)(\d*)(?:\.(\d+))?$/);
      if (m && (m[2] || m[3])) {
        const dec = m[3] || '';
        const f = new Fracao(BigInt((m[2] || '0') + dec), 10n ** BigInt(dec.length));
        return m[1] === '-' ? f.neg() : f;
      }
      return null;
    }

    soma(o) { return new Fracao(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { return new Fracao(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { return new Fracao(this.n * o.n, this.d * o.d); }
    div(o) {
      if (o.n === 0n) throw new Error('Divisão por zero.');
      return new Fracao(this.n * o.d, this.d * o.n);
    }
    neg() { return new Fracao(-this.n, this.d); }
    abs() { return this.n < 0n ? this.neg() : this; }

    get zero() { return this.n === 0n; }
    get um() { return this.n === 1n && this.d === 1n; }
    get inteiro() { return this.d === 1n; }
    sinal() { return this.n > 0n ? 1 : this.n < 0n ? -1 : 0; }
    igual(o) { return this.n === o.n && this.d === o.d; }

    toString() { return this.d === 1n ? String(this.n) : this.n + '/' + this.d; }
    latex() {
      if (this.d === 1n) return String(this.n);
      return (this.n < 0n ? '-' : '') + '\\frac{' + (this.n < 0n ? -this.n : this.n) + '}{' + this.d + '}';
    }
  }

  Fracao.ZERO = new Fracao(0n);
  Fracao.UM = new Fracao(1n);
  Fracao.MENOS_UM = new Fracao(-1n);

  if (typeof module !== 'undefined' && module.exports) module.exports = { Fracao };
  else raiz.Fracao = Fracao;
})(this);
