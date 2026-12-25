/* Contas da ficha de Lunária. Funções puras: herói + catálogo dão os números. */
(function (raiz) {
'use strict';
const ATR = ['for', 'des', 'con', 'int', 'sab', 'car'];
const NOME = { for: 'Força', des: 'Destreza', con: 'Constituição', int: 'Inteligência', sab: 'Sabedoria', car: 'Carisma' };
const SIGLA = Object.fromEntries(ATR.map(a => [NOME[a], a]));
const mod = v => Math.floor((v - 10) / 2);
const sinal = n => n < 0 ? '−' + -n : n > 0 ? '+' + n : '0';
const pbDe = n => Math.ceil(n / 5);
const semAcento = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const texto = h => String(h || '').replace(/<\/(p|li|tr)>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const slotsDe = s => { s = String(s); const m = s.match(/^(\d+)\/(\d+)/); return m ? m[1] / m[2] : parseFloat(s.replace(',', '.')) || 0; };
const numero = n => String(Math.round(n * 100) / 100).replace('.', ',');

/* Classes que nascem de outra herdam estes poderes dela. */
const HERDA = {
  paladino: ['guerreiro', ['Estilo de Luta', 'Ataque Extra', 'Veterano de Guerra']],
  patrulheiro: ['ladino', ['Especialização', 'Gíria dos Canais', 'Evasão', 'Malandragem']],
  feiticeiro: ['mago', ['Primeira Faísca', 'Casca da Trama', 'Fio Afiado']],
};
const PM_CHEIO = [4, 6, 10, 12, 18, 20, 22, 24, 30, 36, 50, 56, 60, 70, 74, 78, 82, 90, 96, 100, 106, 110, 116, 122, 130];
const PM_TERCO = [0, 0, 4, 4, 6, 6, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42];
const CUSTO = [0, 2, 3, 6, 9, 15, 25, 35, 40, 60, 70];
const faixa = (n, cortes) => cortes.reduce((v, [de, q]) => n >= de ? q : v, 0);
const circuloMeio = n => faixa(n, [[2, 1], [5, 2], [9, 3], [13, 4], [17, 5], [21, 6]]);
const circuloTerco = n => faixa(n, [[3, 1], [7, 2], [13, 3], [19, 4], [21, 5]]);

/* Golpes naturais dos povos: [nome, dado, tipo, atributos]. */
const NATURAL = {
  centauro: ['Cascos', '1d4', 'Concussão', ['for']], minotauro: ['Chifres', '1d6', 'Perfurante', ['for']],
  'povo-gato': ['Garras', '1d4', 'Cortante', ['for', 'des']], 'povo-passaro': ['Garras', '1d4', 'Cortante', ['for', 'des']],
  reptante: ['Mordida', '1d6', 'Perfurante', ['for']], satiro: ['Chifres', '1d4', 'Concussão', ['for']],
  'animal-canideos': ['Mordida', '1d6', 'Perfurante', ['for']], 'animal-rapinas': ['Garras', '1d4', 'Cortante', ['for', 'des']],
  'animal-robustos': ['Mãos Pesadas', '1d6', 'Concussão', ['for']],
};
/* Perícias que o povo já dá, e quantas ele deixa escolher. */
const POVO_PER = {
  papao: { tem: ['Furtividade'] }, centauro: { tem: ['Sobrevivência'] }, duplicante: { um: ['Enganação', 'Intuição'] },
  'gnomo-da-pedra': { tem: ['Furtividade'] }, humano: { livres: 1 }, 'humano-titanico': { tem: ['Atletismo'] },
  laparlonj: { tem: ['Percepção'] }, 'meio-elfo': { livres: 2 }, morfo: { um: ['Percepção', 'Sobrevivência'] },
  'povo-corvo': { tem: ['Percepção'] }, 'povo-passaro': { tem: ['Percepção'] }, satiro: { tem: ['Atuação'] },
  'elfo-das-cinzas': { tem: ['Sobrevivência'] }, 'elfo-lunar': { um: ['Arcanismo'] }, 'animal-rapinas': { tem: ['Percepção'] },
};
/* Ferramentas que vêm do povo ou da subclasse. */
const POVO_FER = {
  anao: 'Ferreiro, pedreiro ou joalheiro (uma)', gnomo: 'Uma ferramenta de artesão', goblin: 'Uma ferramenta, o seu ofício',
  humano: 'Uma à sua escolha', kobold: 'Ferramentas de ladrão', satiro: 'Um instrumento musical',
};
/* O que a subclasse muda nos números. n é o nível em que vale. */
const SUB = {
  'clerigo/dominio-da-luxuria': { tem: ['Persuasão'], dobra: ['Persuasão'] },
  'clerigo/dominio-da-inveja': { tem: ['Enganação', 'Furtividade'], esp: 1 },
  'clerigo/gula-a-panela': { tem: ['Sobrevivência', 'Intimidação'], esp: 1 },
  'clerigo/gula-variante-cabe-mais-um': { tem: ['Sobrevivência', 'Intimidação'], esp: 1 },
  'clerigo/dominio-da-preguica': { tem: ['Religião', 'Arcanismo'], esp: 1 },
  'clerigo/dominio-do-orgulho': { tem: ['Intimidação', 'Persuasão'], esp: 1 },
  'clerigo/dominio-do-sonho': { tem: ['Intuição', 'Atuação'], esp: 1 },
  'clerigo/dominio-da-vida': { pesada: 1 }, 'clerigo/dominio-da-lei': { pesada: 1 },
  'clerigo/dominio-da-morte': { marcial: 1 },
  'clerigo/dominio-da-tempestade': { pesada: 1, marcial: 1 }, 'clerigo/dominio-da-guerra': { pesada: 1, marcial: 1 },
  'bruxo/bruxa-da-ira': { media: 1, escudo: 1 },
  'bruxo/lamina-maldita': { media: 1, escudo: 1, marcial: 1, arma: 'car' },
  'andarilho-do-vazio/profeta': { tem: ['Intuição'], ini: 'sab', corpo: 'sab', magia: 'meio' },
  'andarilho-do-vazio/arquiteto': { corpo: 'int', magia: 'meio' },
  'andarilho-do-vazio/soberano-do-nada': { magia: 'cheio' },
  'andarilho-do-vazio/receptaculo': { arma: 'con' },
  'guerreiro/lamina-arcana': { magia: 'terco' }, 'ladino/trapaceiro-do-veu': { magia: 'terco' },
  'guerreiro/punho-rubro': { n: 6, tem: ['Intimidação'] }, 'barbaro/amante-da-ira': { n: 6, tem: ['Persuasão', 'Intimidação'] },
  'monge/sonho-acordado': { n: 3, tem: ['Atuação'] },
  'ladino/corsario-do-mar-de-dentro': { n: 3, ini: 'car' }, 'patrulheiro/espreitador-sombrio': { n: 3, ini: 'sab' },
  'mago/escola-da-ampulheta': { n: 3, ini: 'int' },
  'bardo/colegio-do-aco': { n: 3, media: 1, armas: ['Cimitarra'] }, 'avatar/eco-de-arthur': { n: 3, pesada: 1 },
};
const OURO = { guerreiro: '1d12', paladino: '1d12', avatar: '1d12', clerigo: '1d10', druida: '1d10', 'andarilho-do-vazio': '1d10',
  ladino: '1d8', patrulheiro: '1d8', bardo: '1d8', barbaro: '1d6', mago: '1d6', feiticeiro: '1d6', artifice: '1d6', bruxo: '1d6', monge: '1d4' };
const ESTILOS = ['Arqueria', 'Defesa', 'Duelo', 'Armas Grandes', 'Duas Armas', 'Proteção', 'Ataque Desarmado'];
const ESTILO_NIVEL = { guerreiro: 1, paladino: 1, patrulheiro: 2, avatar: 3 };

function novo() {
  return { v: 1, nome: '', jogador: '', frase: '', nivel: 1, classe: '', sub: '', povo: '', mais: {}, marca: '', astral: null,
    ante: '', base: { for: 9, des: 9, con: 9, int: 9, sab: 9, car: 9 }, pred: '', pred2: '', evol: {}, per: [], perLivres: [], perPovo: '',
    esp: [], foco: '', resEsc: '', resExtra: [], estilo: '', armas: [], armadura: '', escudo: false, itens: [], ouroDado: null, ouro: null,
    truques: [], magias: [], grimorio: [], ferramentas: '', idiomas: '', resposta: '',
    divida: { quem: '', quita: '', nunca: '' }, aparencia: '', notas: '', poderes: [], fora: [], foto: '', cor: '',
    extra: { pv: 0, ca: 0, ini: 0, desl: 0, ataque: 0, cd: 0, pm: 0 } };
}

function criar(C) {
  const cls = Object.fromEntries(C.classes.map(c => [c.id, c]));
  const povos = Object.fromEntries(C.povos.map(p => [p.id, p]));
  const antes = Object.fromEntries(C.antecedentes.map(a => [a.id, a]));
  const armas = Object.fromEntries(C.armas.map(a => [a.nome, a]));
  const armaduras = Object.fromEntries(C.armaduras.map(a => [a.nome, a]));
  const magias = Object.fromEntries(C.magias.map(m => [m.nome, m]));
  const tudoCar = [...C.caracteristicas, ...C.dosPovos, ...C.mutacoes];
  const carac = Object.fromEntries(tudoCar.map(c => [c.nome, c]));
  const slotItem = Object.fromEntries([...C.itens.map(i => [i.nome, slotsDe(i.slots)]), ...C.ferramentas.map(i => [i.nome, slotsDe(i.slots)])]);

  const sub = h => cls[h.classe]?.subs.find(s => s.id === h.sub);
  const regraSub = h => { const r = SUB[h.classe + '/' + h.sub]; return r && h.nivel >= (r.n || 1) ? r : {}; };

  /* As escolhas de evolução que o nível já abriu. */
  function evolucoes(h) {
    const out = [];
    for (let n = 2; n <= h.nivel; n++) {
      const dupla = (n === 6 || n === 14) && /^(guerreiro|paladino)$/.test(h.classe) || n === 10 && /^(ladino|patrulheiro)$/.test(h.classe);
      if (dupla) out.push({ id: n + 'a', n, tipo: 'atr' }, { id: n + 'b', n, tipo: 'car' });
      else if (n % 2 === 0) out.push({ id: n + 'a', n, tipo: 'livre' });
      if (h.classe === 'avatar' && (n === 3 || n === 7)) out.push({ id: n + 'x', n, tipo: 'atr' }, { id: n + 'y', n, tipo: 'atr' });
    }
    return out;
  }
  const predLista = h => {
    const c = cls[h.classe]; if (!c) return [];
    if (h.classe === 'andarilho-do-vazio') { const a = sub(h)?.ancora; return a ? [a] : []; }
    const l = ATR.filter(a => c.pred.includes(NOME[a])).sort((a, b) => c.pred.indexOf(NOME[a]) - c.pred.indexOf(NOME[b]));
    return l.length ? l : ATR;
  };
  const limites = n => { const e = n >= 23 ? 22 : n >= 21 ? 20 : n >= 17 ? 18 : n >= 13 ? 16 : 14; return [e, e + 2]; };

  function atributos(h) {
    const v = {}, conta = {};
    const p = povos[h.povo];
    for (const a of ATR) {
      let povo = p?.mais[a] || 0;
      if (p) for (const q of p.livre) if (h.mais['m' + q] === a) povo += q;
      let evo = 0;
      for (const e of evolucoes(h)) { const x = h.evol[e.id]; if (x && x.t === 'atr' && x.v === a) evo++; }
      let t = h.base[a] + povo + evo;
      if (h.classe === 'avatar' && h.nivel >= 12) t = Math.max(11, t);
      v[a] = t; conta[a] = { base: h.base[a], povo, evo };
    }
    return { v, conta };
  }

  function habilidades(h) {
    const out = [], c = cls[h.classe], n = h.nivel, fora = new Set(h.fora);
    const pe = (grupo, x) => { if (!fora.has(grupo + '|' + x.nome)) out.push({ grupo, ...x }); };
    if (c) {
      const hd = HERDA[c.id];
      const l = hd ? [...cls[hd[0]].feitos.filter(f => hd[1].includes(f.nome)), ...c.feitos] : c.feitos;
      for (const f of l.filter(f => f.n <= n && !(f.nome === 'Primeira Faísca' && n >= 5)).sort((a, b) => a.n - b.n)) {
        if (/^(Domínio|Patrono|Juramento)$/.test(f.nome)) continue;
        let x = f;
        if (f.nome === 'Estilo de Luta') x = estiloDe(h, f);
        if (f.nome === 'Ataque Extra' && c.id === 'paladino') x = { ...f, h: '<p>Você ataca <strong>' + (n >= 17 ? 'três' : 'duas') + ' vezes</strong> na ação de Ataque.</p>' };
        pe('classe', x);
        if (/^Memória Muscular$|Estilo de Luta e/.test(f.nome) && h.estilo) pe('classe', { ...estiloDe(h, cls.guerreiro.feitos.find(q => q.nome === 'Estilo de Luta')), n: f.n });
      }
      for (const f of sub(h)?.poderes || []) if (f.n <= n) pe('sub', f);
    }
    const p = povos[h.povo];
    if (p) {
      for (const t of p.tracos) if (!(h.astral && h.astral.sai === t.nome)) pe('povo', t);
      if (h.astral) {
        const a = C.astral.find(x => x[0] === h.astral.como);
        if (a) pe('povo', { nome: 'Travessia: ' + a[0], h: '<p>' + a[2] + '.</p>' });
        pe('povo', { nome: 'Memória de Duas Eras', h: '<p>Um lugar e uma pessoa que você conheceu na antiga Penasia. Escolha com o Mestre.</p>' });
        pe('povo', { nome: 'Comum Antigo', h: '<p>Você fala e lê a língua da antiga Penasia.</p>' });
      }
      if (h.marca && p.id.startsWith('animal')) {
        const m = C.marca.find(x => x[0] === String(h.marca));
        if (m) { const [t, ...r] = m[1].split('. '); pe('povo', { nome: 'Marca: ' + t, h: '<p>' + r.join('. ') + '</p>' }); }
      }
    }
    for (const e of evolucoes(h)) { const x = h.evol[e.id]; if (x && x.t === 'car' && carac[x.v]) pe('car', { n: e.n, nome: x.v, h: carac[x.v].h }); }
    for (const x of h.poderes) if (x.nome) out.push({ grupo: 'meu', nome: x.nome, h: '<p>' + esc(x.t || '') + '</p>' });
    return out;
  }
  function estiloDe(h, f) {
    if (!h.estilo) return f;
    const li = (f.h.match(/<li>.*?<\/li>/g) || []).find(l => texto(l).startsWith(h.estilo));
    return { n: 1, nome: 'Estilo de Luta: ' + h.estilo, h: '<p>' + (li ? texto(li).replace(/^[^:.]*[:.]\s*/, '') : '') + '</p>' };
  }

  function pericias(h, V, pb) {
    const c = cls[h.classe], tem = new Map(), S = regraSub(h), r = POVO_PER[h.povo] || {}, rep = [];
    const poe = (x, de) => { if (!x) return; if (tem.has(x)) rep.push(x); else tem.set(x, de); };
    antes[h.ante]?.per.forEach(x => poe(x, 'antecedente'));
    const troca = h.astral && povos[h.povo]?.tracos.find(t => t.nome === h.astral.sai);
    const tirou = troca ? texto(troca.h) : '';
    (r.tem || []).filter(x => !tirou.includes(x)).forEach(x => poe(x, 'povo'));
    if (r.um && !tirou.includes(r.um[0])) poe(h.perPovo, 'povo');
    if (h.astral?.como === 'Ficou') ['História', 'Intuição'].forEach(x => poe(x, 'povo'));
    if (h.astral?.como === 'Ficou de guarda') poe('Percepção', 'povo');
    if (String(h.marca) === '2' && h.povo.startsWith('animal')) poe('Intimidação', 'povo');
    (S.tem || []).forEach(x => poe(x, 'subclasse'));
    const fixas = new Map(tem);
    h.per.forEach(x => { if (!tem.has(x)) tem.set(x, 'classe'); });
    h.perLivres.forEach(x => { if (!tem.has(x)) tem.set(x, 'livre'); });
    let q = 0, lista = C.pericias.map(p => p.nome);
    if (c) {
      q = { Duas: 2, Três: 3, Quatro: 4 }[c.pericias.split(/[ ,]/)[0]] || 2;
      if (/ entre /.test(c.pericias)) lista = lista.filter(p => c.pericias.includes(p));
    }
    const livres = (/^(Aprendizado|Aprendizado Duplo)$/.test(h.astral?.sai || '') ? 0 : r.livres || 0) + rep.length;
    let esp = S.esp || 0;
    const n = h.nivel;
    if (/^(ladino|patrulheiro)$/.test(h.classe)) esp += n >= 6 ? 4 : 2;
    if (h.classe === 'bardo') esp += n >= 10 ? 4 : n >= 3 ? 2 : 0;
    if (h.classe === 'mago' && n >= 2) esp += 1;
    if (h.classe === 'avatar' && n >= 7) esp += 2;
    const dobra = new Set([...h.esp.filter(x => tem.has(x)), ...(S.dobra || [])]);
    const est = -(parseInt(String(armaduras[h.armadura]?.est || '').replace('−', '-')) || 0);
    const linhas = C.pericias.map(p => {
      const g = tem.has(p.nome) ? dobra.has(p.nome) ? 2 : 1 : 0;
      let b = mod(V[p.atr]) + pb * g;
      if (!g && h.classe === 'bardo' && n >= 2) b += Math.max(1, Math.floor(pb / 2));
      if (p.nome === 'Percepção' && V.sab < 8) b -= 3;
      const x = { ...p, grau: g, b, de: tem.get(p.nome) || '' };
      if (est && /^(Acrobacia|Atletismo|Furtividade|Prestidigitação)$/.test(p.nome)) x.com = b - est;
      return x;
    });
    return { linhas, fixas, q, lista, livres, esp, rep, dobraFixa: S.dobra || [], est };
  }

  function dominaArma(h, a) {
    const c = cls[h.classe], S = regraSub(h); if (!c) return false;
    const t = semAcento(c.armas), nm = semAcento(a.nome);
    if (S.marcial && a.marcial || (S.armas || []).includes(a.nome)) return true;
    if (!a.marcial && /simples/.test(t) || a.marcial && /marciais/.test(t)) return true;
    const raiz = x => x.replace(/s\b/g, '').replace(/ de /g, ' ').trim();
    return t.replace(/\.$/, '').split(/, | e /).map(raiz).some(x => x === raiz(nm) || x + ' curta' === raiz(nm) && x === 'foice');
  }
  function dominaArmadura(h, a) {
    const c = cls[h.classe], S = regraSub(h); if (!c || !a) return true;
    const t = semAcento(c.armaduras);
    const car = Object.values(h.evol).map(x => x?.v);
    if (a.cat === 'escudo') return /escudo/.test(t) || !!S.escudo || car.includes('Proteção Moderada');
    if (/^todas/.test(t)) return true;
    return { leve: /leves/.test(t) || car.includes('Proteção Leve'), media: /medias/.test(t) || !!S.media || car.includes('Proteção Moderada'),
      pesada: !!S.pesada || car.includes('Proteção Pesada') }[a.cat];
  }

  function magiaDe(h, V, pb) {
    const c = h.classe, n = h.nivel, T = cls[c]?.tabela?.[n - 1] || {}, S = regraSub(h);
    const i = x => parseInt(String(x).replace(/\D/g, '')) || 0;
    let k, m = null;
    const meio = (atr, lista, truques, qtd, rot) => n >= 2 || truques ? { atr, lista: [lista], pm: n >= 2 ? 2 * n : 0, circ: circuloMeio(n), truques, magias: n >= 2 ? Math.max(1, qtd) : 0, rot } : null;
    switch (c) {
      case 'mago': m = { atr: 'int', lista: ['Mago e Feiticeiro'], pm: i(T.pm), circ: i(T.circulo), truques: i(T.truques), magias: Math.max(1, mod(V.int) + n), rot: 'preparadas', grim: 6 + 2 * (n - 1) }; break;
      case 'feiticeiro': { const M = cls.mago.tabela[n - 1];
        m = { atr: 'car', lista: ['Mago e Feiticeiro'], pm: i(M.pm), circ: i(M.circulo), truques: i(M.truques) + 1, magias: 1 + Math.min(n, 11) + [13, 15, 17, 21, 23, 25].filter(x => n >= x).length, rot: 'conhecidas' }; break; }
      case 'bardo': m = { atr: 'car', lista: ['Bardo'], pm: i(T.pm), circ: i(T.circulo), truques: i(T.truques), magias: i(T.magias), rot: 'conhecidas' }; break;
      case 'clerigo': m = { atr: 'sab', lista: ['Clérigo'], pm: i(T.pm), circ: i(T.circulo), truques: i(T.truques), magias: Math.max(1, mod(V.sab) + n), rot: 'preparadas' }; break;
      case 'druida': { const M = cls.clerigo.tabela[n - 1];
        m = { atr: 'sab', lista: ['Druida'], pm: i(M.pm), circ: i(M.circulo), truques: faixa(n, [[1, 2], [4, 3], [10, 4], [25, 5]]), magias: Math.max(1, mod(V.sab) + n), rot: 'preparadas' }; break; }
      case 'bruxo': m = { atr: 'car', lista: ['Bruxo'], pm: 0, espacos: i(T.espacos), circ: i(T.circulo), truques: i(T.truques), magias: i(T.magias), rot: 'conhecidas' }; break;
      case 'avatar': if (n >= 2) m = { atr: h.foco || 'int', lista: null, pm: i(T.pm), circ: i(T.circulo), truques: i(T.truques), magias: i(T.magias), rot: 'conhecidas', espacos: n >= 12 ? 2 : 0 }; break;
      case 'paladino': m = meio('car', 'Paladino', 0, mod(V.car) + (n >> 1), 'preparadas'); break;
      case 'patrulheiro': m = meio('sab', 'Patrulheiro', 0, mod(V.sab) + (n >> 1), 'conhecidas'); break;
      case 'artifice': m = meio('int', 'Artífice', faixa(n, [[1, 2], [10, 3], [14, 4], [22, 5]]), mod(V.int) + (n >> 1), 'preparadas'); break;
    }
    if (S.magia === 'cheio') m = { atr: 'car', lista: ['Andarilho'], pm: PM_CHEIO[n - 1], circ: i(cls.mago.tabela[n - 1].circulo), truques: faixa(n, [[1, 3], [10, 4], [20, 5]]), magias: Math.max(1, mod(V.car) + n), rot: 'conhecidas' };
    if (S.magia === 'meio') { k = h.sub === 'arquiteto' ? 'int' : 'sab'; m = meio(k, 'Andarilho', faixa(n, [[1, 2], [10, 3], [20, 4]]), mod(V[k]) + (n >> 1), 'conhecidas'); }
    if (S.magia === 'terco' && n >= 3) m = { atr: 'int', lista: ['Mago e Feiticeiro'], pm: PM_TERCO[n - 1], circ: circuloTerco(n), truques: null, magias: null, rot: 'conhecidas' };
    if (!m) return null;
    m.pm += h.extra.pm || 0;
    m.mod = mod(V[m.atr]);
    m.ataque = pb + m.mod; m.cd = 8 + pb + m.mod + (h.extra.cd || 0);
    m.custo = CUSTO;
    /* magias que a subclasse sempre deixa prontas */
    m.sempre = [];
    const sb = sub(h);
    if (sb?.magias && c === 'clerigo') for (const [q, l] of sb.magias) if (q <= n) m.sempre.push(...l.map(x => x.replace(/[ .]+$/, '')));
    m.mais = c === 'bruxo' && sb?.magias ? sb.magias.flatMap(x => x[1]).map(x => x.replace(/[ .]+$/, '')) : [];
    return m;
  }
  /* Nomes que o herói pode escolher neste círculo. */
  function opcoesMagia(m, circ) {
    const s = new Set();
    for (const l of m.lista || Object.keys(C.listas)) (C.listas[l]?.[circ] || []).forEach(x => s.add(x));
    m.mais.forEach(x => { if (magias[x]?.c === circ) s.add(x); });
    return [...s].filter(x => magias[x]).sort((a, b) => a.localeCompare(b, 'pt'));
  }

  function calc(h) {
    const n = h.nivel, pb = pbDe(n), c = cls[h.classe], p = povos[h.povo], S = regraSub(h);
    const { v: V, conta } = atributos(h), M = Object.fromEntries(ATR.map(a => [a, mod(V[a])]));
    const car = evolucoes(h).map(e => h.evol[e.id]).filter(x => x?.t === 'car').map(x => x.v);
    const traco = t => p?.tracos.some(x => x.nome === t) && h.astral?.sai !== t;
    const T = c?.tabela?.[n - 1] || {}, x = h.extra;
    const r = { n, pb, V, M, conta, classe: c, povo: p, sub: sub(h), ante: antes[h.ante], avisos: [] };

    /* vida */
    const dado = c ? +c.dado.slice(1) : 0;
    r.dado = dado;
    if (dado) {
      let pv = Math.max(1, dado + M.con) + (n - 1) * Math.max(1, dado / 2 + 1 + M.con);
      if (h.classe === 'avatar' && n >= 12) pv -= 12;
      if (h.sub === 'sangue-de-dragao' && n >= 3) pv += n;
      if (car.includes('Robusto')) pv += n;
      r.pv = Math.max(1, pv + (x.pv || 0));
    }
    /* defesa */
    const arm = armaduras[h.armadura], esc = h.escudo ? Math.ceil(pb / 2) : 0, cas = traco('Carapaça');
    const harm = h.classe === 'avatar' && ATR.every(a => V[a] >= 9), foco = M[h.foco] || 0;
    const base = V.des < 4 ? 7 + M.des : 7 + pb + M.des;
    let ops;
    if (cas) ops = [['Carapaça', 16, 1]];
    else if (arm) ops = [[arm.nome, +arm.base + pb + (arm.cat === 'leve' ? M.des : arm.cat === 'media' ? Math.min(2, M.des) : 0) + (h.estilo === 'Defesa' && n >= (ESTILO_NIVEL[h.classe] || 99) ? 1 : 0), 1]];
    else {
      ops = [['Sem armadura', base, 1]];
      if (h.classe === 'barbaro') ops.push(['Defesa sem Armadura', base + M.con, 1]);
      if (h.classe === 'monge') ops.push(['Defesa Desarmada', base + M.sab, 0]);
      if (harm && h.foco) ops.push(['Mente Unificada', 8 + pb + M.des + foco, 1]);
      if (h.sub === 'receptaculo') ops.push(['Carne de Antimatéria', 8 + pb + M.con, 1]);
      if (h.sub === 'sangue-de-dragao' && n >= 3) ops.push(['Escama', 9 + pb + M.des, 1]);
      if (traco('Escamas')) ops.push(['Escamas', 12 + M.des, 1]);
      if (car.includes('Couro Dracônico')) ops.push(['Couro Dracônico', 13 + M.des, 1]);
    }
    const melhor = ops.map(([a, b, e]) => [a, b + (e ? esc : 0)]).sort((a, b) => b[1] - a[1])[0];
    if (h.classe === 'monge' && h.sub === 'punho-das-cinzas' && n >= 14) melhor[1] += 2;
    r.ca = melhor[1] + (x.ca || 0); r.caDe = melhor[0] + (h.escudo ? ' e escudo' : '');
    if (cas && h.armadura) r.avisos.push('Tortuga não veste armadura. A CA dele é a do casco.');
    if (arm && !dominaArmadura(h, arm)) r.avisos.push('Sua classe não domina ' + arm.nome + ': Desvantagem em ataques, testes de Força e Destreza, e nada de magia.');
    if (h.escudo && !dominaArmadura(h, { cat: 'escudo' })) r.avisos.push('Sua classe não domina escudos.');
    if (arm && /barbaro/.test(h.classe) && arm.cat === 'pesada') r.avisos.push('A Fúria não funciona de armadura pesada.');

    /* iniciativa */
    r.ini = M.des + (S.ini ? M[S.ini] : 0) + (traco('Prontidão') ? pb : 0) + (x.ini || 0);
    r.per = pericias(h, V, pb);
    r.passiva = 10 + r.per.linhas.find(q => q.nome === 'Percepção').b;

    /* resistências */
    const res = new Set(c ? ATR.filter(a => new RegExp(NOME[a]).test(c.res.split('Se a')[0])) : []);
    if (h.classe === 'andarilho-do-vazio') { res.clear(); res.add('con'); const a = r.sub?.ancora; if (a && a !== 'con') res.add(a); else if (h.resEsc) res.add(h.resEsc[0] || h.resEsc); }
    if (h.classe === 'avatar') (Array.isArray(h.resEsc) ? h.resEsc : []).slice(0, 2).forEach(a => res.add(a));
    if (h.classe === 'monge' && n >= 14) ATR.forEach(a => res.add(a));
    if (h.classe === 'ladino' && n >= 15) res.add('sab');
    if (h.classe === 'druida' && n >= 25) res.add('con');
    h.resExtra.forEach(a => res.add(a));
    r.res = Object.fromEntries(ATR.map(a => [a, { tem: res.has(a), b: M[a] + (res.has(a) ? pb : 0) }]));

    /* carga */
    const dobro = traco('Corpo Robusto') || traco('Corpo Equino') || traco('Constituição Poderosa');
    r.cargaMax = V.for * (dobro ? 2 : 1);
    let k = (arm ? slotsDe(arm.slots) : 0) + (h.escudo ? 2 : 0);
    for (const a of h.armas) { const w = armas[a.nome]; if (w) k += w.nome === 'Dardo' ? Math.ceil((a.q || 1) / 10 * 2) / 2 : slotsDe(w.slots) * (a.q || 1); }
    for (const i of h.itens) k += (+i.s || 0) * (i.q || 1);
    r.carga = k;
    const passou = k - r.cargaMax;

    /* deslocamento */
    let d = p ? parseFloat(p.desl.replace(',', '.')) : 9;
    if (h.classe === 'barbaro' && arm?.cat !== 'pesada') d += n >= 13 ? 6 : n >= 5 ? 3 : 0;
    if (h.classe === 'monge' && !arm && !h.escudo) d += parseFloat(String(T['sem-armadura'] || '').replace(/[^\d,]/g, '').replace(',', '.')) || 0;
    if (car.includes('Mobilidade')) d += 1.5;
    if (arm && +arm.forca && V.for < +arm.forca) { d -= 3; r.avisos.push(arm.nome + ' pede Força ' + arm.forca + ': você anda 3 m a menos.'); }
    if (V.for < 4) d -= 3;
    if (passou > 0) { d -= passou < 4 ? 3 : 6; r.avisos.push('Carga acima do limite: você anda ' + (passou < 4 ? '3' : '6') + ' m a menos.'); }
    r.desl = numero(Math.max(0, d + (x.desl || 0))) + ' m';
    const nado = p?.desl.match(/e ([\d,]+) metros de (natação|escalada)/);
    r.desl2 = nado ? (nado[2] === 'natação' ? 'nada ' : 'escala ') + nado[1] + ' m' : traco('Asas') ? 'voa' : '';

    /* ataques */
    r.ataques = [];
    const melhorDe = l => l.reduce((a, b) => M[b] > M[a] ? b : a);
    const estN = n >= (ESTILO_NIVEL[h.classe] || 99) ? h.estilo : '';
    const monge = h.classe === 'monge' && !arm && !h.escudo, dm = T['artes-marciais'];
    const lados = s => { const m = String(s).match(/(\d+)d(\d+)/); return m ? m[1] * m[2] : 0; };
    const soma = (dd, b) => dd + (b ? (b < 0 ? ' − ' + -b : ' + ' + b) : '');
    const golpe = (nome, dd, tipo, ats, o = {}) => {
      if (S.corpo && !o.dist) ats = [...ats, S.corpo];
      if (S.arma && !o.nat) ats = [...ats, S.arma];
      const a = melhorDe(ats);
      let at = M[a] + (o.dom === false ? 0 : pb) + (x.ataque || 0), b = M[a];
      if (harm && h.foco && !o.dist && !o.nat) b += foco;
      if (o.dist && estN === 'Arqueria') at += 2;
      if (estN === 'Duelo' && !o.dist && !o.nat && !o.duas) b += 2;
      if (o.fixo) b = 0;
      r.ataques.push({ nome, atr: a, ataque: at, dano: soma(dd, b) + (o.vers ? ' (' + soma(o.vers, b) + ' com duas mãos)' : ''), tipo, prop: o.prop || '', q: o.q, dom: o.dom !== false });
    };
    for (const a of h.armas) {
      const w = armas[a.nome];
      if (!w) { if (a.nome) golpe(a.nome, a.dano || '1d4', a.tipo || '', [a.atr || 'for'], { prop: a.prop }); continue; }
      const [, dd, vers, tipo] = w.dano.match(/^(\S+)(?: \((\S+)\))? ?(.*)$/);
      const mun = /Munição/.test(w.prop), leve = /Acuidade/.test(w.prop);
      const demonge = monge && !/Pesada|Duas Mãos/.test(w.prop) && (!w.marcial || w.nome === 'Espada curta');
      const ats = demonge || leve ? ['for', 'des'] : mun ? ['des'] : ['for'];
      let dado1 = dd; if (demonge && lados(dm) > lados(dd)) dado1 = dm;
      const prop = w.prop === 'Nenhuma' ? '' : w.prop;
      golpe(a.apelido || w.nome, dado1, tipo, ats, { dist: mun, prop, q: a.q, dom: a.dom || dominaArma(h, w), duas: /Duas Mãos/.test(w.prop), vers: vers && !h.escudo && dado1 === dd ? vers : '', fixo: w.nome === 'Rede' || w.nome === 'Zarabatana' });
    }
    const nat = NATURAL[h.povo];
    if (monge) golpe('Golpe desarmado', nat && lados(nat[1]) > lados(dm) ? nat[1] : dm, nat ? 'Concussão ou ' + nat[2] : 'Concussão', ['for', 'des'], { nat: 1, prop: 'Também como Ação Bônus' });
    else if (nat) golpe(nat[0], nat[1], nat[2], nat[3], { nat: 1, prop: 'Desarmado' });
    else if (estN === 'Ataque Desarmado') golpe('Soco', '1d6', 'Concussão', ['for'], { nat: 1, vers: h.escudo ? '' : '1d8' });
    else r.ataques.push({ nome: 'Desarmado', atr: 'for', ataque: M.for + pb, dano: String(Math.max(0, 1 + M.for)), tipo: 'Concussão', prop: '', dom: true });

    r.magia = magiaDe(h, V, pb);
    r.poderes = habilidades(h);
    r.usos = usos(h, r, T);
    /* reservas que se anotam com número */
    r.reservas = [];
    const poe = (nome, q, volta) => { if (q > 0) r.reservas.push({ nome, q, volta }); };
    if (r.magia) poe('PM', r.magia.pm, 'descanso longo');
    if (h.classe === 'monge') poe('Ki', parseInt(T.ki) || 0, 'descanso curto');
    if (h.classe === 'feiticeiro' && n >= 2) poe('Feitiçaria', n, 'descanso longo');
    if (h.classe === 'avatar' && n >= 2) poe('Adaptação', n, 'descanso curto');
    if (h.classe === 'paladino') poe('Cura pelas Mãos', 5 * n, 'descanso longo');
    if (h.classe === 'andarilho-do-vazio' && r.sub) {
      const a = V[r.sub.ancora];
      r.vazio = { seguro: Math.max(1, n >> 1) + Math.max(0, mod(a)), critico: a, dano: T.instabilidade, cd: 8 + pb + mod(a) };
    }
    /* fraquezas: vale a pior de cada atributo e as de cima */
    r.fraquezas = C.fraquezas.filter(f => V[f.atr] < f.menor);
    r.ouroMax = 35;
    /* a coluna do antecedente mistura ferramenta e idioma */
    const fa = r.ante?.fer || '', eFer = /^(Ferramentas|Kit|Instrumento)/.test(fa);
    r.usa = c ? { armaduras: [c.armaduras.toLowerCase(), S.media && 'médias', S.pesada && 'pesadas', S.escudo && 'escudos'].filter(Boolean).join(', '),
      armas: [c.armas.toLowerCase(), S.marcial && 'marciais', ...(S.armas || []).map(x => x.toLowerCase())].filter(Boolean).join(', ') } : null;
    r.idiomas = [h.idiomas || (p ? p.idi : 'Comum'), eFer ? '' : fa.toLowerCase().startsWith('idioma') ? 'mais um à sua escolha' : fa].filter(Boolean).join(', ');
    r.ferramentas = [eFer ? fa : '', c?.ferramentas, h.ferramentas || POVO_FER[h.povo]].filter(Boolean).join('; ');
    conferir(h, r);
    return r;
  }

  /* bolinhas de uso: só o que tem um número certo */
  function usos(h, r, T) {
    const n = h.nivel, u = [], i = x => parseInt(x) || 0;
    const p = (nome, q, volta) => { if (q > 0 && q <= 12) u.push({ nome, q, volta }); };
    switch (h.classe) {
      case 'guerreiro': p('Retomar o Fôlego', 1, 'descanso curto'); if (n >= 2) p('Surto de Ação', n >= 21 ? 3 : n >= 17 ? 2 : 1, 'descanso curto'); if (n >= 9) p('Indomável', n >= 23 ? 4 : n >= 17 ? 3 : n >= 13 ? 2 : 1, 'descanso longo'); break;
      case 'barbaro': p('Fúria', i(T.furias), 'descanso longo'); break;
      case 'bardo': p('Inspiração (' + T.inspiracao + ')', Math.max(1, r.M.car), n >= 5 ? 'descanso curto' : 'descanso longo'); break;
      case 'mago': p('Recuperação Arcana', 1, 'uma vez por dia'); break;
      case 'clerigo': if (n >= 2) p('Canalizar Divindade', n >= 23 ? 4 : n >= 18 ? 3 : n >= 6 ? 2 : 1, 'descanso curto'); break;
      case 'druida': if (n >= 2) p('Forma Selvagem', 2, 'descanso curto'); break;
    }
    if (r.magia?.espacos) p('Espaços de Pacto (' + r.magia.circ + 'º círculo)', r.magia.espacos, 'descanso curto');
    return u;
  }

  function conferir(h, r) {
    const [lc, lp] = limites(h.nivel), pr = new Set([h.pred, h.nivel >= 10 ? h.pred2 : ''].filter(Boolean));
    r.limites = [lc, lp];
    r.saldo = ATR.reduce((s, a) => s + 9 - h.base[a], 0);
    for (const a of ATR) {
      const L = pr.has(a) ? lp : lc;
      if (r.V[a] > L) r.avisos.push(NOME[a] + ' passou do limite de ' + L + (pr.has(a) ? '.' : '. Só o Predileto vai até ' + lp + '.'));
    }
    if (r.saldo < 0) r.avisos.push('Você pôs ' + -r.saldo + (r.saldo < -1 ? ' pontos' : ' ponto') + ' a mais do que tirou.');
    if (r.saldo > 0) r.avisos.push(r.saldo > 1 ? 'Sobram ' + r.saldo + ' pontos de atributo.' : 'Sobra 1 ponto de atributo.');
    if (r.fraquezas.some(f => f.nome === 'Atrofia Severa') && (h.escudo || armaduras[h.armadura]?.cat === 'pesada')) r.avisos.push('Atrofia Severa: sem armadura pesada e sem escudo.');
  }

  return { C, cls, povos, antes, armas, armaduras, magias, carac, tudoCar, slotItem, sub, calc, evolucoes, predLista, limites, opcoesMagia, dominaArma, dominaArmadura,
    povoPer: h => POVO_PER[h.povo] || {}, povoFer: h => POVO_FER[h.povo] || '' };
}
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
raiz.LunRegras = { ATR, NOME, SIGLA, mod, sinal, pbDe, texto, slotsDe, numero, novo, criar, esc, semAcento, ESTILOS, ESTILO_NIVEL, OURO, CUSTO };
})(typeof window === 'undefined' ? globalThis : window);

/* Desenha a ficha de Lunária em folhas A4, com as mesmas peças da Oficina de fichas. */
(function (raiz) {
'use strict';
const { ATR, NOME, sinal, numero, esc, texto } = raiz.LunRegras;
/* cor e motivo da borda de cada classe, os mesmos do livro */
const CORES = { guerreiro: '#245a84', paladino: '#8a5a0c', barbaro: '#a8201a', ladino: '#2f6a30', patrulheiro: '#3f5a24', monge: '#a34a10',
  avatar: '#5b3f9a', mago: '#3450b8', feiticeiro: '#9a1f45', artifice: '#8a4218', bardo: '#1a6f6a', clerigo: '#80600f', druida: '#2f5a7a',
  bruxo: '#7a1f5a', 'andarilho-do-vazio': '#343463' };
const MOTIVO = { barbaro: 'chamas', monge: 'chamas', feiticeiro: 'chamas', ladino: 'tinta', 'andarilho-do-vazio': 'tinta', patrulheiro: 'raizes', druida: 'raizes', bruxo: 'raizes', mago: 'estrelas', bardo: 'ondas' };
/* artes.json: chave -> [arquivo ou data:, foco x, foco y]. Devolve endereços prontos para usar. */
const artes = (lista, base = '') => Object.fromEntries(Object.entries(lista).map(([k, [u, x, y]]) => [k, { u: u.startsWith('data:') ? u : new URL(base + u, document.baseURI).href, p: x + '% ' + y + '%' }]));
const ticks = q => '<span class="tracks">' + '<input type="checkbox" class="tick">'.repeat(q) + '</span>';
const P = '　';
const mk = t => '<svg class="lunMk" viewBox="0 0 10 10" aria-hidden="true">' + { b: '<circle cx="5" cy="5" r="3.200"/>', l: '<path d="M5 .600 9.400 5 5 9.400 .600 5Z"/>', e: '<path d="M5 0 6.300 3.700 10 5 6.300 6.300 5 10 3.700 6.300 0 5 3.700 3.700Z"/>' }[t] + '</svg>';

const LUA = '<svg class="lunLua" viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="M54 10.090 L46 25.500 L56 37.500 L42 52.500 L53 64.500 L41 93.070 A42 42 0 0 1 54 10.090Z"/><path fill="currentColor" d="M47.500 90.070 L59.500 61.500 L48.500 49.500 L62.500 34.500 L52.500 22.500 L60.500 7.090 A42 42 0 0 1 47.500 90.070Z"/></svg>';
const FIO = '<svg class="lunFio" viewBox="0 0 310 10" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0 3.800H92V6.200H0Z M100 0.500 L104.500 5 L100 9.500 L95.500 5Z M108 4.700H310V5.300H108Z"/></svg>';

function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

/* op: { artes, oficina, textos: 'completo'|'nomes' } ; destino: elemento onde as folhas entram (precisa estar visível para medir) */
function desenhar(R, h, destino, op = {}) {
  const r = R.calc(h), c = r.classe, A = op.artes || {};
  const cor = h.cor || CORES[h.classe] || '#7a4a2a';
  const nome = h.nome || 'Sem nome', folhas = [];
  const foto = h.foto === 'nenhuma' ? null : h.foto?.startsWith?.('data:') ? { u: h.foto, p: '50% 25%' } : A[h.foto] || A[h.classe + '/' + h.sub] || A[h.classe] || A['povo/' + h.povo];
  const fotoClasse = foto && (A[h.classe] || foto);
  const url = k => A[k] ? 'url(' + A[k].u + ')' : 'none';
  const mascaras = '--m-borda:' + url('_borda') + ';--m-desfaz:' + url('_desfaz') + ';--m-moldura:' + url('_moldura-' + (MOTIVO[h.classe] || 'geometria'));
  /* na oficina as máscaras ficam num estilo só, para a ficha salva não repetir em cada folha */
  const pecas = '--lun:' + cor + ';--wine:' + cor + (op.oficina ? '' : ';' + mascaras);
  const faixa = f => '<div class="lunMoldura" aria-hidden="true"></div><div class="lunFaixa' + (f && !op.oficina ? ' artwork' : '') + '">' + (f ? '<img class="lunArte" alt="" src="' + f.u + '" style="object-position:' + f.p + '">' : '') + '</div>';
  const subNome = r.sub?.nome || '';

  const pagina = (tipo, rotulo, cab) => {
    const a = el('<article class="lun ' + tipo + (op.papel === 'economico' ? ' lunSeca' : '') + '" data-nome="' + esc(rotulo) + '" style="' + pecas + '">' + cab + '<footer><span>' + LUA + 'Lunária' + P + esc(nome) + '</span><b>' + esc(rotulo) + '</b></footer></article>');
    destino.append(a); folhas.push(a); return a;
  };
  const limite = a => a.querySelector('footer').offsetTop - 8;

  /* ---------- folha 1: mesa ---------- */
  const quem = [r.povo?.nome.replace('Animal Amaldiçoado: ', 'Animal, '), r.ante?.nome].filter(Boolean).map(esc).join(P + '/' + P);
  const cab1 = faixa(foto) + '<header><div><div class="tag">' + [c?.nome, subNome, 'Nível ' + h.nivel].filter(Boolean).map(esc).join(P + '·' + P) + '</div><h1>' + esc(nome) + '</h1>' + FIO + '<p>' + (quem || '&nbsp;') + '</p>' + (h.frase ? '<p class="lunFrase">' + esc(h.frase) + '</p>' : '') + '</div></header>';
  const p1 = pagina('ranger lunMesa', 'Mesa', cab1);
  p1.style.setProperty('--notes-top', '250mm');
  /* nome comprido: a letra diminui até caber na faixa */
  const h1 = p1.querySelector('h1'), topo = p1.querySelector('header');
  for (let t = 34; t > 16 && topo.offsetHeight > Math.ceil(parseFloat(getComputedStyle(topo).minHeight)); t -= 1.5) h1.style.fontSize = t + 'pt';
  const pe = p1.querySelector('footer');
  const por = (html) => { const x = el(html); pe.before(x); return x; };
  por('<div class="stats"><div><small>Defesa · CA</small><strong>' + r.ca + '</strong></div><div><small>Iniciativa</small><strong>' + sinal(r.ini) + '</strong></div><div><small>Deslocamento</small><strong>' + r.desl + '</strong></div><div><small>Percepção passiva</small><strong>' + r.passiva + '</strong></div><div><small>Proficiência</small><strong>+' + r.pb + '</strong></div></div>');
  const cols = por('<div class="columns"><section><h2>Atributos e perícias</h2></section><section></section></div>');
  const [esq, dir] = cols.children;
  for (const a of ATR) {
    const pred = a === h.pred || h.nivel >= 10 && a === h.pred2;
    esq.append(el('<div class="ability"><div class="score"><b>' + sinal(r.M[a]) + '</b><span>' + r.V[a] + '</span></div><div><div class="attr"><b>' + NOME[a] + (pred ? mk('e') : '') + '</b><small' + (r.res[a].tem ? ' class="lunTem"' : '') + '>' + (r.res[a].tem ? mk('b') : '') + 'Resist. ' + sinal(r.res[a].b) + '</small></div>' +
      r.per.linhas.filter(p => p.atr === a).map(p => '<div class="skill ' + ['', 'prof', 'expert'][p.grau] + '"><span>' + p.nome + '</span><b>' + sinal(p.b) + '</b></div>').join('') + '</div></div>'));
  }
  const est = r.per.est;
  esq.append(el('<p class="hint">' + mk('b') + 'Domina' + P + mk('l') + 'Bônus dobrado' + P + mk('e') + 'Predileto' + (est ? '<br>Com a armadura: −' + est + ' em Acrobacia, Atletismo, Furtividade e Prestidigitação.' : '') + '</p>'));

  /* blocos da coluna direita, em ordem de importância */
  dir.append(el('<h2>Vitalidade</h2>'));
  const vida = el('<div class="lunCaixa"></div>'); dir.append(vida);
  vida.append(el('<div class="hp"><div><small>PV atuais</small><strong data-campo="pv">' + (op.oficina ? r.pv || '' : '') + '&nbsp;</strong></div><div><small>Máximo</small><strong>' + (r.pv || '') + '</strong></div><div><small>Temporários</small><strong data-campo="temporarios">&nbsp;</strong></div></div>'));
  if (r.dado) vida.append(el(h.nivel <= 10
    ? '<div class="flex"><span>Dados de Vida · d' + r.dado + '</span>' + ticks(h.nivel) + '</div>'
    : '<div class="flex"><span>Dados de Vida · d' + r.dado + '</span><span class="lunConta"><b data-campo="dados">&nbsp;</b> de ' + h.nivel + '</span></div>'));
  vida.append(el('<div class="flex"><span>Contra a Morte</span><span>Sucessos ' + ticks(3) + '</span><span>Falhas ' + ticks(3) + '</span></div>'));
  for (const u of r.usos) vida.append(el('<div class="flex"><span>' + esc(u.nome) + (u.volta ? ' <i>· ' + u.volta + '</i>' : '') + '</span>' + ticks(u.q) + '</div>'));
  for (const u of r.reservas) vida.append(el('<div class="flex"><span>' + esc(u.nome) + ' <i>· ' + u.volta + '</i></span><span class="lunConta"><b data-campo="' + esc(u.nome) + '">&nbsp;</b> de ' + u.q + '</span></div>'));
  if (r.vazio) vida.append(el('<div class="flex"><span>Saturação <i>· seguro até ' + r.vazio.seguro + ', colapso em ' + r.vazio.critico + '</i></span><span class="lunConta"><b data-campo="Saturação">&nbsp;</b></span></div>'));

  const sobra = [];
  const notas = por('<div class="deskNotes piece" data-label="Anotações da sessão"><h2>Anotações da sessão</h2><div class="ruled" contenteditable="plaintext-only" data-campo="sessao">' + '</div></div>');
  const cabe = () => notas.offsetTop + notas.offsetHeight <= limite(p1);
  const tenta = (html, alternativa) => {
    const x = el(html); dir.append(x);
    if (cabe()) return x;
    x.remove();
    if (alternativa) return tenta(alternativa);
    return null;
  };
  const linhaAt = a => '<tr><td>' + esc(a.nome) + (a.q > 1 ? ' ×' + a.q : '') + '</td><td><b>' + sinal(a.ataque) + '</b></td><td>' + esc(a.dano) + ' ' + esc(a.tipo) + (a.prop ? '<br><small class="lunProp">' + esc(a.prop) + '</small>' : '') + '</td></tr>';
  const atq = l => '<div class="block"><h2>Ataques</h2><table class="lunAtaques"><tr><th>Arma</th><th>Acerto</th><th>Dano</th></tr>' + l.map(linhaAt).join('') + '</table></div>';
  /* a mochila é obrigatória: guarda o lugar dela antes de pôr os ataques */
  const itens = [];
  if (h.armadura) itens.push({ name: h.armadura, quantity: 1, pocket: 0 });
  if (h.escudo) itens.push({ name: 'Escudo', quantity: 1, pocket: 0 });
  for (const a of h.armas) itens.push({ name: a.apelido || a.nome, quantity: a.q || 1, pocket: 0 });
  for (const i of h.itens) itens.push({ name: i.nome + (i.tem ? ' (' + i.tem.toLowerCase() + ')' : ''), quantity: i.q || 1, pocket: 1 });
  const ouro = h.ouro ?? (r.ante?.po || 0) + (h.ouroDado || 0);
  const junta = q => itens.filter(i => i.pocket === q).map(i => i.quantity > 1 ? i.quantity + ' × ' + i.name : i.name).join(', ');
  const carga = 'Carga ' + numero(r.carga) + ' de ' + r.cargaMax;
  const bolso = (n, t) => t ? '<p class="pocket"><b>' + n + '</b> ' + esc(t) + '</p>' : '';
  const mochilaHtml = op.oficina
    ? "<div class=\"block pack piece\" data-label=\"Mochila\" data-initial='" + esc(JSON.stringify({ cash: ouro + ' po · ' + carga, items: itens })) + "'></div>"
    : '<div class="block lunMochila"><div class="packTitle"><h2>Mochila</h2><span class="money">' + ouro + ' po</span></div>' + bolso('À mão', junta(0)) + bolso('Guardado', junta(1)) + '<p class="hint">' + carga + ' slots</p></div>';
  const moch = el(mochilaHtml);
  if (op.oficina) moch.style.minHeight = '26mm';
  dir.append(moch);
  const at = r.ataques;
  let k = at.length, bl;
  for (; k > 0; k--) { bl = el(atq(at.slice(0, k))); moch.before(bl); if (cabe()) break; bl.remove(); }
  if (k < at.length) sobra.push(['Ataques', atq(at.slice(k)).replace('class="block"', 'class="lunBloco"')]);
  const mais = [];
  const fer = r.ferramentas;
  mais.push('<div class="block lunSabe"><h2>O que sabe</h2><p><b>Idiomas</b> · ' + esc(r.idiomas || 'Comum') + '.</p>' + (c ? '<p><b>Usa</b> · Armaduras: ' + esc(r.usa.armaduras) + '. Armas: ' + esc(r.usa.armas) + '.</p>' : '') + (fer ? '<p><b>Ferramentas</b> · ' + esc(fer) + '.</p>' : '') + '</div>');
  if (r.fraquezas.length) mais.unshift('<div class="block"><h2>Fraquezas</h2>' + r.fraquezas.map(f => '<p><b>' + f.nome + '</b> · ' + esc(f.t) + '</p>').join('') + '</div>');
  for (const b of mais) { const x = el(b); moch.before(x); if (!cabe()) { x.remove(); sobra.push(['', b.replace('class="block', 'class="lunBloco')]); } }
  /* o que sobra de altura vira linha de anotação */
  const ruled = notas.querySelector('.ruled'), mm = p1.offsetWidth / 210;
  const linhas = Math.max(3, Math.min(9, Math.floor((limite(p1) - ruled.offsetTop - notas.offsetTop * (ruled.offsetParent === notas ? 1 : 0)) / (7 * mm))));
  pautar(ruled, linhas);

  /* ---------- folhas corridas em duas colunas ---------- */
  function fluxo(tipo, rotulo, cabeca, blocos) {
    let a, col, qual, novaCol = true;
    const nova = () => {
      a = pagina(tipo + (a ? '' : ' lunAbre'), rotulo, cabeca(!a));
      const t = el('<div class="two lunFluxo"><section></section><section></section></div>');
      a.querySelector('footer').before(t); qual = 0; col = t.children[0]; novaCol = true;
    };
    const prox = () => { if (qual === 0) { qual = 1; col = col.nextElementSibling; novaCol = true; } else nova(); };
    const passa = () => col.offsetTop + alturaDe(col) > limite(a);
    const alturaDe = s => { const u = s.lastElementChild; return u ? u.offsetTop + u.offsetHeight - s.offsetTop + (u.offsetParent === s ? s.offsetTop : 0) : 0; };
    nova();
    let titulo = null;
    for (const b of blocos) {
      if (b.titulo) { titulo = b.titulo; continue; }
      const x = b.no; let tit = null;
      const poe = () => { if (titulo) { tit = el('<h2 class="lunTit">' + esc(titulo) + '</h2>'); col.append(tit); } col.append(x); };
      poe();
      if (passa()) {
        const resto = partir(x, passa);
        if (resto) { titulo = null; prox(); col.append(resto); let g = 0; let y = resto; while (passa() && g++ < 40) { const z = partir(y, passa); if (!z) break; prox(); col.append(z); y = z; } }
        else if (!novaCol || tit && col.children.length > 2 || col.children.length > (tit ? 2 : 1)) { x.remove(); tit?.remove(); prox(); poe(); let g = 0, y = x; while (passa() && g++ < 40) { const z = partir(y, passa); if (!z) break; prox(); col.append(z); y = z; } }
      }
      titulo = null; novaCol = false;
    }
    equilibrar(a);
    return a;
  }
  /* Deixa as duas colunas da última folha com altura parecida. */
  function equilibrar(a) {
    const [s1, s2] = a.querySelector('.lunFluxo').children, nos = [...s1.children, ...s2.children];
    if (nos.length < 2) return;
    s1.append(...nos);
    const topo = s1.offsetTop, y = nos.map(n => n.offsetTop + n.offsetHeight - topo), tot = y[y.length - 1];
    let melhor = nos.length, alt = Infinity;
    for (let i = 1; i < nos.length; i++) {
      if (nos[i - 1].classList.contains('lunTit') || nos[i].classList.contains('lunSegue')) continue;
      const m = Math.max(y[i - 1], tot - y[i - 1]);
      if (m < alt) { alt = m; melhor = i; }
    }
    s2.append(...nos.slice(melhor));
  }
  /* Divide um bloco entre parágrafos, itens ou linhas. Devolve a parte que não coube, ou null. */
  function partir(x, passa) {
    const resto = x.cloneNode(false); resto.classList.add('lunSegue');
    const fila = []; let u;
    while (passa() && (u = [...x.children].filter(q => !/^H[1-6]$/.test(q.tagName) && !q.classList.contains('lunCab')).pop())) {
      if (/^(UL|OL|TABLE)$/.test(u.tagName)) {
        const corpo = u.tagName === 'TABLE' ? u.tBodies[0] || u : u, copia = u.cloneNode(false), ls = [];
        while (passa() && corpo.children.length > 1) { ls.unshift(corpo.lastElementChild); corpo.lastElementChild.remove(); }
        if (!passa() && ls.length) { copia.append(...ls); fila.unshift(copia); break; }
        corpo.append(...ls);
      }
      u.remove(); fila.unshift(u);
    }
    const tem = [...x.children].some(q => !/^H[1-6]$/.test(q.tagName) && !q.classList.contains('lunCab'));
    if (!fila.length) return null;
    if (!tem) { x.append(...fila); return null; }
    resto.append(...fila);
    return resto;
  }

  const GRUPO = { classe: c?.nome || 'Classe', sub: subNome || 'Subclasse', povo: r.povo?.nome || 'Povo', car: 'Características', meu: 'Outros' };
  const nomes = op.textos === 'nomes';
  const blocos = [];
  for (const [, html] of sobra) blocos.push({ no: el(html) });
  for (const g of ['classe', 'sub', 'povo', 'car', 'meu']) {
    const l = r.poderes.filter(p => p.grupo === g); if (!l.length) continue;
    blocos.push({ titulo: GRUPO[g] });
    for (const p of l) blocos.push({ no: el('<div class="lunPoder"><h3>' + esc(p.nome) + (p.n && g !== 'povo' ? '<small>Nível ' + p.n + '</small>' : '') + '</h3>' + (nomes ? '' : p.h) + '</div>') });
  }
  const cabFluxo = (t, extra) => prim => faixa(prim ? fotoClasse : null) + '<header class="' + (prim ? '' : 'lunCont') + '"><div><div class="tag">' + [nome, c?.nome].filter(Boolean).map(esc).join(P + '·' + P) + '</div><h1>' + t + '</h1>' + (prim ? FIO : '') + '</div></header>' + (prim ? extra || '' : '');
  const fimPoderes = blocos.length ? fluxo('lunPoderes', 'Poderes', cabFluxo('Poderes'), blocos) : null;

  /* ---------- magias ---------- */
  const m = r.magia;
  if (m && (m.pm || m.espacos || h.truques.length || h.magias.length)) {
    const st = '<div class="stats"><div><small>' + NOME[m.atr] + '</small><strong>' + sinal(m.mod) + '</strong></div><div><small>CD de magia</small><strong>' + m.cd + '</strong></div><div><small>Ataque mágico</small><strong>' + sinal(m.ataque) + '</strong></div>' +
      (m.espacos && !m.pm ? '<div><small>Espaços · ' + m.circ + 'º círculo</small><strong>' + ticks(m.espacos) + '</strong></div>' : '<div><small>PM</small><strong>' + m.pm + '</strong></div>') + '</div>' +
      (m.pm ? '<p class="hint lunCusto">Custo em PM' + P + Array.from({ length: m.circ }, (_, i) => (i + 1) + 'º círculo: <b>' + m.custo[i + 1] + '</b>').join(P + '·' + P) + P + '·' + P + 'Truques: <b>0</b></p>' : '');
    const todas = new Map();
    h.truques.forEach(x => todas.set(x, '')); m.sempre.forEach(x => todas.set(x, 'Sempre preparada'));
    h.magias.forEach(x => { if (!todas.has(x)) todas.set(x, ''); });
    h.grimorio.forEach(x => { if (!todas.has(x)) todas.set(x, 'Só no grimório'); });
    const b2 = [];
    for (let k = 0; k <= 10; k++) {
      const l = [...todas].filter(([x]) => R.magias[x]?.c === k).sort((a, b) => a[0].localeCompare(b[0], 'pt')); if (!l.length) continue;
      b2.push({ titulo: k ? k + 'º círculo' : 'Truques' });
      for (const [x, marca] of l) {
        const M = R.magias[x], [, , ...resto] = M.cab.split(' · ');
        b2.push({ no: el('<div class="lunPoder"><h3>' + esc(x) + (marca ? '<small>' + marca + '</small>' : '') + '</h3><p class="lunCab">' + esc(resto.join(' · ') || M.cab) + '</p>' + (nomes ? '' : M.h) + '</div>') });
      }
    }
    if (!b2.length) b2.push({ no: el('<div class="lunPoder"><p>Nenhuma magia escolhida ainda.</p></div>') });
    fluxo('lunMagias', 'Magias', cabFluxo('Magias', st), b2);
  }

  /* ---------- história ---------- */
  const d = h.divida, linha = '<div class="ruled" data-linhas="2" contenteditable="plaintext-only"></div>';
  const resp = (t, v) => '<p><b>' + esc(t) + '</b></p>' + (v ? '<p class="lunResp">' + esc(v).replace(/\n/g, '<br>') + '</p>' : linha);
  let ph, pf;
  const bota = html => { const x = el(html); pf.before(x); return x; };
  const alturaEm = (x, a) => { let y = 0, q = x; while (q && q !== a) { y += q.offsetTop; q = q.offsetParent; } return y; };
  const historia = () => [
    bota('<div class="two lunQuem"><section><h2>A dívida</h2>' + resp('Devo a', d.quem) + resp('O que quita', d.quita) + resp('Se eu nunca pagar', d.nunca) + '</section><section><h2>Quem é</h2>' +
      (c?.pergunta ? resp(c.pergunta, h.resposta) : '') + resp('Aparência', h.aparencia || '') + '</section></div>'),
    bota('<div class="block lunNotas"><h2>Notas da campanha</h2>' + (h.notas ? '<p class="lunResp">' + esc(h.notas).replace(/\n/g, '<br>') + '</p>' : '') + '<div class="ruled" contenteditable="plaintext-only" data-campo="campanha"></div></div>')];
  const fechar = (l, minimo) => {
    ph.querySelectorAll('[data-linhas]').forEach(x => pautar(x, 2));
    const rn = l[1].querySelector('.ruled'), q = Math.floor((limite(ph) - alturaEm(rn, ph)) / (7 * mm));
    if (q >= 2) pautar(rn, q); else if (!minimo) rn.remove();
    return q;
  };
  /* sobrou lugar embaixo dos poderes? a história mora ali e a ficha fica com uma folha a menos */
  let junto = false;
  if (fimPoderes) {
    ph = fimPoderes; pf = ph.querySelector('footer');
    const l = historia(); l[0].classList.add('lunJunto');
    junto = fechar(l, true) >= 4;
    if (!junto) l.forEach(x => x.remove());
  }
  if (!junto) {
    ph = pagina('lunHist lunAbre', 'História', faixa(fotoClasse) + '<header><div><div class="tag">' + esc(nome) + P + '·' + P + 'Todo mundo deve a alguém</div><h1>História</h1>' + FIO + '</div></header>');
    pf = ph.querySelector('footer');
    if (h.frase) bota('<p class="quote">“' + esc(h.frase.replace(/^[“"]|[”"]$/g, '')) + '”</p>');
    fechar(historia());
  } else {
    fimPoderes.dataset.nome = 'Poderes e história';
  }

  folhas.forEach((f, i) => { f.querySelector('footer b').textContent = f.dataset.nome + P + String(i + 1).padStart(2, '0'); });
  return { mascaras, r, folhas };
}
function pautar(x, n) {
  x.style.setProperty('--pautas', Array.from({ length: n - 1 }, (_, i) => '0 ' + 7 * (i + 1) + 'mm #b8b2a8').join(',') || 'none');
  x.style.minHeight = 7 * n + 'mm'; x.dataset.pautas = n;
}
/* Junta faixa ou moldura numa tela só, no tamanho de impressão. O PDF e a impressora usam essa imagem. */
const telas = new Map();
const abre = async u => { const i = new Image(); i.src = u; await i.decode(); return i; };
const nova = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rgb = s => { const m = s.match(/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)/); return m ? 'rgb(' + m.slice(1).map(v => Math.round(v * 255)) + ')' : s; };
async function pinta(el) {
  const cs = getComputedStyle(el), im = el.querySelector('.lunArte'), mold = el.matches('.lunMoldura'), lw = el.offsetWidth, lh = el.offsetHeight;
  const valor = v => cs.getPropertyValue(v).match(/url\(["']?(.*?)["']?\)/)?.[1];
  const fundo = rgb(cs.getPropertyValue(mold ? '--lun' : 'background-color')), corte = valor(mold ? '--m-moldura' : '--m-borda');
  const chave = [mold, fundo, lw, lh, im?.offsetHeight, im?.style.objectPosition, im?.src, corte].join('|');
  if (telas.has(chave)) return { chave, tela: telas.get(chave) };
  const w = mold ? 1100 : 1654, h = Math.round(w * lh / lw), e = w / lw, c = nova(w, h), g = c.getContext('2d');
  g.fillStyle = fundo; g.fillRect(0, 0, w, h);
  if (im) await im.decode().catch(() => {});
  if (im?.naturalWidth) {
    const iw = Math.round(im.offsetWidth * e), ih = Math.round(im.offsetHeight * e), a = nova(iw, ih), ga = a.getContext('2d');
    const z = Math.max(iw / im.naturalWidth, ih / im.naturalHeight), [px, py] = im.style.objectPosition.split(' ').map(v => parseFloat(v) / 100);
    ga.drawImage(im, (iw - im.naturalWidth * z) * px, (ih - im.naturalHeight * z) * py, im.naturalWidth * z, im.naturalHeight * z);
    const d = valor('--m-desfaz'); if (d) { ga.globalCompositeOperation = 'destination-in'; ga.drawImage(await abre(d), 0, 0, iw, ih); }
    g.drawImage(a, w - iw, 0);
  }
  const m = corte && await abre(corte), f = nova(w, h), gf = f.getContext('2d');
  if (m && mold) gf.drawImage(m, 0, 0, w, h);
  else { const b = m ? Math.round(10 / 210 * w) : 0; gf.fillRect(0, 0, w, h - b + 1); if (m) gf.drawImage(m, 0, h - b, w, b); }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(f, 0, 0);
  const o = nova(w, h), go = o.getContext('2d'); go.fillStyle = '#fff'; go.fillRect(0, 0, w, h); go.globalAlpha = mold ? .62 : 1; go.drawImage(c, 0, 0);
  if (telas.size > 24) telas.clear();
  telas.set(chave, o); return { chave, tela: o };
}
/* Deixa as folhas prontas para a impressora do navegador. */
async function prontas(folhas) {
  for (const el of [...folhas].flatMap(f => [...f.querySelectorAll('.lunFaixa,.lunMoldura')])) {
    if (!el.offsetWidth) continue;
    const { tela } = await pinta(el);
    let i = el.querySelector('.lunPronta');
    if (!i) { i = document.createElement('img'); i.className = 'lunPronta'; i.alt = ''; el.append(i); }
    i.src = tela.toDataURL('image/jpeg', .84); await i.decode().catch(() => {}); el.classList.add('lunTem');
  }
}

raiz.LunFolha = { pinta, prontas, desenhar, artes, CORES, LUA };
})(window);

/* Criador de ficha de Lunária: os oito passos do livro, com os números ao vivo. */
(function (raiz) {
'use strict';
const L = raiz.LunRegras, { ATR, NOME, sinal, esc, texto, semAcento, numero } = L;
const CHAVE = 'lunaria-fichas-v1';
const PASSOS = ['Classe', 'Povo', 'Antecedente', 'Atributos', 'Equipamento', 'Contas', 'Nome', 'Dívida', 'Ficha'];
const KIT = {
  guerreiro: { a: 'Cota de malha', e: 1, w: ['Espada longa'], p: 'Explorador' }, paladino: { a: 'Cota de malha', e: 1, w: ['Martelo de guerra'], p: 'Aventureiro' },
  barbaro: { w: ['Machado grande', ['Machadinha', 2], ['Azagaia', 4]], p: 'Explorador' },
  ladino: { a: 'Couro', w: ['Rapieira', 'Arco curto', ['Adaga', 2]], i: ['Flechas (20)', ['Ferramentas de ladrão', 1]], p: 'Explorador' },
  patrulheiro: { a: 'Couro', w: ['Arco curto', 'Espada curta', ['Adaga', 2]], i: ['Flechas (20)', ['Ferramentas de ladrão', 1]], p: 'Explorador' },
  monge: { w: ['Espada curta', ['Dardo', 10]], p: 'Explorador' }, avatar: { a: 'Brunea', e: 1, w: ['Espada longa'], p: 'Aventureiro' },
  mago: { w: ['Adaga'], i: ['Foco arcano', ['Grimório', 1]], p: 'Estudioso' }, feiticeiro: { w: ['Adaga'], i: ['Foco arcano'], p: 'Estudioso' },
  artifice: { w: ['Bordão'], i: ['Foco arcano'], p: 'Estudioso' }, bardo: { a: 'Couro', w: ['Rapieira', 'Adaga'], i: [['Instrumento musical', 1]], p: 'Artista' },
  clerigo: { a: 'Brunea', e: 1, w: ['Maça', 'Besta leve'], i: ['Virotes (20)', 'Símbolo sagrado'], p: 'Sacerdote' },
  druida: { a: 'Couro', e: 1, w: ['Cimitarra', 'Bordão'], i: [['Foco druídico', 1]], p: 'Sacerdote' },
  bruxo: { a: 'Couro', w: ['Besta leve', ['Adaga', 2]], i: ['Virotes (20)', 'Foco arcano'], p: 'Explorador' },
  'andarilho-do-vazio': { a: 'Couro batido', e: 1, w: ['Espada longa', 'Adaga'], p: 'Explorador' },
};
const DIZ = [['Classe.', 'Que tipo de herói você é.'], ['Povo.', 'De que gente você é.'], ['Antecedente.', 'O que você fazia antes.'], ['Atributos.', 'Onde você é bom e onde não é.'],
  ['Equipamento.', 'Armas, armadura, mochila e magias.'], ['Contas.', 'PV, CA e acertos, já feitos.'], ['Nome.', 'Quem você é em uma frase.'], ['Dívida.', 'Todo mundo deve a alguém.']];
const dado = n => 1 + Math.floor(Math.random() * n);
const copia = o => JSON.parse(JSON.stringify(o));
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function montar(alvo, op) {
  const { catalogo: C, artes } = op, R = L.criar(C), { CORES, LUA } = raiz.LunFolha;
  for (const k of ['borda', 'mancha', 'desfaz', 'chao']) alvo.style.setProperty('--m-' + k, 'url(' + artes['_' + k].u + ')');
  let loja = { atual: '', lista: [] }, passo = 0, h, r, folhas = null, buscaPovo = '', buscaMagia = '', aviso = '', apagar = false, abertos = new Set();
  try { const x = JSON.parse(localStorage.getItem(CHAVE)); if (x?.lista) loja = x; } catch {}
  const normal = x => { const n = L.novo(); return { ...n, ...x, base: { ...n.base, ...x.base }, divida: { ...n.divida, ...x.divida }, extra: { ...n.extra, ...x.extra } }; };
  h = loja.lista.find(x => x.id === loja.atual); h = h ? normal(h) : null;
  let relogio;
  const gravar = () => { if (!h) return; clearTimeout(relogio); relogio = setTimeout(() => {
    if (!h) return;
    const i = loja.lista.findIndex(x => x.id === h.id); if (i < 0) loja.lista.unshift(copia(h)); else loja.lista[i] = copia(h);
    loja.atual = h.id;
    try { localStorage.setItem(CHAVE, JSON.stringify(loja)); } catch { diz('O navegador não guardou a ficha. Salve o arquivo do herói para não perder.'); }
  }, 150); };
  const abrir = (x, p = 0) => { h = normal(x); h.id ||= id(); passo = p; folhas = null; gravar(); tela(); raiz.scrollTo?.(0, 0); };

  alvo.classList.add('lc');
  alvo.innerHTML = '<div class="lc-topo"><' + (op.site ? 'a href="' + op.site + '"' : 'div') + ' class="lc-marca">' + LUA + '<b>LUNÁRIA</b></' + (op.site ? 'a' : 'div') + '><span class="lc-onde">Criar ficha</span><div class="lc-herois"></div></div><div class="lc-passos" role="navigation" aria-label="Passos"></div><div class="lc-faixa"></div><p class="lc-diz" role="status" hidden></p><div class="lc-corpo"><section class="lc-passo" tabindex="-1"></section><div class="lc-resumo" role="complementary" aria-label="Resumo do herói"></div></div><div class="lc-pe"></div><input class="lc-arq" type="file" accept=".json,application/json" hidden><input class="lc-img" type="file" accept="image/*" hidden>';
  const $ = s => alvo.querySelector(s);
  const caixa = $('.lc-passo');
  let tDiz; const diz = t => { const d = $('.lc-diz'); d.textContent = t; d.hidden = !t; clearTimeout(tDiz); if (t) tDiz = setTimeout(() => { d.hidden = true; }, 6000); };

  /* ---------- pedaços de tela ---------- */
  const sel = (k, v, ops, vazio) => '<select data-k="' + k + '">' + (vazio != null ? '<option value="">' + vazio + '</option>' : '') + ops.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(a) + '"' + (String(a) === String(v ?? '') ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') + '</select>';
  const campo = (k, rot, v, dica = '', longo) => '<label class="lc-campo"><span>' + rot + '</span>' + (longo ? '<textarea data-t="' + k + '" rows="' + longo + '" placeholder="' + esc(dica) + '">' + esc(v) + '</textarea>' : '<input data-t="' + k + '" value="' + esc(v) + '" placeholder="' + esc(dica) + '">') + '</label>';
  const chip = (on, a, v, rot, off) => '<button type="button" class="lc-chip" aria-pressed="' + !!on + '" data-a="' + a + '" data-v="' + esc(v) + '"' + (off ? ' disabled' : '') + '>' + rot + '</button>';
  const cartao = (on, a, v, nome, sub, img, cor) => '<button type="button" class="lc-cartao' + (img !== undefined ? ' placa' : '') + (img ? ' tem' : '') + '" aria-pressed="' + !!on + '" data-a="' + a + '" data-v="' + esc(v) + '"' + (cor ? ' style="--cor:' + cor + '"' : '') + '>' + (img ? '<img loading="lazy" alt="" src="' + img.u + '" style="object-position:' + img.p + '">' : img === null ? LUA : '') + '<span><b>' + esc(nome) + '</b><small>' + esc(sub || '') + '</small></span></button>';
  const gaveta = (k, rot, corpo) => '<details class="lc-gaveta" data-d="' + esc(k) + '"' + (abertos.has(k) ? ' open' : '') + '><summary>' + rot + '</summary><div class="lc-texto">' + corpo + '</div></details>';
  const poderes = (k, l) => l.map(p => gaveta(k + p.nome + p.n, (p.n ? '<small>Nível ' + p.n + '</small> ' : '') + esc(p.nome), p.h)).join('');
  const conta = (n, m, rot) => '<span class="lc-conta' + (n === m ? ' ok' : n > m ? ' mais' : '') + '">' + n + ' de ' + m + ' ' + rot + '</span>';

  const TELAS = [
    /* 1 classe */
    () => {
      const c = r.classe;
      let s = '<h2>1. Classe</h2><p class="lc-dica">Que tipo de herói você é? Escolha a classe e depois a subclasse. Na dúvida, a da ★.</p>' +
        '<div class="lc-linha"><label class="lc-campo curto"><span>Nível</span>' + sel('nivel', h.nivel, Array.from({ length: 25 }, (_, i) => i + 1)) + '</label></div>' +
        '<div class="lc-grade placas">' + C.classes.map(x => cartao(x.id === h.classe, 'classe', x.id, x.nome, x.faz, artes[x.id] || null, CORES[x.id])).join('') + '</div>';
      if (c) {
        s += '<h3 data-alvo="sub">' + c.nome + ': escolha a subclasse</h3><div class="lc-grade placas menor">' + c.subs.map(x => cartao(x.id === h.sub, 'sub', x.id, x.nome + (semAcento(x.nome).endsWith(semAcento(c.estrela)) ? ' ★' : ''), x.frase, artes[c.id + '/' + x.id] || null)).join('') + '</div>';
        if (r.sub) s += '<h3>Poderes da subclasse</h3>' + poderes('s', r.sub.poderes);
        s += '<h3>Poderes da classe até o nível ' + h.nivel + '</h3>' + poderes('c', r.poderes.filter(p => p.grupo === 'classe'));
        s += '<p class="lc-dica">Dado de Vida ' + c.dado + '. Resistências: ' + esc(c.res) + '. Armaduras: ' + esc(c.armaduras.toLowerCase()) + '. Armas: ' + esc(c.armas.toLowerCase()) + '.</p>';
      }
      return s;
    },
    /* 2 povo */
    () => {
      const p = r.povo, q = semAcento(buscaPovo);
      let s = '<h2>2. Povo</h2><p class="lc-dica">De que gente você é? Na dúvida, Goblin ou Humano.</p><label class="lc-campo"><span>Procurar</span><input data-busca="povo" value="' + esc(buscaPovo) + '" placeholder="Nome do povo"></label><div class="lc-grade placas menor" data-lista="povo">' +
        C.povos.map(x => cartao(x.id === h.povo, 'povo', x.id, x.nome, maisDe(x), artes['povo/' + x.id] || null).replace('<button', '<button' + (q && !semAcento(x.nome).includes(q) ? ' hidden' : ''))).join('') + '</div>';
      if (p) {
        s += '<h3 data-alvo="povo">' + esc(p.nome) + '</h3>' + (p.cara ? '<p class="lc-dica">' + esc(p.cara) + '</p>' : '') + '<p>' + p.tam + '. Deslocamento ' + esc(p.desl) + '. Fala ' + esc(p.idi) + '.</p>';
        if (p.livre.length) s += '<div class="lc-linha">' + p.livre.map(n => '<label class="lc-campo curto"><span>+' + n + ' em</span>' + sel('mais.m' + n, h.mais['m' + n], ATR.filter(a => !p.mais[a] && !p.livre.some(o => o !== n && h.mais['m' + o] === a)).map(a => [a, NOME[a]]), 'Escolha') + '</label>').join('') + '</div>';
        const um = R.povoPer(h).um; if (um) s += '<label class="lc-campo curto"><span>Perícia do povo</span>' + sel('perPovo', h.perPovo, um, 'Escolha') + '</label>';
        if (p.id.startsWith('animal')) s += '<div class="lc-linha"><label class="lc-campo"><span>A Marca (d12)</span>' + sel('marca', h.marca, C.marca.map(m => [m[0], m[0] + '. ' + m[1].split('.')[0]]), 'Role ou escolha') + '</label><button type="button" class="lc-bt" data-a="dadoMarca">Rolar d12</button></div>';
        s += poderes('p', p.tracos);
        s += '<h3>Astral</h3><p class="lc-dica">Você nasceu na antiga Penasia e atravessou os séculos. Troca um traço do povo pelo da travessia.</p>' + chip(h.astral, 'astral', '', h.astral ? 'Sim, sou Astral' : 'Quero ser Astral');
        if (h.astral) s += '<div class="lc-linha"><label class="lc-campo"><span>Como atravessou</span>' + sel('astral.como', h.astral.como, C.astral.map(a => [a[0], a[0] + ': ' + a[2]]), 'Escolha') + '</label><label class="lc-campo"><span>Sai o traço</span>' + sel('astral.sai', h.astral.sai, p.tracos.map(t => t.nome), 'Escolha') + '</label></div>';
      }
      return s;
    },
    /* 3 antecedente e perícias */
    () => {
      const P = r.per;
      let s = '<h2>3. Antecedente</h2><p class="lc-dica">O que você fazia antes da aventura?</p><div class="lc-grade larga">' + C.antecedentes.map(a => cartao(a.id === h.ante, 'ante', a.id, a.nome, a.quem + ' ' + a.per.join(' e ') + '. ' + a.fer + '. ' + a.po + ' po.')).join('') + '</div>';
      if (r.classe) {
        const ch = h.per.filter(x => !P.fixas.has(x));
        s += '<h3>Perícias</h3>' + (P.fixas.size ? '<p>Você já domina: <b>' + [...P.fixas].map(([x, d]) => esc(x) + ' (' + d + ')').join(', ') + '</b>.</p>' : '') +
          '<p>Da classe ' + conta(ch.length, P.q, 'escolhidas') + '</p><div class="lc-chips">' + P.lista.map(x => chip(ch.includes(x), 'per', x, x, P.fixas.has(x) || h.perLivres.includes(x) || !ch.includes(x) && ch.length >= P.q)).join('') + '</div>';
        if (P.livres) s += '<p>À sua escolha' + (P.rep.length ? ' (' + esc([...new Set(P.rep)].join(', ')) + ' repetiu)' : '') + ' ' + conta(h.perLivres.length, P.livres, 'escolhidas') + '</p><div class="lc-chips">' + C.pericias.map(x => chip(h.perLivres.includes(x.nome), 'perLivres', x.nome, x.nome, P.fixas.has(x.nome) || ch.includes(x.nome) || !h.perLivres.includes(x.nome) && h.perLivres.length >= P.livres)).join('') + '</div>';
        if (P.esp) { const tem = P.linhas.filter(x => x.grau && !P.dobraFixa.includes(x.nome)).map(x => x.nome), n = h.esp.filter(x => tem.includes(x)).length;
          s += '<p>Bônus dobrado ' + conta(n, P.esp, 'escolhidas') + '</p><div class="lc-chips">' + tem.map(x => chip(h.esp.includes(x), 'esp', x, x, !h.esp.includes(x) && n >= P.esp)).join('') + '</div>'; }
      } else s += '<p class="lc-dica">Escolha a classe no passo 1 para ver as perícias dela.</p>';
      return s;
    },
    /* 4 atributos */
    () => {
      const [lc, lp] = r.limites, pl = R.predLista(h);
      let s = '<h2>4. Atributos</h2><p class="lc-dica">Todos começam em 9. Tire pontos de uns e ponha em outros. O povo soma depois. Cada um vai até ' + lc + ', e o Predileto até ' + lp + '.</p><div class="lc-linha">';
      if (pl.length) s += '<label class="lc-campo curto"><span>Predileto</span>' + sel('pred', h.pred, pl.map(a => [a, NOME[a]]), 'Escolha') + '</label>';
      if (h.nivel >= 10) s += '<label class="lc-campo curto"><span>2º Predileto</span>' + sel('pred2', h.pred2, (pl.length > 1 ? pl : ATR).filter(a => a !== h.pred).map(a => [a, NOME[a]]), 'Escolha') + '</label>';
      if (h.classe === 'avatar') s += '<label class="lc-campo curto"><span>Foco</span>' + sel('foco', h.foco, ['int', 'sab', 'car'].map(a => [a, NOME[a]]), 'Escolha') + '</label>';
      s += '<button type="button" class="lc-bt" data-a="sugerir">Sugerir para mim</button><button type="button" class="lc-bt" data-a="zerar">Voltar tudo para 9</button></div>' +
        '<p class="lc-saldo' + (r.saldo ? ' falta' : '') + '">' + (r.saldo > 0 ? 'Sobram ' + r.saldo + ' para pôr em outro atributo.' : r.saldo < 0 ? 'Faltam tirar ' + -r.saldo + ' de algum atributo.' : 'As trocas fecham.') + '</p><div class="lc-atrs">' +
        ATR.map(a => { const k = r.conta[a], L1 = a === h.pred || h.nivel >= 10 && a === h.pred2 ? lp : lc, f = C.fraquezas.filter(x => x.atr === a && r.V[a] < x.menor).map(x => x.nome);
          return '<div class="lc-atr' + (r.V[a] > L1 ? ' passou' : '') + '"><em>' + sinal(r.M[a]) + '</em><b>' + NOME[a] + (a === h.pred ? ' <i>Predileto</i>' : '') + '</b><button type="button" data-a="menos" data-v="' + a + '" aria-label="Tirar de ' + NOME[a] + '"' + (h.base[a] <= 3 ? ' disabled' : '') + '>−</button><strong>' + r.V[a] + '</strong><button type="button" data-a="mais" data-v="' + a + '" aria-label="Pôr em ' + NOME[a] + '"' + (r.V[a] >= L1 ? ' disabled' : '') + '>+</button><small>' + [h.base[a] + ' na troca', k.povo ? '+' + k.povo + ' do povo' : '', k.evo ? '+' + k.evo + ' de evolução' : ''].filter(Boolean).join(', ') + (f.length ? '<br><i>' + f.join(', ') + '</i>' : '') + '</small></div>'; }).join('') + '</div>';
      const falt = r.fraquezas.map(f => gaveta('f' + f.nome, esc(f.nome), '<p>' + esc(f.t) + '</p>')).join('');
      if (falt) s += '<h3>O peso da imperfeição</h3>' + falt;
      if (h.classe === 'avatar' || h.classe === 'andarilho-do-vazio' && h.sub === 'receptaculo') { const m = h.classe === 'avatar' ? 2 : 1, v = [].concat(h.resEsc || []); s += '<p>Resistências à sua escolha ' + conta(v.length, m, 'escolhidas') + '</p><div class="lc-chips">' + ATR.map(a => chip(v.includes(a), 'resEsc', a, NOME[a], m === 1 && a === 'con' || !v.includes(a) && v.length >= m)).join('') + '</div>'; }
      const ev = R.evolucoes(h);
      if (ev.length) {
        s += '<h3>Pontos de Evolução</h3><p class="lc-dica">A cada nível par, +1 em um atributo ou uma Característica.</p>' + ev.map(e => { const x = h.evol[e.id] || {};
          const at = '<optgroup label="Atributo">' + ATR.map(a => '<option value="atr:' + a + '"' + (x.t === 'atr' && x.v === a ? ' selected' : '') + '>+1 ' + NOME[a] + '</option>').join('') + '</optgroup>';
          const g = (rot, l) => '<optgroup label="' + rot + '">' + l.map(c => '<option value="car:' + esc(c.nome) + '"' + (x.t === 'car' && x.v === c.nome ? ' selected' : '') + '>' + esc(c.nome) + '</option>').join('') + '</optgroup>';
          const sem = r.povo ? semAcento(r.povo.nome.split(' ')[0]).slice(0, 5) : '~', dp = [...C.dosPovos, ...C.mutacoes].filter(c => semAcento(c.pre).includes(sem) || !c.pre);
          const c = x.t === 'car' && R.carac[x.v];
          return '<label class="lc-campo"><span>Nível ' + e.n + '</span><select data-ev="' + e.id + '"><option value="">Escolha</option>' + (e.tipo !== 'car' ? at : '') + (e.tipo !== 'atr' ? g('Características', C.caracteristicas) + (dp.length ? g('Do seu povo', dp) : '') : '') + '</select></label>' + (c ? gaveta('e' + e.id, 'Ler ' + esc(c.nome) + (c.pre && c.pre !== 'Nenhum.' ? '<small> Pede: ' + esc(c.pre) + '</small>' : ''), c.h) : ''); }).join('');
      }
      return s;
    },
    /* 5 equipamento e magias */
    () => {
      const c = r.classe;
      let s = '<h2>5. Equipamento</h2>' + (c ? '<p class="lc-dica">' + esc(c.equipamento) + '.</p><button type="button" class="lc-bt forte" data-a="kit">Pegar um kit pronto da classe</button>' : '<p class="lc-dica">Escolha a classe no passo 1.</p>');
      const nE = L.ESTILO_NIVEL[h.classe]; if (nE && h.nivel >= nE) s += '<label class="lc-campo"><span>Estilo de Luta</span>' + sel('estilo', h.estilo, L.ESTILOS, 'Escolha') + '</label>';
      s += '<h3>Armas</h3>' + h.armas.map((a, i) => { const w = R.armas[a.nome]; return '<div class="lc-item"><span><b>' + esc(a.nome) + '</b><small>' + (w ? esc(w.dano + (w.prop !== 'Nenhuma' ? ' · ' + w.prop : '')) + (R.dominaArma(h, w) || a.dom ? '' : ' · <button type="button" class="lc-link" data-a="domina" data-v="' + i + '">não domina. Domina por outro motivo?</button>') : '') + '</small></span>' + qtd('armas', i, a.q) + '</div>'; }).join('') +
        '<label class="lc-campo"><span>Pôr uma arma</span><select data-add="arma"><option value="">Escolha</option>' + ['Armas simples', 'Armas marciais'].map((g, m) => '<optgroup label="' + g + '">' + C.armas.filter(a => a.marcial === !!m).map(a => '<option value="' + esc(a.nome) + '">' + esc(a.nome + ' · ' + a.dano + ' · ' + a.preco) + '</option>').join('') + '</optgroup>').join('') + '</select></label>';
      s += '<h3>Armadura</h3><div class="lc-linha"><label class="lc-campo"><span>Vestida</span>' + sel('armadura', h.armadura, C.armaduras.filter(a => a.cat !== 'escudo').map(a => [a.nome, a.nome + ' · ' + { leve: 'leve', media: 'média', pesada: 'pesada' }[a.cat] + ' · base ' + a.base + ' · ' + a.preco]), 'Nenhuma') + '</label>' + chip(h.escudo, 'escudo', '', 'Escudo') + '</div>';
      s += '<h3>Mochila</h3><p class="lc-saldo' + (r.carga > r.cargaMax ? ' falta' : '') + '">Carga: ' + numero(r.carga) + ' de ' + r.cargaMax + ' slots</p>' + h.itens.map((x, i) => '<div class="lc-item"><span><b>' + esc(x.nome) + '</b><small>' + (x.tem ? esc(x.tem) + ' · ' : '') + numero(+x.s || 0) + ' slot</small></span>' + qtd('itens', i, x.q) + '</div>').join('') +
        '<label class="lc-campo"><span>Pôr na mochila</span><select data-add="item"><option value="">Escolha</option><optgroup label="Pacotes">' + C.pacotes.map(p => '<option value="p:' + esc(p.nome) + '">Pacote: ' + esc(p.nome + ' · ' + p.preco) + '</option>').join('') + '</optgroup><optgroup label="Ferramentas">' + C.ferramentas.map(p => '<option value="f:' + esc(p.nome) + '">' + esc(p.nome + ' · ' + p.preco) + '</option>').join('') + '</optgroup><optgroup label="Itens">' + C.itens.map(p => '<option value="i:' + esc(p.nome) + '">' + esc(p.nome + ' · ' + p.preco) + '</option>').join('') + '</optgroup></select></label>' +
        '<div class="lc-linha"><label class="lc-campo"><span>Outra coisa</span><input class="lc-outro" placeholder="Nome do item"></label><label class="lc-campo curto"><span>Slots</span><select class="lc-outroS"><option>0</option><option value="0.5">1/2</option><option selected>1</option><option>2</option><option>3</option></select></label><button type="button" class="lc-bt" data-a="outro">Pôr</button></div>';
      const ganz = h.sub === 'bruxa-da-ganancia', od = ganz ? '2d10' : L.OURO[h.classe] || '1d6', ouro = h.ouro ?? (r.ante?.po || 0) + (h.ouroDado || 0);
      s += '<h3>Ouro</h3><p class="lc-dica">' + (r.ante ? r.ante.po + ' po do antecedente' : 'O antecedente dá um pouco') + ', mais ' + od + ' da classe. No nível 1, até 35 po.</p><div class="lc-linha"><button type="button" class="lc-bt" data-a="ouro" data-v="' + od + '">Rolar ' + od + '</button><label class="lc-campo curto"><span>Ouro na bolsa</span><input type="number" min="0" data-n="ouro" value="' + ouro + '"></label></div>';
      if (r.magia) s += magias();
      return s;
    },
    /* 6 contas */
    () => {
      const b = (rot, v, de, k) => '<div class="lc-num"><span>' + rot + '<small>' + de + '</small></span><strong>' + v + '</strong>' + (k ? '<label>Ajuste<input type="number" data-n="extra.' + k + '" value="' + (h.extra[k] || 0) + '"></label>' : '') + '</div>';
      let s = '<h2>6. Contas</h2><p class="lc-dica">Já estão feitas. Use o ajuste só se um item mágico, um poder ou o Mestre mudar o número.</p><div class="lc-nums">' +
        b('PV', r.pv ?? '?', r.classe ? r.classe.dado + ' cheio' + (h.nivel > 1 ? ', depois ' + (r.dado / 2 + 1) + ' por nível' : '') + ', com Constituição ' + sinal(r.M.con) : 'escolha a classe', 'pv') +
        b('CA', r.ca, esc(r.caDe), 'ca') + b('Iniciativa', sinal(r.ini), 'Destreza ' + sinal(r.M.des), 'ini') + b('Deslocamento', r.desl, r.desl2 || 'do povo', 'desl') +
        b('Percepção passiva', r.passiva, '10 e o bônus de Percepção') + b('Bônus de Proficiência', '+' + r.pb, 'nível ' + h.nivel) +
        (r.magia ? b('CD de magia', r.magia.cd, '8, PB e ' + NOME[r.magia.atr], 'cd') + (r.magia.pm ? b('PM', r.magia.pm, 'pela tabela', 'pm') : '') : '') + b('Ataques', r.ataques.map(a => sinal(a.ataque))[0], esc(r.ataques[0]?.nome || ''), 'ataque') + '</div>';
      s += '<h3>Ataques</h3><table class="lc-tab"><tr><th>Arma</th><th>Acerto</th><th>Dano</th></tr>' + r.ataques.map(a => '<tr><td>' + esc(a.nome) + '</td><td>' + sinal(a.ataque) + '</td><td>' + esc(a.dano + ' ' + a.tipo) + '</td></tr>').join('') + '</table>';
      s += '<h3>Resistência extra</h3><p class="lc-dica">Ganhou proficiência em outra resistência, como na Característica Resiliente? Marque aqui.</p><div class="lc-chips">' + ATR.map(a => chip(h.resExtra.includes(a) || r.res[a].tem, 'resExtra', a, NOME[a] + ' ' + sinal(r.res[a].b), r.res[a].tem && !h.resExtra.includes(a))).join('') + '</div>';
      return s;
    },
    /* 7 nome */
    () => {
      const ops = [['', 'Da subclasse ou classe']]; if (artes['povo/' + h.povo]) ops.push(['povo/' + h.povo, 'Do povo']); if (artes[h.classe]) ops.push([h.classe, 'Da classe']); if (h.foto.startsWith('data:')) ops.push([h.foto, 'Minha imagem']); ops.push(['nenhuma', 'Sem retrato']);
      return '<h2>7. Nome</h2><p class="lc-dica">Diga quem você é em uma frase.</p>' + campo('nome', 'Nome', h.nome, 'Como chamam você?') + campo('frase', 'Frase', h.frase, 'Uma coveira que perdeu o barco.') +
        (r.classe?.pergunta ? campo('resposta', esc(r.classe.pergunta), h.resposta, '', 2) : '') + campo('aparencia', 'Aparência', h.aparencia, (r.povo?.cara || '').replace(/^./, x => x.toUpperCase()), 2) +
        campo('idiomas', 'Idiomas', h.idiomas, r.povo?.idi || 'Comum') + campo('ferramentas', 'Ferramentas a mais', h.ferramentas, R.povoFer(h) || 'As da classe e do antecedente já entram') +
        '<h3>Retrato e cor</h3><div class="lc-linha"><label class="lc-campo"><span>Retrato</span>' + sel('foto', h.foto, ops) + '</label><button type="button" class="lc-bt" data-a="foto">Usar minha imagem</button><label class="lc-campo curto"><span>Cor da ficha</span><input type="color" data-t="cor" value="' + (h.cor || raiz.LunFolha.CORES[h.classe] || '#7a4a2a') + '"></label></div>';
    },
    /* 8 dívida */
    () => '<h2>8. Dívida</h2><p class="lc-dica">Todo mundo deve a alguém. A quem você deve?</p><button type="button" class="lc-bt" data-a="divida">Rolar uma ideia (d20)</button>' + (aviso ? '<p class="lc-ideia">' + esc(aviso) + '</p>' : '') +
      campo('divida.quem', 'Devo a', h.divida.quem, 'Anselmo, meu cunhado') + campo('divida.quita', 'O que quita', h.divida.quita, 'Um barco de pesca', 2) + campo('divida.nunca', 'Se eu nunca pagar', h.divida.nunca, 'Ele conta no porto. Ninguém mais embarca comigo', 2) + campo('notas', 'Notas para a ficha', h.notas, '', 3),
    /* folha */
    () => {
      const grupos = { classe: r.classe?.nome, sub: r.sub?.nome, povo: r.povo?.nome };
      const todos = [...r.poderes.filter(p => grupos[p.grupo]), ...h.fora.map(x => { const [grupo, nome] = x.split('|'); return { grupo, nome }; })];
      return '<h2>' + esc(h.nome || 'A ficha') + '</h2>' + (op.levar ? '<div class="lc-linha"><button type="button" class="lc-bt forte" data-a="levar">Levar para a oficina</button></div>' : '<div class="lc-linha"><button type="button" class="lc-bt forte" data-a="pdf">Baixar o PDF</button><button type="button" class="lc-bt" data-a="imprimir">Imprimir</button></div><p class="lc-dica lc-abaixo">O PDF tem campos para preencher no celular ou no computador: PV, PM, marcas de uso e anotações.</p>') +
        '<div class="lc-linha"><label class="lc-campo"><span>Textos dos poderes e magias</span>' + sel('textos', h.textos || 'completo', [['completo', 'Completos, para jogar sem o livro'], ['nomes', 'Só os nomes, ficha mais curta']]) + '</label><label class="lc-campo"><span>Visual</span>' + sel('papel', h.papel || 'arte', [['arte', 'Com a arte do livro'], ['economico', 'Econômico, para gastar pouca tinta']]) + '</label></div>' +
        gaveta('fora', 'Escolher os poderes que aparecem', '<div class="lc-chips">' + todos.map(p => chip(!h.fora.includes(p.grupo + '|' + p.nome), 'fora', p.grupo + '|' + p.nome, esc(p.nome))).join('') + '</div>') +
        gaveta('meus', 'Escrever um poder ou uma escolha minha', '<p class="lc-dica">Manobras, Metamagias, Infusões, Invocações, itens mágicos, bênçãos do Mestre: escreva aqui e entra na ficha.</p>' + h.poderes.map((p, i) => '<div class="lc-meu">' + campo('poderes.' + i + '.nome', 'Nome', p.nome) + campo('poderes.' + i + '.t', 'O que faz', p.t, '', 2) + '<button type="button" class="lc-link" data-a="tiraPoder" data-v="' + i + '">Tirar</button></div>').join('') + '<button type="button" class="lc-bt" data-a="maisPoder">Pôr mais um</button>') +
        '<div class="lc-previa"><div class="lc-papel lunPaginas"></div></div>';
    },
  ];
  const maisDe = p => [...ATR.filter(a => p.mais[a]).sort((a, b) => p.mais[b] - p.mais[a]).map(a => '+' + p.mais[a] + ' ' + NOME[a]), ...p.livre.map(n => '+' + n + ' à escolha')].join(', ');
  const qtd = (k, i, q) => '<span class="lc-qtd"><button type="button" data-a="qtd" data-v="' + k + ':' + i + ':-1" aria-label="Menos um">−</button><b>' + (q || 1) + '</b><button type="button" data-a="qtd" data-v="' + k + ':' + i + ':1" aria-label="Mais um">+</button></span>';

  function magias() {
    const m = r.magia, q = semAcento(buscaMagia);
    let s = '<h2 class="lc-mag">Magias</h2><p>Você conjura com <b>' + NOME[m.atr] + '</b>. CD <b>' + m.cd + '</b>, ataque <b>' + sinal(m.ataque) + '</b>' + (m.pm ? ', <b>' + m.pm + ' PM</b>' : '') + (m.espacos ? ', <b>' + m.espacos + '</b> espaços de ' + m.circ + 'º círculo' : '') + '.</p>';
    const pri = primeiras(); if (pri) s += '<button type="button" class="lc-bt" data-a="primeiras">Pegar as Primeiras Magias do livro</button>';
    s += '<p>' + (m.truques == null ? 'Truques: ' + h.truques.length : m.truques ? 'Truques ' + conta(h.truques.length, m.truques, '') : '') + ' · ' + (m.magias == null ? 'Magias: ' + h.magias.length + ' (veja quantas no texto da subclasse)' : 'Magias ' + m.rot + ' ' + conta(h.magias.filter(x => !m.sempre.includes(x)).length, m.magias, '')) + (m.grim ? ' · Grimório ' + conta(new Set([...h.magias, ...h.grimorio]).size, m.grim, '') : '') + '</p>';
    if (m.sempre.length) s += '<p class="lc-dica">Sempre preparadas pelo Domínio: ' + esc(m.sempre.join(', ')) + '.</p>';
    if (m.grim) s += '<p class="lc-dica">A primeira marca prepara a magia. A segunda deixa só no grimório. A terceira tira.</p>';
    if (m.circ > 1) s += '<label class="lc-campo"><span>Procurar magia</span><input data-busca="magia" value="' + esc(buscaMagia) + '"></label>';
    for (let k = 0; k <= m.circ; k++) {
      if (!k && !m.truques && m.truques !== null) continue;
      const l = R.opcoesMagia(m, k), chosen = l.filter(x => h.truques.includes(x) || h.magias.includes(x) || h.grimorio.includes(x)); if (!l.length) continue;
      const key = 'm' + k; if (m.circ === 1) abertos.add(key);
      s += '<details class="lc-gaveta lc-circ" data-d="' + key + '"' + (abertos.has(key) ? ' open' : '') + '><summary>' + (k ? k + 'º círculo <small>' + (m.pm ? m.custo[k] + ' PM cada' : '') + '</small>' : 'Truques') + (chosen.length ? ' <small>' + chosen.length + ' escolhidas</small>' : '') + '</summary><div data-lista="magia">' + l.map(x => { const M = R.magias[x], on = k ? h.magias.includes(x) : h.truques.includes(x), g = h.grimorio.includes(x);
        return '<div class="lc-magia"' + (q && !semAcento(x).includes(q) ? ' hidden' : '') + '><button type="button" class="lc-marca' + (g ? ' g' : '') + '" aria-pressed="' + (on || g) + '" data-a="magia" data-v="' + k + ':' + esc(x) + '"' + (m.sempre.includes(x) ? ' disabled' : '') + ' aria-label="' + esc(x) + '"></button>' + gaveta('g' + x, esc(x) + (g ? ' <small>só no grimório</small>' : ''), '<p class="lc-dica">' + esc(M.cab) + '</p>' + M.h) + '</div>'; }).join('') + '</div></details>';
    }
    return s;
  }
  const primeiras = () => h.nivel === 1 ? C.primeiras[r.classe?.nome] || (h.sub === 'soberano-do-nada' ? C.primeiras['Andarilho do Carisma'] : null) : null;

  /* ---------- redesenho ---------- */
  function tela(foco) {
    const lista = loja.lista.filter(x => x.id !== h?.id);
    $('.lc-herois').innerHTML = (h ? '<button type="button" class="lc-bt" data-a="lista">Meus heróis</button><button type="button" class="lc-bt" data-a="salvar">Salvar<span>&nbsp;arquivo</span></button>' : '') + (op.fechar ? '<button type="button" class="lc-bt" data-a="fechar">Voltar à oficina</button>' : '') + (op.site && !h ? '<a class="lc-bt" href="' + op.site + '">Ler o livro</a>' : '');
    alvo.classList.toggle('lc-inicio', !h); alvo.classList.toggle('lc-folha', !!h && passo === 8);
    alvo.style.setProperty('--cor', h && (h.cor || CORES[h.classe]) || '#8a3b12');
    if (!h) {
      $('.lc-passos').innerHTML = ''; $('.lc-resumo').innerHTML = ''; $('.lc-pe').innerHTML = '';
      caixa.innerHTML = '<h2>Ninguém nasce lenda.<br>Você começa hoje.</h2><p class="lc-dica">São oito passos, os mesmos do livro. As contas saem sozinhas e, no fim, a ficha vira PDF.</p><div class="lc-linha"><button type="button" class="lc-bt forte" data-a="novo">Criar um herói</button><button type="button" class="lc-bt" data-a="sorte">Sortear um herói</button><button type="button" class="lc-bt" data-a="nara">Ver o exemplo: Nara</button><button type="button" class="lc-bt" data-a="abrirArq">Abrir um arquivo</button></div>' +
        (loja.lista.length ? '<h3>Meus heróis</h3><p class="lc-dica">Ficam guardados só neste navegador. Para levar a outro aparelho, use Salvar arquivo.</p><div class="lc-lista">' + loja.lista.map(x => '<div class="lc-item lc-meuheroi" style="--cor:' + (x.cor || CORES[x.classe] || '#8a3b12') + '"><button type="button" class="lc-heroi" data-a="abrir" data-v="' + x.id + '">' + (retrato(x) ? '<img alt="" src="' + retrato(x).u + '" style="object-position:' + retrato(x).p + '">' : LUA) + '<span><b>' + esc(x.nome || 'Sem nome') + '</b><small>' + esc([R.cls[x.classe]?.nome, R.povos[x.povo]?.nome, 'nível ' + x.nivel].filter(Boolean).join(' · ')) + '</small></span></button><button type="button" class="lc-link" data-a="copiar" data-v="' + x.id + '">Copiar</button><button type="button" class="lc-link" data-a="apagar" data-v="' + x.id + '">' + (apagar === x.id ? 'Apagar mesmo?' : 'Apagar') + '</button></div>').join('') + '</div>' : '<h3>Os oito passos</h3><ol class="lc-lidos">' + DIZ.map(([a, b]) => '<li><b>' + a + '</b> ' + b + '</li>').join('') + '</ol>');
      faixa(artes.capa, 'Criação de personagem');
      return;
    }
    r = R.calc(h);
    const feito = [h.classe && h.sub, h.povo, h.ante, !r.saldo && h.pred, h.armas.length || h.itens.length, true, h.nome, h.divida.quem, false];
    $('.lc-passos').innerHTML = PASSOS.map((p, i) => '<button type="button" data-a="passo" data-v="' + i + '"' + (i === passo ? ' aria-current="step"' : '') + ' class="' + (feito[i] && i !== 5 ? 'feito' : '') + '"><i>' + (i < 8 ? i + 1 : '✦') + '</i><span>' + p + '</span></button>').join('');
    caixa.innerHTML = TELAS[passo]();
    faixa(retrato(h) || artes.capa, passo < 8 ? 'Passo ' + (passo + 1) + ' de 8' : [r.classe?.nome, r.sub?.nome, 'Nível ' + h.nivel].filter(Boolean).join('　·　'));
    resumo();
    $('.lc-pe').innerHTML = '<button type="button" class="lc-bt" data-a="volta"' + (passo ? '' : ' disabled') + '>Voltar</button><span class="lc-mini">' + miniaturas() + '</span>' + (passo < 8 ? '<button type="button" class="lc-bt forte" data-a="segue">' + (passo === 7 ? 'Ver a ficha' : 'Seguir') + '</button>' : '<button type="button" class="lc-bt forte" data-a="' + (op.levar ? 'levar' : 'pdf') + '">' + (op.levar ? 'Levar' : 'Baixar PDF') + '</button>');
    if (foco) { const x = [...alvo.querySelectorAll('[data-a],[data-k]')].find(e => (e.dataset.a || e.dataset.k) === foco[0] && (e.dataset.v ?? '') === foco[1]); x?.focus({ preventScroll: true }); }
    const ativo = $('.lc-passos [aria-current]'); if (ativo) ativo.parentElement.scrollLeft = ativo.offsetLeft - ativo.parentElement.clientWidth / 2 + ativo.offsetWidth / 2;
    if (passo === 8) desenhar();
  }
  const miniaturas = () => 'PV <b>' + (r.pv ?? '?') + '</b> CA <b>' + r.ca + '</b>' + (r.magia?.pm ? ' PM <b>' + r.magia.pm + '</b>' : '');
  function retrato(x) { return x.foto === 'nenhuma' ? artes[x.classe] : x.foto?.startsWith('data:') ? { u: x.foto, p: '50% 25%' } : artes[x.foto] || artes[x.classe + '/' + x.sub] || artes[x.classe] || artes['povo/' + x.povo]; }
  /* título do passo na faixa escura, com a arte do herói se desfazendo nela */
  function faixa(arte, de) {
    const f = $('.lc-faixa'), t = caixa.querySelector(':scope>h2'), p = [t]; let n = t.nextElementSibling;
    while (n?.matches('.lc-dica,.lc-linha') && !n.querySelector('select,input') && p.length < 3) { p.push(n); n = n.nextElementSibling; }
    const im = f.querySelector('img');
    if (!im || im.dataset.u !== arte?.u) f.innerHTML = '<div class="lc-tinta">' + (arte ? '<img alt="" data-u="' + arte.u + '" src="' + arte.u + '" style="object-position:' + arte.p + '">' : '') + '</div><div class="lc-tit"></div>';
    const d = f.querySelector('.lc-tit'); d.innerHTML = '<p class="lc-de">' + esc(de) + '</p>'; if (/^\d\. /.test(t.textContent)) t.textContent = t.textContent.slice(3); d.append(...p);
    t.insertAdjacentHTML('afterend', '<div class="lc-fio"></div>');
  }
  function resumo() {
    const foto = retrato(h);
    $('.lc-resumo').innerHTML = (foto ? '<img alt="" src="' + foto.u + '" style="object-position:' + foto.p + '">' : '') + '<h3>' + esc(h.nome || 'Seu herói') + '</h3><p>' + esc([r.classe?.nome, r.sub?.nome, r.povo?.nome, r.ante?.nome].filter(Boolean).join(' · ') || 'Comece pela classe.') + '</p><dl><div><dt>PV</dt><dd>' + (r.pv ?? '?') + '</dd></div><div><dt>CA</dt><dd>' + r.ca + '</dd></div><div><dt>Inic.</dt><dd>' + sinal(r.ini) + '</dd></div><div><dt>Anda</dt><dd>' + r.desl + '</dd></div>' + (r.magia ? '<div><dt>CD</dt><dd>' + r.magia.cd + '</dd></div>' : '') + (r.magia?.pm ? '<div><dt>PM</dt><dd>' + r.magia.pm + '</dd></div>' : '') + '</dl><div class="lc-seis">' + ATR.map(a => '<span><small>' + a.toUpperCase() + '</small><b>' + sinal(r.M[a]) + '</b><small>' + r.V[a] + '</small></span>').join('') + '</div>' + (r.avisos.length ? '<ul class="lc-avisos">' + r.avisos.map(a => '<li>' + esc(a) + '</li>').join('') + '</ul>' : '');
    const mi = $('.lc-mini'); if (mi) mi.innerHTML = miniaturas();
  }
  async function desenhar() {
    const papel = $('.lc-papel'); if (!papel) return;
    await op.fontes?.(); if (!papel.isConnected) return;
    papel.replaceChildren();
    folhas = raiz.LunFolha.desenhar(R, h, papel, { artes, textos: h.textos, papel: h.papel }).folhas;
    papel.querySelectorAll('[contenteditable]').forEach(x => x.removeAttribute('contenteditable'));
    papel.inert = true;
    escala();
  }
  function escala() {
    const papel = $('.lc-papel'); if (!papel?.firstElementChild) return;
    const cx = papel.parentElement, e = Math.min(1, cx.clientWidth / papel.firstElementChild.offsetWidth);
    papel.style.transform = 'scale(' + e + ')'; cx.style.height = papel.offsetHeight * e + 'px';
  }
  new ResizeObserver(escala).observe(caixa);

  /* ---------- ações ---------- */
  const alterna = (l, v, max = 99) => { const i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else if (l.length < max) l.push(v); };
  const slot = n => R.slotItem[n] ?? (/^(Ferramenta|Foco|Grim|Instr|Rede|Caderno|Pá$|Corda)/i.test(n) ? 1 : 0);
  function itemAnte() { h.itens = h.itens.filter(i => i.de !== 'ante'); const a = R.antes[h.ante]; if (a) h.itens.push({ nome: a.item[0].toUpperCase() + a.item.slice(1).replace(/^m /, 'm '), s: slotAnte(a.item), q: 1, de: 'ante' }); }
  const slotAnte = t => { const k = C.itens.find(i => semAcento(t).includes(semAcento(i.nome.replace(/\s*\(.*/, '')))); return k ? L.slotsDe(k.slots) : /rede|lança|martelo|pá\b/i.test(t) ? 1 : 0; };
  function kit() {
    const k = KIT[h.classe]; if (!k) return;
    h.itens = h.itens.filter(i => i.de !== 'kit'); h.armas = (k.w || []).map(w => Array.isArray(w) ? { nome: w[0], q: w[1] } : { nome: w, q: 1 });
    const tortuga = h.povo === 'tortuga'; h.armadura = tortuga ? '' : k.a || ''; h.escudo = !!k.e;
    for (const i of k.i || []) { const [n, s] = Array.isArray(i) ? i : [i, slot(i)]; h.itens.push({ nome: n, s, q: 1, de: 'kit' }); }
    const p = C.pacotes.find(x => x.nome === k.p); h.itens.push({ nome: 'Pacote de ' + p.nome.toLowerCase(), tem: p.tem, s: 2, q: 1, de: 'kit' });
  }
  function sugerir() {
    for (const a of ATR) h.base[a] = 9;
    const pl = R.predLista(h); if (!pl.includes(h.pred)) h.pred = pl[0] || '';
    const p = R.povos[h.povo], pr = h.pred; if (!pr) return;
    if (p?.livre.length) { const l = p.livre.slice(); if (l.includes(2) && !p.mais[pr]) h.mais.m2 = pr; for (const n of l) { if (n === 2 && h.mais.m2 === pr) continue; const o = [pr, 'con', 'des', 'sab', 'car', 'int', 'for'].find(a => !p.mais[a] && !(n === 1 && h.mais.m2 === a)); h.mais['m' + n] = o; } }
    if (h.classe === 'avatar') { h.foco ||= 'sab'; return; }
    const falta = 16 - R.calc({ ...h, nivel: 1 }).V[pr], ordem = ['int', 'car', 'for', 'sab', 'des', 'con'].filter(a => a !== pr);
    if (/^(clerigo|paladino|guerreiro|barbaro|druida|patrulheiro|ladino|avatar)$/.test(h.classe) || R.povos[h.povo]?.mais.for) ordem.splice(ordem.indexOf('for'), 1);
    let q = Math.max(0, falta); h.base[pr] += q;
    for (let v = 0; q > 0 && v < 3; v++) for (const a of ordem.slice(0, v ? 3 : 5)) if (q > 0) { h.base[a]--; q--; }
    if (q > 0) for (const a of ['int', 'car', 'for']) while (q > 0 && a !== pr && h.base[a] > 5) { h.base[a]--; q--; }
  }
  function pegaPrimeiras() { const x = primeiras(); if (!x) return; h.truques = x[0].slice(); const m = r.magia; h.magias = x[1].filter(y => !m.sempre.includes(y)).slice(0, m.magias); h.grimorio = m.grim ? x[1].filter(y => !h.magias.includes(y)) : []; }
  function sortear() {
    const um = l => l[Math.floor(Math.random() * l.length)];
    h = normal({ id: id() }); const c = um(C.classes); h.classe = c.id; h.sub = um(c.subs).id; h.povo = um(C.povos.filter(p => !p.raro)).id; h.ante = um(C.antecedentes).id; itemAnte();
    const u = R.povoPer(h).um; if (u) h.perPovo = um(u);
    sugerir(); r = R.calc(h);
    const tira = (l, n) => { l = l.slice(); const o = []; while (n-- > 0 && l.length) o.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); return o; };
    h.per = tira(r.per.lista.filter(x => !r.per.fixas.has(x)), r.per.q); r = R.calc(h);
    h.perLivres = tira(C.pericias.map(p => p.nome).filter(x => !r.per.linhas.find(y => y.nome === x).grau), r.per.livres); r = R.calc(h);
    h.esp = tira(r.per.linhas.filter(x => x.grau === 1).map(x => x.nome), r.per.esp);
    if (L.ESTILO_NIVEL[h.classe] === 1) h.estilo = 'Defesa'; if (h.classe === 'avatar') h.resEsc = ['con', 'sab'];
    if (h.classe === 'andarilho-do-vazio' && h.sub === 'receptaculo') h.resEsc = ['sab'];
    kit(); h.ouroDado = dado(+(L.OURO[h.classe] || '1d6').split('d')[1]); r = R.calc(h); if (r.magia) pegaPrimeiras();
    const d = C.dividas[dado(20) - 1]; h.divida.quem = d;
    abrir(h, 6);
  }
  const NARA = { classe: 'guerreiro', sub: 'guardiao-tita', povo: 'humano', mais: { m2: 'for', m1: 'con' }, ante: 'coveiro', base: { for: 14, des: 9, con: 9, int: 6, sab: 9, car: 7 }, pred: 'for', estilo: 'Defesa', per: ['Atletismo', 'Percepção'], perLivres: ['Sobrevivência'], armadura: 'Cota de malha', escudo: true, armas: [{ nome: 'Picareta de guerra', q: 1 }], itens: [{ nome: 'Pacote de explorador', tem: 'Mochila, saco de dormir, 4 tochas, pederneira, 3 rações, cantil, corda', s: 2, q: 1, de: 'kit' }, { nome: 'Pá', s: 1, q: 1, de: 'ante' }], ouroDado: 6, nome: 'Nara', frase: 'Uma coveira que perdeu o barco.', idiomas: 'Comum e Aquático', ferramentas: 'Navegador', resposta: 'O nome de quem eu enterrei.', divida: { quem: 'Anselmo, meu cunhado', quita: 'Um barco de pesca. Custa 150 po. Para Nara, 180.', nunca: 'Ele conta no porto. Ninguém mais embarca comigo.' } };
  const baixa = (blob, nome) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); setTimeout(() => a.remove(), 1000); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
  const arquivo = () => (h.nome || 'heroi').replace(/[\\/:*?"<>|]+/g, ' ').trim();

  const ACOES = {
    passo: v => { passo = +v; return 'topo'; }, volta: () => { passo--; diz(''); return 'topo'; }, segue: () => { passo++; diz(''); return 'topo'; },
    classe: v => { if (h.classe !== v) { h.classe = v; h.sub = ''; h.per = []; h.esp = []; h.pred = ''; h.pred2 = ''; h.estilo = ''; h.truques = []; h.magias = []; h.grimorio = []; h.resEsc = ''; h.evol = {}; h.fora = []; } return 'sub'; },
    sub: v => { h.sub = v; const p = R.predLista(h); if (p.length === 1) h.pred = p[0]; },
    povo: v => { if (h.povo !== v) { h.povo = v; h.mais = {}; h.perPovo = ''; h.perLivres = []; h.marca = ''; h.astral = null; } return 'povo'; },
    astral: () => { h.astral = h.astral ? null : { como: '', sai: '' }; },
    dadoMarca: () => { h.marca = String(dado(12)); },
    ante: v => { h.ante = v; h.per = h.per.filter(x => !R.antes[v].per.includes(x)); h.perLivres = h.perLivres.filter(x => !R.antes[v].per.includes(x)); itemAnte(); },
    per: v => alterna(h.per, v), perLivres: v => alterna(h.perLivres, v), esp: v => alterna(h.esp, v),
    resEsc: v => { const l = [].concat(h.resEsc || []); alterna(l, v, 2); h.resEsc = l; }, resExtra: v => alterna(h.resExtra, v),
    menos: v => { h.base[v]--; }, mais: v => { h.base[v]++; }, zerar: () => { for (const a of ATR) h.base[a] = 9; }, sugerir,
    kit, escudo: () => { h.escudo = !h.escudo; }, domina: v => { h.armas[+v].dom = true; },
    qtd: v => { const [k, i, d] = v.split(':'), x = h[k][+i]; x.q = (x.q || 1) + +d; if (x.q < 1) h[k].splice(+i, 1); },
    outro: () => { const n = $('.lc-outro').value.trim(); if (n) h.itens.push({ nome: n, s: +$('.lc-outroS').value, q: 1 }); },
    ouro: v => { const [n, f] = v.split('d').map(Number); let t = 0; for (let i = 0; i < n; i++) t += dado(f); h.ouroDado = t; h.ouro = h.nivel === 1 ? Math.min(35, (r.ante?.po || 0) + t) : (r.ante?.po || 0) + t; diz('Saiu ' + t + ' em ' + v + '.'); },
    primeiras: pegaPrimeiras,
    magia: v => { const i = v.indexOf(':'), k = +v.slice(0, i), n = v.slice(i + 1), m = r.magia; if (!k) { alterna(h.truques, n); if (m.truques != null && h.truques.length > m.truques) diz('São ' + m.truques + ' truques neste nível.'); }
      else if (m.grim && h.magias.includes(n)) { alterna(h.magias, n); h.grimorio.push(n); } else if (h.grimorio.includes(n)) alterna(h.grimorio, n); else alterna(h.magias, n); },
    divida: () => { const n = dado(20); aviso = n + '. ' + C.dividas[n - 1]; },
    foto: () => { $('.lc-img').click(); return 'nada'; }, fora: v => alterna(h.fora, v),
    maisPoder: () => { h.poderes.push({ nome: '', t: '' }); }, tiraPoder: v => { h.poderes.splice(+v, 1); },
    lista: () => { const i = loja.lista.findIndex(x => x.id === h.id); if (i < 0) loja.lista.unshift(copia(h)); else loja.lista[i] = copia(h); gravar(); h = null; return 'topo'; },
    novo: () => { abrir({}); return 'nada'; }, sorte: () => { sortear(); return 'nada'; }, nara: () => { abrir(copia(NARA), 8); return 'nada'; },
    abrir: v => { abrir(loja.lista.find(x => x.id === v)); return 'nada'; },
    copiar: v => { const x = copia(loja.lista.find(y => y.id === v)); x.id = id(); x.nome = (x.nome || 'Sem nome') + ' (cópia)'; loja.lista.unshift(x); localStorage.setItem(CHAVE, JSON.stringify(loja)); },
    apagar: v => { if (apagar === v) { loja.lista = loja.lista.filter(x => x.id !== v); apagar = false; localStorage.setItem(CHAVE, JSON.stringify(loja)); } else apagar = v; },
    abrirArq: () => { $('.lc-arq').click(); return 'nada'; },
    salvar: () => { baixa(new Blob([JSON.stringify({ lunaria: 'ficha', ...h }, null, 1)], { type: 'application/json' }), arquivo() + '.lunaria.json'); return 'nada'; },
    pdf: () => { fazPdf(); return 'nada'; }, imprimir: () => { imprime(); return 'nada'; },
    levar: () => { op.levar(R, copia(h)); return 'nada'; }, fechar: () => { op.fechar(); return 'nada'; },
  };
  async function imprime() {
    await raiz.LunFolha.prontas(folhas); const d = document.documentElement.classList;
    d.add('lc-imprime'); raiz.print(); d.remove('lc-imprime');
  }
  async function fazPdf() {
    const bts = alvo.querySelectorAll('[data-a=pdf]'); bts.forEach(b => { b.disabled = true; b.textContent = 'Fazendo o PDF…'; });
    try {
      if (!folhas?.[0]?.isConnected) await desenhar();
      const libs = await op.pdf(), papel = $('.lc-papel');
      await Promise.all([...papel.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
      const antes = papel.style.transform; papel.style.transform = 'none';
      let b; try { b = await raiz.LunPdf.gerar(folhas, { ...libs, titulo: (h.nome || 'Herói') + ', ficha de Lunária' }); } finally { papel.style.transform = antes; }
      baixa(new Blob([b], { type: 'application/pdf' }), arquivo() + ' - Lunária.pdf'); diz('PDF pronto. Ele foi para os seus downloads.');
    } catch (e) { console.error(e); diz('Não consegui montar o PDF. Use Imprimir e escolha Salvar como PDF.'); }
    bts.forEach(b => { b.disabled = false; b.textContent = b.closest('.lc-pe') ? 'Baixar PDF' : 'Baixar o PDF'; });
  }
  const troca = (k, v) => { const p = k.split('.'); let o = h; while (p.length > 1) o = o[p.shift()]; o[p[0]] = v; };

  alvo.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || !alvo.contains(b) || b.disabled) return;
    const a = b.dataset.a, v = b.dataset.v ?? ''; if (a !== 'apagar') apagar = false;
    const f = ACOES[a](v); if (f === 'nada') return;
    if (h) gravar(); tela([a, v]);
    if (f === 'topo') { caixa.focus({ preventScroll: true }); alvo.scrollIntoView({ block: 'start' }); if (op.rola) op.rola.scrollTop = 0; else raiz.scrollTo(0, 0); }
    else if (f) caixa.querySelector('[data-alvo="' + f + '"]')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  alvo.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('.lc-arq')) { const a = t.files[0]; t.value = ''; if (a) a.text().then(x => { const o = JSON.parse(x); if (o.lunaria !== 'ficha') throw 0; delete o.id; abrir(o, 8); }).catch(() => diz('Esse arquivo não é de uma ficha de Lunária.')); return; }
    if (t.matches('.lc-img')) { const a = t.files[0]; t.value = ''; if (a) reduz(a).then(u => { h.foto = u; gravar(); tela(); }, () => diz('Não consegui abrir essa imagem.')); return; }
    if (t.dataset.ev) { if (t.value) { const i = t.value.indexOf(':'); h.evol[t.dataset.ev] = { t: t.value.slice(0, i), v: t.value.slice(i + 1) }; } else delete h.evol[t.dataset.ev]; }
    else if (t.dataset.add === 'arma') h.armas.push({ nome: t.value, q: 1 });
    else if (t.dataset.add === 'item') { const g = t.value[0], n = t.value.slice(2); const p = g === 'p' && C.pacotes.find(x => x.nome === n); h.itens.push(p ? { nome: 'Pacote de ' + n.toLowerCase(), tem: p.tem, s: 2, q: 1 } : { nome: g === 'f' && !/^(Instr|Jogo)/.test(n) ? 'Ferramentas: ' + n.toLowerCase() : n, s: R.slotItem[n] ?? 1, q: 1 }); }
    else if (t.dataset.k) troca(t.dataset.k, t.dataset.k === 'nivel' ? +t.value : t.value);
    else if (t.dataset.n) troca(t.dataset.n, t.value === '' ? (t.dataset.n === 'ouro' ? null : 0) : +t.value);
    else return;
    gravar(); tela([t.dataset.k, '']);
  });
  alvo.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.t) { troca(t.dataset.t, t.value); gravar(); resumo(); if (passo === 8) { clearTimeout(alvo._d); alvo._d = setTimeout(() => { r = R.calc(h); desenhar(); }, 700); } }
    if (t.dataset.busca) { const q = semAcento(t.value); if (t.dataset.busca === 'povo') buscaPovo = t.value; else buscaMagia = t.value;
      alvo.querySelectorAll('[data-lista="' + t.dataset.busca + '"]>*').forEach(x => { x.hidden = !semAcento(x.querySelector('b,summary').textContent).includes(q); });
      if (t.dataset.busca === 'magia' && q) alvo.querySelectorAll('.lc-circ').forEach(d => { d.open = !!d.querySelector('.lc-magia:not([hidden])'); }); }
  });
  alvo.addEventListener('toggle', e => { const d = e.target.dataset?.d; if (d) e.target.open ? abertos.add(d) : abertos.delete(d); }, true);
  function reduz(f) { return new Promise((ok, no) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const e = Math.min(1, 700 / Math.min(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * e; c.height = i.height * e; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .86)); }; i.onerror = no; i.src = u; }); }
  if (h && !op.direto) { h = null; }
  tela();
  return { R, abrir, atual: () => h };
}
raiz.LunCriador = { montar };
})(window);
