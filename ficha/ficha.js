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
};
const PM_CHEIO = [4, 6, 10, 12, 18, 20, 22, 24, 30, 36, 50, 56, 60, 70, 74, 78, 82, 90, 96, 100, 106, 110, 116, 122, 130];
const PM_TERCO = [0, 0, 4, 4, 6, 6, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42];
const CUSTO = [0, 2, 3, 6, 9, 15, 25, 35, 40, 60, 70];
const faixa = (n, cortes) => cortes.reduce((v, [de, q]) => n >= de ? q : v, 0);
const circuloMeio = n => faixa(n, [[2, 1], [5, 2], [9, 3], [13, 4], [17, 5], [21, 6]]);
const circuloTerco = n => faixa(n, [[3, 1], [7, 2], [13, 3], [19, 4], [21, 5]]);

/* Golpes naturais dos povos: [nome, dado, tipo, atributos]. */
const NATURAL = {
  centauro: ['Cascos', '1d6', 'Concussão', ['for']], minotauro: ['Chifres', '1d6', 'Perfurante', ['for']],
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
const METAL = /malha|Brunea|Peitoral|placas|Meia-armadura|anéis|talas/i;
const ESTILOS = ['Arqueria', 'Defesa', 'Duelo', 'Armas Grandes', 'Duas Armas', 'Proteção', 'Ataque Desarmado'];
const ESTILO_NIVEL = { guerreiro: 1, paladino: 1, patrulheiro: 2, avatar: 3 };

/* Treino de Marinheiro: [semanas, nível pedido, texto] de cada etapa */
const MAR = [[1, 1, 'Ferramentas de navegador, e +1 em testes contra perigos do mar. Já tinha a ferramenta? +2.'], [1, 1, 'Meu posto: uma vez por batalha no mar, role no seu posto com Vantagem.'], [2, 5, 'Mão firme: uma vez por viagem, Consertar recupera 1 caixa a mais.'], [2, 9, 'Já vi pior: uma vez por viagem, enfrente um perigo sozinho. O seu teste vale pelos dois.']];
const POSTOS = ['Leme', 'Tiro', 'Remendo', 'Grito'];
/* quantas etapas valem neste nível */
const etapasMar = h => { let k = Math.min(+h.mar?.etapa || 0, 4); while (k && MAR[k - 1][1] > h.nivel) k--; return k; };

function novo() {
  return { v: 1, nome: '', jogador: '', frase: '', nivel: 1, classe: '', sub: '', povo: '', mais: {}, marca: '', astral: null,
    ante: '', base: { for: 9, des: 9, con: 9, int: 9, sab: 9, car: 9 }, pred: '', pred2: '', evol: {}, per: [], perLivres: [], perPovo: '',
    esp: [], foco: '', ascensao: '', resEsc: '', resExtra: [], estilo: '', armas: [], armadura: '', escudo: false, itens: [], ouroDado: null, ouro: null,
    truques: [], magias: [], grimorio: [], ferramentas: '', idiomas: '', resposta: '',
    divida: { quem: '', quita: '', nunca: '' }, aparencia: '', notas: '', poderes: [], fora: [], foto: '', cor: '',
    outras: [], duasSub: null, quando: {}, raros: [], mar: { etapa: '', posto: '', a: '' }, dominio: { ancora: '', linha: '3', frase: '', frase2: '', pacto: '', cicatrizes: [] }, extra: { pv: 0, ca: 0, ini: 0, desl: 0, ataque: 0, cd: 0, pm: 0 } };
}

function criar(C) {
  const cls = Object.fromEntries(C.classes.map(c => [c.id, c]));
  const povos = Object.fromEntries(C.povos.map(p => [p.id, p]));
  const antes = Object.fromEntries(C.antecedentes.map(a => [a.id, a]));
  const armas = Object.fromEntries(C.armas.map(a => [a.nome, a]));
  const armaduras = Object.fromEntries(C.armaduras.map(a => [a.nome, a]));
  const magias = Object.fromEntries(C.magias.map(m => [m.nome, m]));
  const inter = C.interclasses || [], tudoCar = [...C.caracteristicas, ...C.dosPovos, ...C.mutacoes, ...inter];
  const carac = Object.fromEntries(tudoCar.map(c => [c.nome, c]));
  const slotItem = Object.fromEntries([...C.itens.map(i => [i.nome, slotsDe(i.slots)]), ...C.ferramentas.map(i => [i.nome, slotsDe(i.slots)])]);

  const sub = h => cls[h.classe]?.subs.find(s => s.id === h.sub);
  /* Os poderes do mesmo nível formam um grupo. A ordem é a do livro, e em é o nível da classe em que o grupo foi ganho. */
  const gruposSub = s => [...new Set((s?.poderes || []).map(p => p.n))].sort((a, b) => a - b);
  function caminho(v) {
    const a = sub(v), b = cls[v.classe]?.subs.find(s => s.id === v.duasSub?.sub && s !== a), g = gruposSub(a), d = v.duasSub, nivel = +d?.nivel;
    const marca = v.classe === 'andarilho-do-vazio' && nivel === 7, niveis = [...g.filter(n => n >= 7), ...(v.classe === 'andarilho-do-vazio' ? [7] : [])].sort((a, b) => a - b);
    const desvio = a && b && niveis.includes(nivel) && nivel <= v.nivel ? nivel : 0;
    const ganhos = [], passos = [], pe = (s, n, em) => ganhos.push({ s, n, em });
    for (const n of g) if (n <= v.nivel && (!desvio || n < desvio)) pe(a, n, n);
    if (desvio) {
      const grupos = [g, gruposSub(b)], subs = [a, b], i = [ganhos.length, 0];
      if (!marca && i[0] < g.length - 1) pe(a, g[i[0]++], nivel);
      pe(b, grupos[1][i[1]++], nivel);
      for (const em of g.filter(n => n > nivel && n <= v.nivel)) {
        const ops = subs.flatMap((s, j) => i[j] < grupos[j].length - 1 ? [[s.id, s.nome + ' (' + (i[j] + 1) + 'º poder)']] : []);
        if (!ops.length) break;
        const escolha = ops.length === 1 ? ops[0][0] : ops.find(([id]) => id === d.escolhas?.[em])?.[0] || '';
        passos.push({ em, ops, escolha });
        if (!escolha) break;
        const j = escolha === a.id ? 0 : 1; pe(subs[j], grupos[j][i[j]++], em);
      }
    }
    return { a, b, niveis, desvio, marca: !!desvio && marca, ganhos, passos };
  }
  const temSub = (v, id, n) => caminho(v).ganhos.some(q => q.s.id === id && (n == null || q.n === n));
  const regraSub = h => { const r = SUB[h.classe + '/' + h.sub]; return r && (r.n ? temSub(h, h.sub, r.n) : temSub(h, h.sub) || !caminho(h).desvio && h.nivel >= 1) ? r : {}; };

  /* ---------- mais de uma classe ----------
     h.classe é a classe de quem começou, e h.nivel é o nível total. As outras ficam em h.outras: [{ classe, sub, nivel, estilo, truques, magias, grimorio }].
     vistas(h) devolve o herói visto por cada classe, com o nível dela em nivel. Com uma classe só, é o próprio herói. */
  const raizDe = h => h.raiz || h;
  function vistas(h) {
    const q = raizDe(h), ja = new Set([q.classe]);
    const o = !q.classe || q.classe === 'avatar' ? [] : (q.outras || []).map((x, k) => ({ x, k })).filter(({ x }) => cls[x.classe] && x.classe !== 'avatar' && x.nivel > 0 && !ja.has(x.classe) && ja.add(x.classe));
    if (!o.length) return [q];
    const n0 = Math.max(1, q.nivel - o.reduce((s, { x }) => s + x.nivel, 0));
    return [{ ...q, nivel: n0, raiz: q, i: 0 }, ...o.map(({ x, k }, i) => ({ ...q, per: '', sub: '', duasSub: null, estilo: '', truques: [], magias: [], grimorio: [], ...x, raiz: q, i: i + 1, k, poderes: [], contadores: [] }))];
  }
  const nivelEm = (h, c) => vistas(h).find(v => v.classe === c)?.nivel || 0;
  /* em que nível do herói ele chegou ao nível k desta classe. Sem dizer, vale a ordem da lista */
  function chegada(h, c, k) {
    const q = raizDe(h), vs = vistas(q), i = vs.findIndex(v => v.classe === c), min = k + (i ? 1 : 0), max = q.nivel - (vs[i].nivel - k);
    const padrao = vs.slice(0, i).reduce((s, v) => s + v.nivel, 0) + k;
    return { c, k, min, max, n: Math.min(max, Math.max(min, q.quando?.[c + k] || padrao)) };
  }
  /* Veterano de Guerra e Malandragem: +1 e uma Característica no mesmo nível. Cada um vale de uma classe só */
  function duplas(h) {
    const out = [], vs = vistas(h);
    for (const [cs, ks] of [[['guerreiro', 'paladino'], [6, 14]], [['ladino', 'patrulheiro'], [10]]]) {
      const v = vs.filter(v => cs.includes(v.classe)).sort((a, b) => b.nivel - a.nivel)[0];
      if (v) for (const k of ks) if (v.nivel >= k) {
        const fixo = vs.find(o => cs.includes(o.classe) && o.nivel >= k && h.quando?.['dupla-' + cs[0] + k] === o.classe);
        const x = chegada(h, (fixo || v).classe, k);
        while (out.some(o => o.n === x.n) && x.n < x.max) x.n++;
        out.push(x);
      }
    }
    return out;
  }
  /* PV, PM e tudo o que é do herói usa o nível total; o texto de cada classe fala do nível dela */
  const noTexto = (v, t) => t.replace(/(?<!limite do |maior que o )seu nível(?! de | permite| total)/g, 'seu nível de ' + cls[v.classe].nome + ' (' + v.nivel + ')');

  /* ---------- Características Interclasse ---------- */
  const TABELA = { paladino: 'guerreiro', patrulheiro: 'ladino', feiticeiro: 'mago', artifice: 'mago', druida: 'clerigo' };
  function cabeInter(h, x) {
    const vs = vistas(h); if (!x || vs.length < 2) return false;
    if (x.estilo && !vs.some(v => v.estilo === x.estilo && v.nivel >= (ESTILO_NIVEL[v.classe] || 99))) return false;
    if (x.truque && !vs.some(v => v.truques.includes(x.truque))) return false;
    return x.req.some(alt => alt.every(q => q.s ? vs.some(v => v.classe === q.c && v.nivel >= q.n && q.s.includes(v.sub)) : vs.reduce((s, v) => s + (v.classe === q.c || !q.so && TABELA[v.classe] === q.c ? v.nivel : 0), 0) >= q.n));
  }
  const intersDe = h => inter.filter(x => cabeInter(h, x));
  /* a Interclasse escolhida que ainda vale */
  const temInter = (h, nome) => { const q = raizDe(h); return Object.values(q.evol).some(x => x?.t === 'car' && x.v === nome) && cabeInter(q, carac[nome]); };

  /* Pré-requisito de atributo para juntar a classe: o maior de um grupo, ou todos */
  const PEDE = { guerreiro: { um: ['for', 'des'], n: 11 }, paladino: { todos: ['for', 'car'], n: 10 }, barbaro: { todos: ['for'], n: 11 }, ladino: { todos: ['des'], n: 11 },
    patrulheiro: { todos: ['des', 'sab'], n: 10 }, monge: { todos: ['des', 'sab'], n: 10 }, mago: { todos: ['int'], n: 11 }, artifice: { todos: ['int'], n: 11 }, clerigo: { todos: ['sab'], n: 11 },
    druida: { todos: ['sab'], n: 11 }, feiticeiro: { todos: ['car'], n: 11 }, bardo: { todos: ['car'], n: 11 }, bruxo: { todos: ['car'], n: 11 } };
  function pede(c, s) {
    const a = c === 'andarilho-do-vazio' ? cls[c].subs.find(x => x.id === s)?.ancora : 0, p = c === 'andarilho-do-vazio' ? { todos: a ? [a] : [], n: 11 } : PEDE[c];
    if (!p) return null;
    const l = p.um || p.todos;
    return { ...p, l, t: l.length ? l.map(x => NOME[x] + ' ' + p.n).join(p.um ? ' ou ' : ' e ') : 'o atributo da sua Âncora em 11', ok: V => p.um ? l.some(x => V[x] >= p.n) : l.every(x => V[x] >= p.n) };
  }

  /* ---------- treino de classe ----------
     direto: uma das classes que o herói já tinha está na coluna "Entra direto". livre: atributo em 14 ou mais, só a Prova, sem a perícia */
  const listaPer = c => { const t = cls[c].pericias, l = C.pericias.map(p => p.nome); return / entre /.test(t) ? l.filter(p => t.includes(p)) : l; };
  function treino(h, v, V) {
    const quando = x => chegada(h, x.classe, 1).n, T = C.treino[v.classe], p = pede(v.classe, v.sub);
    return { direto: vistas(h).some(o => o.classe !== v.classe && quando(o) < quando(v) && T.direto.includes(o.classe)), prova: T.prova, lista: listaPer(v.classe),
      livre: !!V && p.l.length > 0 && (p.um ? p.l.some(a => V[a] >= 14) : p.l.every(a => V[a] >= 14)) };
  }

  /* ---------- Domínio Pessoal ---------- cada Grau ocupa a escolha de um nível par */
  function grauAte(h0, ate = 99) {
    const h = raizDe(h0), mg = vistas(h).find(v => v.classe === 'mago' && v.nivel >= C.dominio.mago), cedo = mg ? chegada(h, 'mago', C.dominio.mago).n : 99; let g = 0;
    const min = () => g ? C.dominio.graus[g] : Math.min(C.dominio.graus[0], cedo);
    for (const e of evolucoes(h)) if (e.n < ate && h.evol[e.id]?.t === 'grau' && g < 5 && e.n >= min()) g++;
    return { g, min: g < 5 ? min() : 99 };
  }
  /* o Grau que esta escolha pode comprar, ou 0 */
  const grauEm = (h, e) => { const { g, min } = grauAte(h, e.n); return e.tipo !== 'atr' && e.n >= min ? g + 1 : 0; };
  const noGrau = (t, g) => t.replace(/(\d+)d(\d+) por Grau/g, (_, q, d) => q * g + 'd' + d).replace(/(\d+) m por Grau/g, (_, m) => m * g + ' m').replace('1 + Grau', 1 + g).replace(/1 aliado por Grau/, g + (g > 1 ? ' aliados' : ' aliado')).replace('1 por Grau', g);
  function dominio(h, M, pb) {
    const { g } = grauAte(h); if (!g) return null;
    const d = h.dominio || {}, op = h.opcoes || {}, i = Math.max(0, C.dominio.ancoras.findIndex(a => String(a[2]) === String(d.linha || 3))), [quebra, , n0] = C.dominio.ancoras[i];
    const nEv = g - 1 + (vistas(h).some(v => temSub(v, 'escola-do-arquiteto', 10)) ? 1 : 0), temEv = (op.domEvol || []).slice(0, nEv), q = n0 + (n0 < 3 && temEv.includes('Mais um Verso') ? 1 : 0);
    const pacto = (C.dominio.pactos || []).find(([nome]) => nome === d.pacto), tem = nome => pacto?.[0] === nome;
    const cicatrizes = [...new Set(Array.isArray(d.cicatrizes) ? d.cicatrizes : [])].map(nome => C.dominio.cicatrizes?.find(c => c[0] === nome)).filter(Boolean).slice(0, 3);
    const poderes = C.dominio.poderes.map(([nome, t]) => ({ nome, t: noGrau(t, g).replace(/\d+d\d+/, dados => tem('Parasita Vital') && /^(Ferir|Chamar|Curar)$/.test(nome) ? dados + ' + ' + pb : dados) })), ev = C.dominio.evol.filter(e => e[0] !== 'Mais um Verso' || n0 < 3).map(([nome, t]) => ({ nome, t: noGrau(t, g) }));
    const l = [], pe = (k, nome, q, ops, boas, dica) => q > 0 && l.push({ k, nome, q, ops, boas, dica, tem: (op[k] || []).filter(x => ops.some(o => o.nome === x)).slice(0, q) });
    pe('dominio', 'Poderes do Domínio', q, poderes, ['Ferir', 'Curar', 'Segurar', 'Mover', 'Atrapalhar'], 'O que acontece dentro do seu Domínio. Diga com as suas palavras como cada um aparece. Os números já são do Grau ' + g + '.');
    pe('domEvol', 'Evoluções do Domínio', nEv, ev, ['Mais um Verso', 'Abrir de Novo', 'A Colcha', 'A Lei', 'Refúgio'], 'Uma por Grau, do 2 em diante. Cada uma, só uma vez.');
    const duas = temEv.includes('Segunda Frase'); if (duas) pe('dominio2', 'Poderes da Segunda Frase', q, poderes, ['Chamar', 'Atrapalhar', 'Erguer', 'Mover', 'Ferir'], 'Os poderes da outra frase. Ao abrir, você escolhe uma das duas.');
    const de = k => { const e = l.find(x => x.k === k); return e ? e.ops.filter(o => e.tem.includes(o.nome)) : []; }, p1 = de('dominio'), cd = 8 + pb + Math.max(...ATR.map(a => M[a])) + (tem('Voto de Verdade') ? 1 : 0), ca = cd + (tem('A Marca da Besta') ? 2 : 0);
    const li = x => '<li><strong>' + x.nome + ':</strong> ' + x.t + '</li>', raio = x => (9 + (x.some(o => o.nome === 'Crescer') ? 3 * g : 0)) * (tem('Raízes da Alma') ? 2 : 1);
    const lista = (l, t = '') => l.length ? t + '<ul>' + l.map(li).join('') + '</ul>' : '', evs = de('domEvol').filter(x => x.nome !== 'Segunda Frase');
    const r9 = raio(p1), usos = temEv.includes('Abrir de Novo') ? 2 : 1;
    return { g, cd, ca, pacto, cicatrizes, raio: r9, raio2: duas ? raio(de('dominio2')) : 0, quebra, usos, duas, op: l, limite: h.nivel < 8,
      h: '<p>' + (d.frase ? '<em>“' + esc(d.frase.replace(/^[“"]|[”"]$/g, '')) + '”</em> ' : '') + 'Âncora: <strong>' + esc(d.ancora || 'a escolher') + '</strong>. Para quebrar: ' + quebra[0].toLowerCase() + quebra.slice(1) + (ca === cd ? '. A CA dela e a CD do Domínio são <strong>' + cd + '</strong>.' : '. CD do Domínio <strong>' + cd + '</strong>. CA da âncora <strong>' + ca + '</strong>.') + '</p><p>' + (tem('Silêncio') ? 'Diga a frase em voz alta ao rolar iniciativa, sem gastar ação, ou use uma Ação Bônus. Por' : 'Ação Bônus e a frase em voz alta: por') + ' 1 minuto, vale a até ' + r9 + ' m da âncora. ' + (usos > 1 ? 'Duas vezes' : 'Uma vez') + ' por descanso longo.' + (h.nivel < 8 ? ' Até o nível 7, use no máximo 2 poderes cada vez que abrir.' : '') + '</p>' + lista(p1) +
        (duas ? '<p><strong>Segunda Frase.</strong> ' + (d.frase2 ? '<em>“' + esc(d.frase2.replace(/^[“"]|[”"]$/g, '')) + '”</em>' : 'Escreva outra frase para a mesma âncora.') + (pacto ? ' Raio de ' + raio(de('dominio2')) + ' m.' : '') + '</p>' + lista(de('dominio2')) : '') + lista(evs, '<p><strong>Evoluções</strong></p>') +
        (pacto ? '<p><strong>Pacto. ' + esc(pacto[0]) + '.</strong> <b>O que você paga.</b> ' + pacto[1] + ' <b>O que você ganha.</b> ' + pacto[2] + '</p><p>Se faltar com a palavra, a âncora leva 1 acerto. Se ela for seu coração, você perde um quarto dos PV que tem.</p>' : '') +
        lista(cicatrizes.map(([nome, t]) => ({ nome, t })), '<p><strong>Cicatrizes</strong></p>') };
  }

  /* As escolhas de evolução que o nível já abriu. */
  function evolucoes(h0) {
    const h = raizDe(h0), out = [], D = duplas(h);
    for (let n = 2; n <= h.nivel; n++) {
      const dupla = D.find(d => d.n === n);
      if (dupla) out.push({ id: n + 'a', n, tipo: 'atr' }, { id: n + 'b', n, tipo: 'car' });
      else if (n % 2 === 0) out.push({ id: n + 'a', n, tipo: 'livre' });
      /* Crescer para os Lados: três atributos diferentes, ou uma Característica */
      if (h.classe === 'avatar' && (n === 4 || n === 8) && !/^(car|grau)$/.test(h.evol[n + 'a']?.t || '')) out.push({ id: n + 'b', n, tipo: 'atr' }, { id: n + 'c', n, tipo: 'atr' });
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

  /* O +1 de atributo que vem dentro de uma Característica ou mutação: os atributos que ela aceita. */
  const SOBE = {};
  for (const [nome, x] of Object.entries(carac)) {
    const nomes = Object.values(NOME).join('|'), lista = '(?:' + nomes + ')(?:(?:, | ou )(?:' + nomes + '))*';
    for (const l of x.h.match(/<li>.*?<\/li>/gs) || []) {
      const f = l.replace(/<[^>]+>/g, '').trim();
      if (/\+1 (?:em|no) (?:um )?atributo|sobe \+1/.test(f)) { SOBE[nome] = /com que você conjura/.test(f) ? 'magia' : 'livre'; break; }
      const m = f.match(new RegExp('\\+1 em (' + lista + ')(?=[.: (]|$)')) || f.match(new RegExp('^(' + lista + ') \\+1\\.$'));
      if (m) { SOBE[nome] = /usa para conjurar/.test(f) ? 'magia' : ATR.filter(a => m[1].includes(NOME[a])); break; }
    }
  }
  function sobe(h, nome, n = h.nivel) {
    const q = SOBE[nome]; if (!q) return [];
    if (q === 'magia') { const V9 = Object.fromEntries(ATR.map(a => [a, 9])), l = [...new Set(vistas(h).map(v => magiaDe(v, V9, 1)?.atr).filter(Boolean))]; return l.length ? l : ['int', 'sab', 'car']; }
    if (q === 'livre') return /^(Perito|Prodígio|Mais Uma Tentativa)$/.test(nome) ? ATR.filter(a => a !== h.pred && !(n >= 10 && a === h.pred2)) : ATR;
    return q;
  }
  /* Onde entra o +1 de uma escolha de evolução; '' se a pessoa ainda não disse. */
  function sobeEm(h, x, n) {
    if (x?.t !== 'car') return '';
    const l = sobe(h, x.v, n);
    return l.includes(x.a) ? x.a : l.length === 1 ? l[0] : x.v === 'Resiliente' && h.resExtra.length === 1 ? h.resExtra[0] : '';
  }
  /* O +1 vale só na primeira vez que a Característica é pega. */
  function ganhos(h) {
    const vistas = new Set(), out = [];
    for (const e of evolucoes(h)) {
      const x = h.evol[e.id]; if (x?.t !== 'car' || !SOBE[x.v]) continue;
      /* Uma Característica escolhida antes do segundo Predileto conserva seu atributo. */
      out.push({ id: e.id, nome: x.v, a: sobeEm(h, x, h.quando?.pred2 === 10 ? e.n : h.nivel), mais: !vistas.has(x.v) }); vistas.add(x.v);
    }
    return out;
  }

  /* Atributo que vem de poder de classe. alem: quanto pode passar do limite do nível; ate: o máximo que o poder permite. */
  function deClasse(h0) {
    const out = [], poe = (a, mais, o) => a && out.push({ a, mais, ...o });
    for (const h of vistas(h0)) { const n = h.nivel;
    if (h.classe === 'barbaro') for (const a of ['for', 'con']) {
      if (n >= 20) poe(a, 1, { alem: 1 });
      if (n >= 25) poe(a, 2, { ate: 26 });
    }
    if (h.classe === 'andarilho-do-vazio' && n >= 21) {
      const v = sub(h)?.ancora;
      for (const a of ['con', v === 'con' ? h.ascensao : v]) poe(a, 4, { alem: 4, ate: 26 });
    }
    if (h.classe === 'bruxo' && n >= 23 && h.opcoes?.assimilacao?.[0] === 'Vigor do Pacto') poe('con', 2, { dentro: 1 }); }
    return out;
  }
  const ehPred = (h, a) => a === h.pred || h.nivel >= 10 && a === h.pred2;
  /* o máximo deste atributo neste nível, já com o que os poderes de classe deixam passar */
  function teto(h0, a) {
    const h = raizDe(h0);
    let L = limites(h.nivel)[ehPred(h, a) ? 1 : 0];
    for (const g of deClasse(h)) if (g.a === a) L = g.alem ? Math.min(g.ate || 99, L + g.alem) : g.ate || L;
    return L;
  }

  function atributos(h0) {
    const h = raizDe(h0);
    const poderes = deClasse(h);
    const deCar = ganhos(h).filter(g => g.mais);
    const v = {}, conta = {};
    const p = povos[h.povo];
    for (const a of ATR) {
      const todos = p?.id === 'humano' && h.mais.modo === 'todos';
      let povo = todos ? 1 : (p?.mais[a] || 0);
      if (p && !todos) for (const q of p.livre) if (h.mais['m' + q] === a) povo += q;
      let evo = 0;
      for (const e of evolucoes(h)) { const x = h.evol[e.id]; if (x && x.t === 'atr' && x.v === a) evo++; }
      const car = deCar.filter(g => g.a === a).length;
      let t = h.base[a] + povo + evo + car;
      if (h.classe === 'avatar' && h.nivel >= 12) t = Math.max(11, t);
      const mar = etapasMar(h) === 4 && h.mar.a === a ? Math.max(0, Math.min(1, teto(h, a) - t)) : 0; t += mar;
      const antes = t;
      for (const g of poderes) if (g.a === a) t = Math.max(t, Math.min(g.ate || (g.dentro ? teto(h, a) : 99), t + g.mais));
      v[a] = t; conta[a] = { base: h.base[a], povo, evo, car: car + mar, poder: t - antes };
    }
    return { v, conta };
  }

  /* Mãos Emprestadas, do Avatar: um poder nos níveis 4, 8 e 16, um por classe */
  const maosQ = n => n >= 16 ? 3 : n >= 8 ? 2 : n >= 4 ? 1 : 0;
  function maos(h) {
    if (h.classe !== 'avatar') return [];
    const ja = new Set(), l = (h.opcoes?.maos || []).map(x => C.maos.find(o => o.nome === x)).filter(o => o && o.n <= h.nivel && !ja.has(o.de) && ja.add(o.de));
    return l.slice(0, maosQ(h.nivel)).sort((a, b) => a.n - b.n);
  }
  const temMao = (h, nome) => maos(h).some(o => o.nome === nome), MARGEM = ['Arcanismo', 'História', 'Investigação', 'Religião'];
  /* ficha guardada com o nome antigo de uma magia abre com o de agora */
  const nomeNovo = Object.fromEntries(C.magias.filter(m => m.v).map(m => [m.v, m.nome]));
  function renova(h) {
    for (const x of [h, ...(h.outras || [])]) for (const k of ['truques', 'magias', 'grimorio']) if (Array.isArray(x[k])) x[k] = [...new Set(x[k].map(m => magias[m] ? m : nomeNovo[m] || m))];
    for (const v of [h, ...(h.outras || [])]) v.duasSub ??= null;
    h.dominio = { ...novo().dominio, ...h.dominio };
    if (h.opcoes?.marcas) h.opcoes.marcas = h.opcoes.marcas.map(m => m === 'Demolidor' ? 'Pela Parede' : m);
    return h;
  }
  /* Um fôlego só: Guerreiro com Paladino usa o Surto ou a Canalização entre dois descansos, nunca os dois */
  const umFolego = vs => vs.some(v => v.classe === 'guerreiro' && v.nivel >= 2) && vs.some(v => v.classe === 'paladino' && v.nivel >= 3);
  const semConcessoes = t => t
    .replace(/(?:Você (?:domina|usa) (?:armaduras?|armas) [^.]+|Armas marciais|Você também passa a usar armadura pesada|Domina Atuação e nunca parece perigoso: na primeira rodada, inimigos inteligentes só atacam você se não houver outro alvo)\. */g, x => x.startsWith('Domina Atuação') ? 'Na primeira rodada, inimigos inteligentes só atacam você se não houver outro alvo.' : '')
    .replace(/(?:Você ganha proficiência em|Proficiência em) [^.]+\. */gi, '')
    .replace(/(?:[A-ZÀ-Ú][\wÀ-ÿ]+ e [A-ZÀ-Ú][\wÀ-ÿ]+: proficiência nas duas, uma delas com <strong>PB dobrado<\/strong>)\. */g, '')
    .replace(/Você conjura com .+?\. (?:Conhece|Você conhece) [^.]+\. (?:No nível 1, só os truques\. )?/g, '')
    .replace(/Você conjura com .+?\. /g, '').replace(/Conhece (?:<em>Mãozinha<\/em>, mais )?\d+ truques[^.]+\. */g, '')
    .replace(/A sua <em>Mãozinha<\/em>/g, 'Sua <em>Mãozinha</em>');
  function habilidades(h, dom) {
    const out = [], fora = new Set(h.fora), vs = vistas(h), misto = vs.length > 1;
    const pe = (grupo, x) => { if (!fora.has(grupo + '|' + x.nome)) out.push({ grupo, ...x }); };
    for (const v of vs) { const c = cls[v.classe], n = v.nivel, gr = v.i ? v.i + 1 : ''; if (!c) continue;
      const hd = HERDA[c.id];
      const l = hd ? [...cls[hd[0]].feitos.filter(f => hd[1].includes(f.nome)), ...c.feitos] : c.feitos;
      for (const f of l.filter(f => f.n <= n && !(f.nome === 'Primeira Faísca' && n >= 5)).sort((a, b) => a.n - b.n)) {
        if (/^(Domínio|Patrono|Juramento)$/.test(f.nome)) continue;
        let x = f;
        if (f.nome === 'Estilo de Luta') x = estiloDe(v, f);
        if (f.nome === 'Ataque Extra' && c.id === 'paladino') x = { ...f, h: '<p>Você ataca <strong>' + (n >= 17 ? 'três' : 'duas') + ' vezes</strong> na ação de Ataque.</p>' };
        if (misto) { x = semRepetir(vs, v, x); if (!x) continue; x = { ...x, h: noTexto(v, x.h) }; }
        pe('classe' + gr, x);
        if (f.nome === 'Mãos Emprestadas') for (const o of maos(h)) pe('classe' + gr, { n: o.n, nome: o.nome, h: '<p><em>Do ' + o.de + '.</em> ' + esc(o.t) + '</p>' });
        if (/^Memória Muscular$|Estilo de Luta e/.test(f.nome) && v.estilo) pe('classe' + gr, { ...estiloDe(v, cls.guerreiro.feitos.find(q => q.nome === 'Estilo de Luta')), n: f.n });
      }
      const ca = caminho(v);
      for (const { s, n, em } of ca.ganhos) for (const f of s.poderes.filter(p => p.n === n)) {
        const outra = s !== ca.a, t = outra ? semConcessoes(f.h) : f.h;
        if (outra && !texto(t)) continue;
        pe((outra ? 'sub2-' : 'sub') + gr, ca.desvio || misto ? { ...f, n: em, h: misto ? noTexto(v, t) : t, ...(ca.desvio ? { deSub: s.nome } : {}) } : f);
      }
    }
    if (umFolego(vs)) { const v = vs.find(v => v.classe === 'paladino'); pe('classe' + (v.i ? v.i + 1 : ''), { nome: 'Um fôlego só', h: '<p>Entre dois descansos, use o <em>Surto de Ação</em> <strong>ou</strong> a <em>Canalização</em> do Paladino, nunca os dois. Descansou, mesmo que curto? Escolha de novo.</p>' }); }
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
    if (dom) pe('car', { nome: 'Domínio Pessoal, Grau ' + dom.g, h: dom.h });
    const mar = etapasMar(raizDe(h));
    if (mar) out.push({ grupo: 'meu', nome: mar === 4 ? 'Marinheiro e Capitão' : 'Marinheiro', h: '<ul>' + MAR.slice(0, mar).map((x, i) => '<li>' + (i === 1 && h.mar.posto ? x[2].replace('no seu posto', 'no ' + h.mar.posto) : x[2]) + '</li>').join('') + (mar === 4 ? '<li>Capitão: com você no Leme, a CA do barco sobe 1. Só um Capitão por barco.</li>' : '') + '</ul>' });
    for (const x of h.poderes) if (x.nome) out.push({ grupo: 'meu', nome: x.nome, h: '<p>' + esc(x.t || '') + '</p>' });
    return out;
  }
  /* o mesmo poder em duas classes vale um só, o melhor. Estilo de Luta e Especialização valem os dois */
  const golpesPor = v => { const n = v.nivel; return /^(guerreiro|paladino)$/.test(v.classe) ? n >= 25 && v.classe === 'guerreiro' ? 5 : n >= 20 && v.classe === 'guerreiro' ? 4 : n >= (v.classe === 'guerreiro' ? 11 : 17) ? 3 : n >= 5 ? 2 : 1 : v.classe === 'barbaro' ? n >= 19 ? 3 : n >= 5 ? 2 : 1 : v.classe === 'monge' ? n >= 17 ? 3 : n >= 5 ? 2 : 1 : v.classe === 'patrulheiro' ? n >= 5 ? 2 : 1 : 1; };
  const feitosDe = v => { const c = cls[v.classe], hd = HERDA[c.id]; return [...(hd ? cls[hd[0]].feitos.filter(f => hd[1].includes(f.nome)) : []), ...c.feitos].filter(f => f.n <= v.nivel); };
  function semRepetir(vs, v, f) {
    const melhor = (a, b, k) => k(b) > k(a) || k(b) === k(a) && b.i < a.i;
    if (/^Ataque Extra|^Terceiro Golpe$/.test(f.nome) && vs.some(o => o !== v && melhor(v, o, golpesPor))) {
      if (!/ e /.test(f.nome)) return null;
      return { ...f, nome: f.nome.replace('Ataque Extra e ', ''), h: f.h.replace(/Você ataca <strong>.*?<\/strong> na ação de Ataque\. ?/, '') };
    }
    if (/^(Conjuração|Estilo de Luta|Especialização|Ataque Extra|Terceiro Golpe)/.test(f.nome)) return f;
    return vs.some(o => o !== v && feitosDe(o).some(g => g.nome === f.nome) && melhor(v, o, q => q.nivel)) ? null : f;
  }
  function estiloDe(h, f) {
    if (!h.estilo) return f;
    const li = (f.h.match(/<li>.*?<\/li>/g) || []).find(l => texto(l).startsWith(h.estilo));
    return { n: 1, nome: 'Estilo de Luta: ' + h.estilo, h: '<p>' + (li ? texto(li).replace(/^[^:.]*[:.]\s*/, '') : '') + '</p>' };
  }

  function pericias(h, V, pb) {
    const c = cls[h.classe], tem = new Map(), vs = vistas(h), Ss = vs.map(regraSub), r = POVO_PER[h.povo] || {}, rep = [];
    const poe = (x, de) => { if (!x) return; if (tem.has(x)) rep.push(x); else tem.set(x, de); };
    antes[h.ante]?.per.forEach(x => poe(x, 'antecedente'));
    const troca = h.astral && povos[h.povo]?.tracos.find(t => t.nome === h.astral.sai);
    const tirou = troca ? texto(troca.h) : '';
    (r.tem || []).filter(x => !tirou.includes(x)).forEach(x => poe(x, 'povo'));
    if (r.um && !tirou.includes(r.um[0])) poe(h.perPovo, 'povo');
    if (h.astral?.como === 'Ficou') ['História', 'Intuição'].forEach(x => poe(x, 'povo'));
    if (h.astral?.como === 'Ficou de guarda') poe('Percepção', 'povo');
    if (String(h.marca) === '2' && h.povo.startsWith('animal')) poe('Intimidação', 'povo');
    Ss.forEach(S => (S.tem || []).forEach(x => poe(x, 'subclasse')));
    /* quem treinou para a classe nova ganha uma perícia da lista dela */
    for (const v of vs.slice(1)) if (v.per && !tem.has(v.per)) { const t = treino(h, v); if (!t.direto && t.lista.includes(v.per)) tem.set(v.per, 'treino'); }
    const fixas = new Map(tem);
    h.per.forEach(x => { if (!tem.has(x)) tem.set(x, 'classe'); });
    h.perLivres.forEach(x => { if (!tem.has(x)) tem.set(x, 'livre'); });
    const q = c ? { Duas: 2, Três: 3, Quatro: 4 }[c.pericias.split(/[ ,]/)[0]] || 2 : 0, lista = c ? listaPer(h.classe) : C.pericias.map(p => p.nome);
    const livres = (/^(Aprendizado|Aprendizado Duplo)$/.test(h.astral?.sai || '') ? 0 : r.livres || 0) + rep.length;
    let esp = Ss.reduce((s, S) => s + (S.esp || 0), 0);
    const dobraFixa = Ss.flatMap(S => S.dobra || []);
    for (const h of vs) { const n = h.nivel;
    if (/^(ladino|patrulheiro)$/.test(h.classe)) esp += n >= 6 ? 4 : 2;
    if (h.classe === 'bardo') esp += n >= 10 ? 4 : n >= 3 ? 2 : 0;
    if (h.classe === 'mago' && n >= 2) esp += 1;
    if (h.classe === 'avatar' && n >= 7) esp += 2; }
    const margem = temMao(h, 'Nota de Margem') ? MARGEM.filter(x => tem.has(x)) : null;
    if (margem?.length) esp += 1;
    const dobra = new Set([...h.esp.filter(x => tem.has(x)), ...dobraFixa]);
    const est = -(parseInt(String(armaduras[h.armadura]?.est || '').replace('−', '-')) || 0);
    const linhas = C.pericias.map(p => {
      const g = tem.has(p.nome) ? dobra.has(p.nome) ? 2 : 1 : 0;
      let b = mod(V[p.atr]) + pb * g;
      if (!g && (nivelEm(h, 'bardo') >= 2 || temMao(h, 'Pau para Toda Obra'))) b += Math.max(1, Math.floor(pb / 2));
      if (p.nome === 'Percepção' && V.sab < 8) b -= 3;
      const x = { ...p, grau: g, b, de: tem.get(p.nome) || '' };
      if (est && /^(Acrobacia|Atletismo|Furtividade|Prestidigitação)$/.test(p.nome)) x.com = b - est;
      return x;
    });
    return { linhas, fixas, q, lista, livres, esp, rep, dobraFixa, est, margem };
  }

  /* a classe nova dá armas, escudo e armadura leve e média; a pesada, só a de quem começou ou a da subclasse */
  const dominaArma = (h, a) => vistas(h).some(v => armaDa(v, a)), dominaArmadura = (h, a) => !a || !h.classe || vistas(h).some(v => armaduraDa(v, a));
  function armaDa(h, a) {
    const c = cls[h.classe], S = regraSub(h); if (!c) return false;
    const t = semAcento(c.armas), nm = semAcento(a.nome);
    if (S.marcial && a.marcial || (S.armas || []).includes(a.nome)) return true;
    if (!a.marcial && /simples/.test(t) || a.marcial && /marciais/.test(t)) return true;
    const raiz = x => x.replace(/s\b/g, '').replace(/ de /g, ' ').trim();
    return t.replace(/\.$/, '').split(/, | e /).map(raiz).some(x => x === raiz(nm) || x + ' curta' === raiz(nm) && x === 'foice');
  }
  function armaduraDa(h, a) {
    const c = cls[h.classe], S = regraSub(h); if (!c || !a) return true;
    const t = semAcento(c.armaduras);
    const car = Object.values(h.evol).map(x => x?.v);
    if (a.cat === 'escudo') return /escudo/.test(t) || !!S.escudo || car.includes('Proteção Moderada');
    if (/^todas/.test(t) && (!h.i || a.cat !== 'pesada')) return true;
    return { leve: /leves/.test(t) || car.includes('Proteção Leve'), media: /medias/.test(t) || !!S.media || car.includes('Proteção Moderada'),
      pesada: !!S.pesada || car.includes('Proteção Pesada') }[a.cat];
  }

  function magiaDe(h, V, pb) {
    const c = h.classe, n = h.nivel, T = cls[c]?.tabela?.[n - 1] || {}, S = regraSub(h);
    const i = x => parseInt(String(x).replace(/\D/g, '')) || 0;
    let k, m = null;
    /* Mente Unificada: Sabedoria ou Inteligência, a maior, nas duas classes. Foco Unificado: Inteligência no Paladino */
    const V0 = V, uneA = h.raiz && temInter(h, 'Geometria Sagrada') && V.int !== V.sab ? V.int > V.sab ? 'int' : 'sab' : '', une = p => uneA && /^(int|sab)$/.test(p) ? uneA : p;
    if (h.raiz) V = { ...V, int: V[une('int')], sab: V[une('sab')] };
    const foco = c === 'paladino' && h.raiz && temInter(h, 'Juramento Arcano') && V.int > V.car;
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
      case 'avatar': if (n >= 2) m = { atr: h.foco || 'int', lista: null, pm: i(T.pm), circ: i(T.circulo), truques: i(T.truques) + (temMao(h, 'Tomo') ? 3 : 0), magias: i(T.magias), rot: 'conhecidas', espacos: n >= 12 ? 2 : 0 }; break;
      case 'paladino': m = meio('car', 'Paladino', 0, mod(foco ? V.int : V.car) + (n >> 1), 'preparadas'); break;
      case 'patrulheiro': m = meio('sab', 'Patrulheiro', 0, mod(V.sab) + (n >> 1), 'conhecidas'); break;
      case 'artifice': m = meio('int', 'Artífice', faixa(n, [[1, 2], [10, 3], [14, 4], [22, 5]]), mod(V.int) + (n >> 1), 'preparadas'); break;
    }
    if (S.magia === 'cheio') m = { atr: 'car', lista: ['Andarilho'], pm: PM_CHEIO[n - 1], circ: i(cls.mago.tabela[n - 1].circulo), truques: faixa(n, [[1, 3], [10, 4], [20, 5]]), magias: Math.max(1, mod(V.car) + n), rot: 'conhecidas' };
    if (S.magia === 'meio') { k = h.sub === 'arquiteto' ? 'int' : 'sab'; m = meio(k, 'Andarilho', faixa(n, [[1, 2], [10, 3], [20, 4]]), mod(V[k]) + (n >> 1), 'conhecidas'); }
    if (S.magia === 'terco' && n >= 3) {
      /* Verso na Lâmina e Truque no Bolso: três magias no 3º nível, mais uma a cada três níveis. */
      m = { atr: 'int', lista: ['Mago e Feiticeiro'], pm: PM_TERCO[n - 1], circ: circuloTerco(n), truques: null, magias: null,
        aprende: { truques: 2, magias: 2 + Math.floor(n / 3), fixo: h.sub === 'trapaceiro-do-veu' ? 'Mãozinha' : '' }, rot: 'conhecidas' };
    }
    const ca = caminho(h), mao = ca.desvio && ca.b.id === 'trapaceiro-do-veu' && magias['Mãozinha'];
    if (!m && mao) m = { atr: 'int', lista: [], pm: 0, circ: 0, truques: 0, magias: 0, rot: 'conhecidas' };
    if (!m) return null;
    m.pm += h.extra.pm || 0;
    m.atr = une(m.atr); m.mod = mod(V0[m.atr]);
    const modCd = foco ? mod(V.int) : c === 'clerigo' && h.raiz && temInter(h, 'Fúria Majestosa') ? Math.max(m.mod, mod(V.con)) : m.mod;
    m.ataque = pb + m.mod; m.cd = 8 + pb + modCd + (h.extra.cd || 0);
    m.custo = CUSTO;
    /* magias que a subclasse sempre deixa prontas */
    m.sempre = [];
    const sb = sub(h);
    if (sb?.magias && c === 'clerigo') for (const [q, l] of sb.magias) if (q <= n) m.sempre.push(...l.map(x => x.replace(/[ .]+$/, '')));
    m.mais = c === 'bruxo' && sb?.magias ? sb.magias.flatMap(x => x[1]).map(x => x.replace(/[ .]+$/, '')) : [];
    if (ca.desvio) {
      m.subEmUso = sb.nome; m.soSub = !!S.magia;
      m.magiasSub = Object.fromEntries([...m.sempre, ...m.mais.filter(x => !m.lista?.some(l => C.listas[l]?.[magias[x]?.c]?.includes(x)))].map(x => [x, sb.nome]));
      const livres = [...(mao ? [['Mãozinha', ca.b.nome]] : [])];
      const ceifar = escolhas(h).find(e => e.k === 'ceifar')?.tem[0];
      if (ceifar) livres.push([ceifar, cls.clerigo.subs.find(s => s.id === 'dominio-da-morte').nome]);
      for (const [x, nome] of livres) { if (!m.sempre.includes(x)) m.sempre.push(x); m.magiasSub[x] = nome; }
      for (const { s, n } of ca.ganhos) for (const p of s.poderes.filter(p => p.n === n)) {
        for (const [, nome] of p.h.matchAll(/<em>([^<]+)<\/em> está sempre preparada/g)) if (magias[nome]) {
          if (!m.sempre.includes(nome)) m.sempre.push(nome);
          m.magiasSub[nome] = s.nome;
        }
      }
    }
    return m;
  }
  /* a conjuração de todas as classes: some os níveis para os PM; as magias de cada uma, pelo nível dela */
  function conjura(h, V, pb) {
    const l = vistas(h).map(v => { const m = magiaDe(v, V, pb); return m && Object.assign(m, { h: v, nome: cls[v.classe].nome, k: v.k }); }).filter(Boolean);
    if (l.length < 2) return l[0] || null;
    const mais = h.extra.pm || 0, dePm = l.filter(m => m.pm > mais || m.circ && !m.espacos), pacto = l.find(m => m.espacos);
    let pm = dePm[0]?.pm || mais, paga = Math.max(0, ...dePm.map(m => m.circ)), efetivo = 0;
    if (dePm.length > 1) {
      for (const { h: v } of dePm) { const g = regraSub(v).magia; efetivo += g === 'terco' ? Math.floor(v.nivel / 3) : g === 'meio' || /^(paladino|patrulheiro|artifice)$/.test(v.classe) ? v.nivel >> 1 : v.nivel; }
      efetivo = Math.min(25, efetivo); pm = PM_CHEIO[efetivo - 1] + mais; paga = parseInt(cls.mago.tabela[efetivo - 1].circulo);
    }
    return { ...l[0], varias: l, pm, circ: Math.max(paga, ...l.map(m => m.circ)), paga, efetivo, espacos: pacto?.espacos || 0, pacto, sempre: l.flatMap(m => m.sempre) };
  }
  /* Nomes que o herói pode escolher neste círculo. */
  function opcoesMagia(m, circ) {
    const s = new Set();
    for (const l of m.lista || Object.keys(C.listas)) (C.listas[l]?.[circ] || []).forEach(x => s.add(x));
    m.mais.forEach(x => { if (magias[x]?.c === circ) s.add(x); });
    return [...s].filter(x => magias[x]).sort((a, b) => a.localeCompare(b, 'pt'));
  }

  function calc(h) {
    const n = h.nivel, pb = pbDe(n), c = cls[h.classe], p = povos[h.povo], vs = vistas(h), Ss = vs.map(regraSub), misto = vs.length > 1;
    const de = k => vs.find(v => v.classe === k), nv = k => de(k)?.nivel || 0, daSub = (k, m) => vs.some(v => temSub(v, k, m));
    const { v: V, conta } = atributos(h), M = Object.fromEntries(ATR.map(a => [a, mod(V[a])]));
    const car = evolucoes(h).map(e => h.evol[e.id]).filter(x => x?.t === 'car').map(x => x.v);
    const traco = t => p?.tracos.some(x => x.nome === t) && h.astral?.sai !== t;
    const Tde = v => cls[v.classe]?.tabela?.[v.nivel - 1] || {}, Tm = de('monge') ? Tde(de('monge')) : {}, x = h.extra;
    const dom = dominio(h, M, pb);
    const r = { n, pb, V, M, conta, classe: c, povo: p, sub: sub(h), ante: antes[h.ante], avisos: [], misto };
    r.classes = vs.map(v => ({ classe: cls[v.classe], sub: sub(v), n: v.nivel, k: v.k, id: v.classe, estilo: v.estilo, dado: cls[v.classe] ? +cls[v.classe].dado.slice(1) : 0 }));

    const caminhos = vs.map(caminho);
    r.classes.forEach((q, i) => { const a = caminhos[i]; if (a.desvio) q.duasSub = { sub: a.b, nivel: a.desvio, historia: vs[i].duasSub.historia || '', pendente: a.passos.some(p => !p.escolha) }; });
    const alto = r.classes.map((q, i) => ({ ...q, i })).sort((a, b) => b.n - a.n), junta = l => l.join(', ').replace(/, ([^,]*)$/, ' e $1');
    r.titulo = misto ? junta(alto.map(q => q.classe.nome + ' ' + q.n)) : c?.nome || '';
    r.subNome = misto ? junta(alto.flatMap(q => [q.sub?.nome, q.duasSub?.sub.nome]).filter(Boolean)) : junta([r.sub?.nome, r.classes[0].duasSub?.sub.nome].filter(Boolean));

    /* vida */
    const dado = c ? +c.dado.slice(1) : 0;
    r.dado = dado;
    if (dado) {
      let pv = Math.max(1, dado + M.con) + r.classes.reduce((s, q, i) => s + (q.n - (i ? 0 : 1)) * Math.max(1, q.dado / 2 + 1 + M.con), 0);
      if (h.classe === 'avatar' && n >= 12) pv -= 12;
      if (daSub('sangue-de-dragao', 3)) pv += nv('feiticeiro');
      if (car.includes('Robusto')) pv += n;
      r.pv = Math.max(1, pv + (x.pv || 0));
      if (dom?.pacto?.[0] === 'Parasita Vital') r.pv -= Math.floor(r.pv / 10);
    }
    /* defesa */
    const arm = armaduras[h.armadura], esc = h.escudo ? Math.ceil(pb / 2) : 0, cas = traco('Carapaça');
    const harm = h.classe === 'avatar' && ATR.every(a => V[a] >= 9), foco = M[h.foco] || 0;
    const base = V.des < 4 ? 7 + M.des : 7 + pb + M.des, estilos = new Set(vs.filter(v => v.estilo && v.nivel >= (ESTILO_NIVEL[v.classe] || 99)).map(v => v.estilo));
    let ops;
    if (cas) ops = [['Carapaça', 16, 1]];
    else if (arm) ops = [[arm.nome, +arm.base + pb + (arm.cat === 'leve' ? M.des : arm.cat === 'media' ? Math.min(2, M.des) : 0) + (estilos.has('Defesa') ? 1 : 0), 1]];
    else {
      ops = [['Sem armadura', base, 1]];
      if (nv('barbaro')) ops.push(['Defesa sem Armadura', base + M.con, 1]);
      if (nv('monge')) ops.push(['Defesa Desarmada', base + M.sab, 0]);
      if (harm && h.foco) ops.push(['Mente Unificada', 8 + pb + M.des + foco, 1]);
      if (daSub('receptaculo')) ops.push(['Carne de Antimatéria', 8 + pb + M.con, 1]);
      if (daSub('sangue-de-dragao', 3)) ops.push(['Escama', 9 + pb + M.des, 1]);
      if (traco('Escamas')) ops.push(['Escamas', 12 + M.des, 1]);
      if (car.includes('Couro Dracônico')) ops.push(['Couro Dracônico', 13 + M.des, 1]);
    }
    if (!cas && arm?.cat !== 'pesada' && temInter(h, 'Geometria Sagrada')) ops.push(['Defesa Euclidiana', base + Math.max(M.int, M.sab), 1]);
    const melhor = ops.map(([a, b, e]) => [a, b + (e ? esc : 0)]).sort((a, b) => b[1] - a[1])[0];
    r.ca = melhor[1] + (x.ca || 0); r.caDe = melhor[0] + (h.escudo ? ' e escudo' : '');
    if (cas && h.armadura) r.avisos.push('Tortuga não veste armadura. A CA dele é a do casco.');
    if (arm && !dominaArmadura(h, arm)) r.avisos.push((misto ? 'Nenhuma das suas classes domina ' : 'Sua classe não domina ') + arm.nome + ': Desvantagem em ataques, testes de Força e Destreza, e nada de magia.');
    if (h.escudo && !dominaArmadura(h, { cat: 'escudo' })) r.avisos.push(misto ? 'Nenhuma das suas classes domina escudos.' : 'Sua classe não domina escudos.');
    if (nv('barbaro') && arm?.cat === 'pesada') r.avisos.push('A Fúria não funciona de armadura pesada.');
    if (nv('druida') && arm && METAL.test(arm.nome)) r.avisos.push('Druida nunca usa metal: troque ' + arm.nome + ' por Couro ou Gibão de peles.');

    /* iniciativa */
    const subAtiva = vs.flatMap((v, i) => caminhos[i].desvio ? [caminhos[i].a, caminhos[i].b].map(q => ({ id: q.id, nome: q.nome, ...SUB[v.classe + '/' + q.id] })).filter(q => temSub(v, q.id, q.n)) : []);
    r.iniSub = subAtiva.filter(S => S.ini && M[S.ini]).map(S => ({ nome: S.nome, bonus: M[S.ini] }));
    r.ini = M.des + Ss.reduce((s, S, i) => s + (S.ini && !caminhos[i].desvio ? M[S.ini] : 0), 0) + (traco('Prontidão') ? pb : 0) + (x.ini || 0);
    r.per = pericias(h, V, pb);
    r.passiva = 10 + r.per.linhas.find(q => q.nome === 'Percepção').b;

    /* resistências */
    const res = new Set(c ? ATR.filter(a => new RegExp(NOME[a]).test(c.res.split('Se a')[0])) : []);
    if (h.classe === 'andarilho-do-vazio') { res.clear(); res.add('con'); const a = r.sub?.ancora; if (a && a !== 'con') res.add(a); else if (h.resEsc) res.add(h.resEsc[0] || h.resEsc); }
    if (h.classe === 'avatar') (Array.isArray(h.resEsc) ? h.resEsc : []).slice(0, 2).forEach(a => res.add(a));
    if (nv('monge') >= 14) ATR.forEach(a => res.add(a));
    if (nv('ladino') >= 15) res.add('sab');
    if (nv('druida') >= 25) res.add('con');
    h.resExtra.forEach(a => res.add(a));
    for (const g of ganhos(h)) if (g.nome === 'Resiliente' && g.a) res.add(g.a);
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
    if (arm?.cat !== 'pesada') d += nv('barbaro') >= 13 ? 6 : nv('barbaro') >= 5 ? 3 : 0;
    if (nv('monge') && !arm && !h.escudo) d += parseFloat(String(Tm['sem-armadura'] || '').replace(/[^\d,]/g, '').replace(',', '.')) || 0;
    if (car.includes('Mobilidade')) d += 1.5;
    if (nv('bruxo') >= 23 && h.opcoes?.assimilacao?.[0] === 'Passo do Vazio') d += 3;
    if (temInter(h, 'Caçador Impecável')) d += 3;
    if (h.povo === 'pristino-do-ar' && car.includes('Convergência Elemental')) d += 3;
    if (arm && +arm.forca && V.for < +arm.forca) { d -= 3; r.avisos.push(arm.nome + ' pede Força ' + arm.forca + ': você anda 3 m a menos.'); }
    if (V.for < 4) d -= 3;
    if (passou > 0) { d -= passou < 4 ? 3 : 6; r.avisos.push('Carga acima do limite: você anda ' + (passou < 4 ? '3' : '6') + ' m a menos.'); }
    r.desl = numero(Math.max(0, d + (x.desl || 0))) + ' m';
    if (dom?.pacto?.[0] === 'Raízes da Alma') { r.deslDentro = r.desl; r.desl = numero(Math.max(0, d + (x.desl || 0) - 3)) + ' m'; }
    const nado = p?.desl.match(/e ([\d,]+) metros de (natação|escalada)/);
    r.desl2 = nado ? (nado[2] === 'natação' ? 'nada ' : 'escala ') + nado[1] + ' m' : traco('Asas') ? 'voa' : '';

    /* ataques */
    r.ataques = [];
    const melhorDe = l => l.reduce((a, b) => M[b] > M[a] ? b : a);
    const monge = nv('monge') > 0 && !h.escudo && (!arm || arm.cat === 'leve' && temInter(h, 'Caçador Impecável'));
    const lados = s => { const m = String(s).match(/(\d+)d(\d+)/); return m ? m[1] * m[2] : 0; };
    const dm = estilos.has('Ataque Desarmado') && lados(Tm['artes-marciais']) < 8 ? '1d8' : Tm['artes-marciais'];
    const soma = (dd, b) => dd + (b ? (b < 0 ? ' − ' + -b : ' + ' + b) : '');
    const golpe = (nome, dd, tipo, ats, o = {}) => {
      const atrs = (l, S) => [...l, ...(S.corpo && !o.dist ? [S.corpo] : []), ...(S.arma && !o.nat ? [S.arma] : [])];
      for (const [i, S] of Ss.entries()) if (!caminhos[i].desvio) ats = atrs(ats, S);
      const linha = (ats, emUso) => {
      const a = melhorDe(ats);
      let at = M[a] + (o.dom === false ? 0 : pb) + (x.ataque || 0), b = M[a];
      if (harm && h.foco && !o.dist && !o.nat) b += foco;
      if (o.dist && estilos.has('Arqueria')) at += 2;
      if (estilos.has('Duelo') && !o.dist && !o.nat && !o.duas) b += 2;
      if (o.fixo) b = 0;
      r.ataques.push({ nome, atr: a, ataque: at, dano: soma(dd, b) + (o.vers ? ' (' + soma(o.vers, b) + ' com duas mãos)' : ''), tipo, prop: o.prop || '', q: o.q, dom: o.dom !== false, ligado: !!o.ligado, ...(emUso ? { emUso } : {}) });
      };
      linha(ats, o.emUso);
      for (const S of subAtiva) { const l = atrs(ats, S); if (melhorDe(l) !== melhorDe(ats)) linha(l, [o.emUso, S.nome].filter(Boolean).join(' e ')); }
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
    /* Especialista em Briga: o soco sobe um passo (Artes Marciais não muda) e a arma improvisada causa 1d8 */
    const nat = NATURAL[h.povo], briga = car.includes('Especialista em Briga');
    if (monge) golpe('Golpe desarmado', nat && lados(nat[1]) > lados(dm) ? nat[1] : dm, nat ? 'Concussão ou ' + nat[2] : 'Concussão', ['for', 'des'], { nat: 1, prop: 'Também como Ação Bônus' });
    else if (daSub('eco-de-drop', 3)) golpe('Golpe desarmado', nat && lados(nat[1]) > 8 ? nat[1] : '1d8', nat ? 'Concussão ou ' + nat[2] : 'Concussão', ['for', 'des'], { prop: 'Também como Ação Bônus' });
    else if (nat) golpe(nat[0], nat[1], nat[2], nat[3], { nat: 1, prop: 'Desarmado' });
    else if (estilos.has('Ataque Desarmado')) golpe('Soco', briga ? '1d8' : '1d6', 'Concussão', ['for'], { nat: 1, vers: h.escudo || briga ? '' : '1d8' });
    else if (briga) golpe('Soco', '1d4', 'Concussão', ['for'], { nat: 1 });
    else r.ataques.push({ nome: 'Desarmado', atr: 'for', ataque: M.for + pb, dano: String(Math.max(0, 1 + M.for)), tipo: 'Concussão', prop: '', dom: true });

    if (briga) golpe('Arma improvisada', '1d8', 'Concussão', ['for'], { prop: 'Tirou 8? Ela quebra: +' + pb });

    /* Espírito do Exílio: a segunda linha do soco, só com o espírito ativo */
    /* O Bicho Sobe: o dado cresce com o nível de Bárbaro. A ficha não guarda o bônus de arma mágica: quem tem uma soma à mão (Alma de Bicho) */
    if (daSub('caminho-da-fera', 3)) {
      const n = nv('barbaro'), forte = n >= 17 ? '2d6' : n >= 11 ? '1d10' : '1d8', emUso = subAtiva.find(S => S.id === 'caminho-da-fera')?.nome;
      for (const [nome, dd, tipo, prop] of [['Garras', n >= 5 ? '1d8' : '1d6', 'Cortante', 'Em Fúria. Só com elas: +1 ataque'], ['Mandíbula', forte, 'Perfurante', 'Em Fúria. Pode curar você'], ['Cauda', forte, 'Perfurante', 'Em Fúria. Alcance 3 m']]) golpe(nome, dd, tipo, ['for'], { nat: 1, prop, ligado: 1, emUso });
    }
    if (monge && daSub('punho-das-cinzas', 3)) golpe('Golpe com o espírito', nat && lados(nat[1]) > lados(dm) ? nat[1] : dm, (h.opcoes?.elemento?.[0] || 'Seu elemento') + ' ou Concussão', ['for', 'des', 'sab'], { nat: 1, prop: 'Espírito ativo, 3 m', ligado: 1, emUso: subAtiva.find(S => S.id === 'punho-das-cinzas')?.nome });

    r.magia = conjura(h, V, pb);
    r.dominio = dom;
    r.poderes = habilidades(h, r.dominio);
    /* o que cada classe vê: o nível, a subclasse, a magia e os poderes dela */
    const partes = vs.map(v => { const g = v.i ? v.i + 1 : ''; return { v, T: Tde(v), r: !misto ? r : { ...r, sub: sub(v), magia: r.magia?.varias ? r.magia.varias.find(m => m.h.classe === v.classe) || null : r.magia?.h.classe === v.classe ? r.magia : null, poderes: r.poderes.filter(q => q.grupo === 'classe' + g || q.grupo === 'sub' + g || q.grupo === 'sub2-' + g || !v.i && /^(povo|car|meu)$/.test(q.grupo)) } }; });
    r.usos = partes.flatMap(q => usos(q.v, q.r, q.T));
    if (r.dominio) r.usos.push({ nome: 'Domínio Pessoal', q: r.dominio.usos, volta: 'descanso longo' });
    /* reservas que se anotam com número */
    r.reservas = [];
    const poe = (nome, q, volta) => { if (q > 0) r.reservas.push({ nome, q, volta }); };
    if (r.magia) poe('PM', r.magia.pm, 'descanso longo');
    if (nv('monge')) poe('Ki', parseInt(Tm.ki) || 0, 'descanso curto');
    if (nv('feiticeiro') >= 2) poe('Feitiçaria', nv('feiticeiro'), 'descanso longo');
    if (h.classe === 'avatar' && n >= 2) poe('Adaptação', n, 'descanso curto');
    if (nv('paladino')) poe('Cura pelas Mãos', 5 * nv('paladino'), 'descanso longo');
    const vz = de('andarilho-do-vazio'), sv = vz && sub(vz);
    if (sv) {
      const a = V[sv.ancora];
      r.vazio = { seguro: Math.max(1, vz.nivel >> 1) + Math.max(0, mod(a)), critico: a, dano: Tde(vz).instabilidade, cd: 8 + pb + mod(a), n: vz.nivel };
      for (const q of partes) q.r.vazio = r.vazio;
    }
    /* fraquezas: vale a pior de cada atributo e as de cima */
    r.fraquezas = C.fraquezas.filter(f => V[f.atr] < f.menor);
    r.ouroMax = 35;
    /* a coluna do antecedente mistura ferramenta e idioma */
    const fa = r.ante?.fer || '', eFer = /^(Ferramentas|Kit|Instrumento)/.test(fa);
    const S = Ss[0];
    r.usa = c ? { armaduras: [c.armaduras.toLowerCase(), S.media && 'médias', S.pesada && 'pesadas', S.escudo && 'escudos'].filter(Boolean).join(', '),
      armas: [c.armas.toLowerCase(), S.marcial && 'marciais', ...(S.armas || []).map(x => x.toLowerCase())].filter(Boolean).join(', ') } : null;
    if (misto) {
      const l = [['leve', 'leves'], ['media', 'médias'], ['pesada', 'pesadas'], ['escudo', 'escudos']].filter(([k]) => dominaArmadura(h, { cat: k })).map(x => x[1]), w = vs.map(v => cls[v.classe].armas.toLowerCase()), marcial = w.some(x => /marciais/.test(x)) || Ss.some(S => S.marcial);
      r.usa = { armaduras: (l.join(', ') || 'nenhuma') + (nv('druida') && l.length ? ', sem metal' : ''), armas: marcial && w.some(x => /simples/.test(x)) ? 'simples e marciais' : [...new Set([...w.flatMap(x => x.split(/, | e /)), ...(marcial ? ['marciais'] : []), ...Ss.flatMap(S => (S.armas || []).map(y => y.toLowerCase()))])].join(', ') };
    }
    r.idiomas = [h.idiomas || (p ? p.idi : 'Comum'), eFer ? '' : fa.toLowerCase().startsWith('idioma') ? 'mais um à sua escolha' : fa].filter(Boolean).join(', ');
    r.ferramentas = [eFer ? fa : '', c?.ferramentas, h.ferramentas || POVO_FER[h.povo], etapasMar(h) && !/navegador/i.test([eFer ? fa : '', c?.ferramentas, h.ferramentas].join()) ? 'ferramentas de navegador' : ''].filter(Boolean).join('; ');
    const R1 = (misto ? alto.map(q => partes[q.i]) : partes).map(q => recursos(q.v, q.r, q.T));
    r.recursos = misto ? { principal: R1.flatMap(q => q.principal), usos: R1.flatMap(q => q.usos), aliados: R1.flatMap(q => q.aliados), escolhas: R1.flatMap(q => q.escolhas), vale: R1.some(q => q.vale) || R1.reduce((s, q) => s + q.usos.length, 0) > 2 } : R1[0];
    if (r.recursos) { const k = etapasMar(h), u = r.recursos.usos, tinha = u.length; if (k > 1) u.push({ nome: 'Meu posto' + (h.mar.posto ? ': ' + h.mar.posto : ''), q: 1, volta: 'por batalha no mar' }); if (k > 2) u.push({ nome: 'Mão firme', q: 1, volta: 'por viagem' }); if (k > 3) u.push({ nome: 'Já vi pior', q: 1, volta: 'por viagem' }); if (u.length > tinha && u.length > 2) r.recursos.vale = true; }
    if (umFolego(vs)) { for (const u of r.recursos.usos) if (u.nome === 'Canalização') u.t = 'ou o Surto'; for (const o of r.recursos.principal) if (o.id === 'surto') o.como += ' Entre dois descansos, use o Surto ou a Canalização, nunca os dois.'; }
    if (nv('ladino') && nv('patrulheiro')) for (const o of r.recursos.principal) { if (o.id === 'furtivo') o.como += ' No mesmo turno, use o Furtivo ou a Presa.'; if (o.id === 'presa') o.como = o.como.replace('some o dado.', 'some o dado, se não usou o Furtivo.'); }
    r.opcoes = [...vs.flatMap(escolhas), ...(r.dominio?.op || [])];
    conferir(h, r);
    return r;
  }

  /* ---------- recursos: o que cada classe e subclasse gasta, marca e põe na mesa ---------- */
  /* linhas "No que gasta": [nível, custo, nome, o que faz] */
  const GASTA = {
    monge: [[2, 1, 'Rajada de Golpes', 'Depois de atacar, dois golpes desarmados como Ação Bônus.'], [2, 1, 'Defesa Paciente', 'Ação Bônus: Esquivar.'], [2, 1, 'Passo do Vento', 'Ação Bônus: Correr ou Desengajar. O salto dobra.'], [3, 1, 'Apanhar Projétil', 'Pegou o projétil no ar? Devolva: ataque a até 18 m.'], [5, 1, 'Ataque Atordoante', 'Ao acertar, uma vez por turno: testa Constituição ou fica Atordoado.'], [14, 2, 'Alma de Diamante', 'Role de novo uma resistência que falhou, uma vez por rodada.'], [25, 10, 'Nirvana', 'Ação Bônus, 1 minuto. Uma vez por descanso longo.']],
    'punho-das-cinzas': [[3, 1, 'Espírito do Exílio', 'Ação Bônus: 10 minutos com o espírito. Inimigos a até 3 m sofrem 2 dados do seu elemento. Destreza: metade.'], [14, 5, 'Todos os Banidos', 'Ação Bônus, espírito ativo: +2 na CA e um golpe a mais, por 10 minutos.']],
    'passo-da-sombra': [[3, 2, 'Artes de Sombra', 'Noite de Bolso, Pé de Gato, Shhh! ou Olho de Gato, sem PM.']],
    'sonho-acordado': [[10, 2, 'Bocejo', 'Ação Bônus: até 3 criaturas a até 9 m testam Sabedoria.'], [14, 2, 'O Sonho Luta por Mim', 'Anule a Desvantagem de uma rolagem sua.']],
    'quatro-espiritos': [[3, 1, 'Golpe dos Espíritos', 'Ao acertar: um dado de Artes Marciais a mais e o efeito do espírito.'], [10, 3, 'Voz Alta', 'Ação: cone de 9 m ou esfera de 6 m, 5 dados de Artes Marciais.']],
    'mao-que-devolve': [[3, 1, 'Duas Mãos', 'Cure um dado de Artes Marciais + Sabedoria.'], [3, 1, 'Mão que tira', 'Ao acertar, uma vez por turno: esse mesmo tanto, Necrótico.'], [14, 5, 'Ainda Não', 'Ação: devolva alguém morto há até 24 horas. Uma vez por descanso longo.']],
    avatar: [[2, 1, 'Cura', 'Ação Bônus: 1d8 + Foco em você.'], [2, 1, 'Ajuste', 'Reação: falhou em ataque ou resistência? Some 1d4.']],
    'eco-de-arthur': [[14, 3, 'A Espada Lembra', 'Ao acertar: +3d8 Radiante, e aliados a até 9 m andam 3 m.']],
    'eco-de-galdalf': [[14, 2, 'Rosnado', 'Ação Bônus: inimigos a até 9 m testam Sabedoria, ou só atacam você.']],
    feiticeiro: [[2, 1, 'Fonte de Magia', 'Ação Bônus: 1 ponto vira 1 PM. Ou 2 PM viram 1 ponto.']],
    'sangue-de-dragao': [[6, 1, 'Afinidade', 'Resistência ao seu tipo por 1 hora.'], [18, 5, 'Presença', 'Ação, 1 minuto: inimigos a até 18 m testam Sabedoria.']],
    'magia-quebrada': [[6, 1, 'Dobrar a Sorte', 'Antes de um d20 a até 18 m: Vantagem ou Desvantagem.']],
    'berco-de-sombra': [[6, 3, 'Cão de Breu', 'Ação Bônus: a fera de sombra persegue um inimigo.'], [18, 6, 'Forma de Breu', 'Ação Bônus, 1 minuto: Resistência a tudo, menos Força e Radiante.']],
    'voz-adiantada': [[3, 1, 'Eco', 'O alvo sofre 1d8 + Carisma de novo no seu próximo turno (2d8 no nível 11).'], [6, 1, 'Já Ouvi Isso', 'Reação: a resistência de um aliado sai com Vantagem.'], [14, 3, 'Duas de Mim', 'Ação Bônus: um eco seu fica no lugar, por 1 minuto.']],
    'bruxa-da-ganancia': [[1, '1 a 3', 'Toque Avarento', 'Ao causar dano: um dado Necrótico por Crédito. Com 2 ou mais, +1 na CA.'], [6, 1, 'Manto Avarento', 'Ação Bônus: Resistência a Concussão, Perfurante ou Cortante.'], [6, 5, 'Manto Avarento', 'Reação: reduza um golpe em 2 × seu nível de Bruxo.'], [10, 3, 'Tributo por Poder', 'Recupere 1 Espaço de Pacto. Uma vez por descanso longo.']],
    'bruxa-da-ira': [[1, '1 ou mais', 'Brasa na Língua', 'Ao causar dano, uma vez por turno: +1d6 de Fogo por Brasa.']],
    'andarilho-do-vazio': [[15, 4, 'Anular a Existência', 'Reação: o dano de um golpe vira 0.']],
    'tita-do-vacuo': [[1, '1 a PB', 'Punho de Evento', 'Ao acertar: +1d8 e metade do seu nível, de Vazio. Cada ponto a mais, +1d8.'], [6, 2, 'Quebrar a Casca', 'Ao acertar: a CA do alvo cai em PB.'], [14, 6, 'Colapso Gravitacional', 'Ação: 6d12 de Vazio a até 6 m. Força, metade.']],
    fantasma: [[1, 1, 'Cadeia de Portais', 'Um ataque a mais, contra um inimigo no alcance que você ainda não atacou.'], [3, 2, 'Cintilação Defensiva', 'Reação: metade do dano, e você se teleporta 4,5 m.'], [6, 1, 'Troca Equivalente', 'Ação Bônus: troque de lugar com alguém. Destreza evita.'], [14, 4, 'O Fim dos Tempos', 'No início do turno: o tempo para até o fim dele.']],
    receptaculo: [[1, 1, 'Carne de Antimatéria', 'Reação: reduza o dano em 1d12 + Constituição.']],
    arquiteto: [[1, 1, 'Rasura', 'Ao acertar, uma vez por turno: o alvo tira 1d4 do próximo ataque, teste ou resistência.'], [3, 2, 'Embargo', 'Reação: teste Arcanismo para calar uma magia.'], [6, 2, 'Prumo Torto', 'Ação Bônus: o alvo testa Inteligência ou fica sob Relógio Atrasado.'], [10, 4, 'Marco de Obra', 'Ação: marque o lugar e volte com uma Ação Bônus.'], [14, 5, 'Ordem de Demolição', 'Ação Bônus: o alvo testa Inteligência ou fica Vulnerável a Vazio.']],
    profeta: [[3, 1, 'Convergência do Destino', 'Reação, ao acertar corpo a corpo: solte junto um truque no mesmo alvo.'], [6, 2, 'Dança da Presciência', 'Ação Bônus: Esquivar.'], [14, 5, 'A Revelação Final', 'Ação, 1 minuto: Vantagem em tudo o que rolar.']],
    'soberano-do-nada': [[6, 'círculo + 1', 'Canalização Direta', 'Conjure sem gastar PM, do 1º ao 5º círculo.']],
  };
  const EVOL_AV = [[6, 'Mente de Mercúrio', 1, 'Reação: some PB a Percepção ou Intuição, ou encerre Amedrontado ou Enfeitiçado.'], [6, 'Fluxo Cinético', 1, 'Ação Bônus: Correr ou Desengajar, e o salto dobra.'], [9, 'Negação da Falha', 2, 'Role de novo uma resistência que falhou.'], [9, 'Pele Adaptativa', 1, 'Reação: Resistência ao dano de Ácido, Frio, Fogo, Elétrico ou Trovão que veio.'], [10, 'Reciclagem Mística', 'até o círculo', 'Ao conjurar com PM: cure 1d6 por ponto em alguém a até 9 m.'], [10, 'Lâmina da Entropia', 3, 'Ao acertar com arma: +2d6 Necrótico, e o alvo não se cura.'], [11, 'Recusa à Morte', 4, 'Reação, ao cair a 0 PV: fique com 1 PV.'], [11, 'Purificação Instantânea', 2, 'Ação Bônus: encerre doença ou veneno e ganhe seu nível em PV temporários.']];
  /* tabelas de escolha que já estão no texto do livro */
  const linhasDe = (cl, nome, sb) => { const c = cls[cl], l = sb ? c.subs.find(s => s.id === sb).poderes : c.feitos, t = l.find(f => f.nome === nome)?.h || ''; return [...t.matchAll(/<tr>(.*?)<\/tr>/gs)].map(m => [...m[1].matchAll(/<td>(.*?)<\/td>/gs)].map(x => texto(x[1]))).filter(x => x.length); };
  let menus;
  const menuDe = k => (menus ||= {
    manobras: linhasDe('guerreiro', 'Maestria', 'mestre-das-manobras').map(l => ({ nome: l[0], t: l[1] })),
    metamagia: linhasDe('feiticeiro', 'Metamagia').map(l => ({ nome: l[0], custo: l[1], t: l[2], n: /nível (\d+) em diante/.test(l[2]) ? +RegExp.$1 : 1 })),
    infusoes: [...linhasDe('artifice', 'Infusões').filter(l => isNaN(l[0])).map(l => ({ nome: l[0], n: +l[1], t: l[2] })), ...(C.infusoesMais || []).map(l => ({ nome: l[0], n: +l[1], t: l[3] }))],
    invocacoes: (C.invocacoes || []).map(l => ({ nome: l[0], pede: l[1] === '—' ? '' : l[1], n: +(l[1].match(/nível (\d+)/)?.[1] || 1), t: l[2] })),
    marcas: linhasDe('andarilho-do-vazio', 'Marcas do Vazio').map(l => ({ nome: l[1], de: l[0], t: l[2] })),
    elemento: linhasDe('monge', 'Espírito do Exílio', 'punho-das-cinzas').map(l => ({ nome: l[0], t: l[1] + '. ' + l[2] })),
    assimilacao: linhasDe('bruxo', 'Assimilação de Patrono').map(l => ({ nome: l[0], t: l[1] })),
    dadiva: [...(cls.bruxo.feitos.find(f => f.nome === 'Dádiva do Pacto')?.h || '').matchAll(/<li><strong>(.*?)\.<\/strong>(.*?)<\/li>/gs)].map(m => ({ nome: m[1], t: texto(m[2]).trim() })),
  })[k];
  /* o que a pessoa escolhe em listas: [chave, título, quantas, opções, ideias para quem não sabe] */
  function escolhas(h) {
    const n = h.nivel, l = [], T = cls[h.classe]?.tabela?.[n - 1] || {};
    const pe = (k, nome, q, ops, boas, dica) => { if (q > 0 && ops.length) l.push({ k, nome, q, ops, boas, dica, tem: (h.opcoes?.[k] || []).filter(x => ops.some(o => o.nome === x)).slice(0, caminho(h).desvio ? q : undefined) }); };
    if (temSub(h, 'mestre-das-manobras', 3)) pe('manobras', 'Manobras', 3 + 2 * [6, 10, 14].filter(n => temSub(h, 'mestre-das-manobras', n)).length, menuDe('manobras'), ['Rasteira', 'Aparar', 'Mira Fria', 'Abrir a Guarda', 'Contragolpe'], 'Golpes que gastam um Dado de Superioridade.');
    if (temSub(h, 'punho-das-cinzas', 3)) pe('elemento', 'Elemento do espírito', 1, menuDe('elemento'), ['Fogo'], 'De que são feitos os braços que lutam com você. Esta escolha não muda.');
    if (caminho(h).desvio && temSub(h, 'dominio-da-morte', 1)) pe('ceifar', 'Truque de Ceifar', 1, ['Mão de Quem Ficou', 'Moinho Parado'].filter(x => magias[x]).map(nome => ({ nome, t: texto(magias[nome].h) })), ['Mão de Quem Ficou'], 'Escolha o truque que este poder ensina.');
    if (h.classe === 'feiticeiro' && n >= 3) pe('metamagia', 'Metamagia', ate(n, [[9, 2], [16, 3], [25, 4]]), menuDe('metamagia').filter(o => o.n <= n), ['Magia Acelerada', 'Magia Potente', 'Magia Dupla', 'Magia Cuidadosa'], 'Jeitos de torcer uma magia. Gastam Pontos de Feitiçaria.');
    if (h.classe === 'artifice' && n >= 2) pe('infusoes', 'Infusões', ate(n, [[5, 4], [9, 6], [13, 8], [17, 10], [20, 12], [22, 13], [24, 14], [25, 15]]), menuDe('infusoes').filter(o => o.n <= n), ['Defesa Melhorada', 'Arma Melhorada', 'Bolsa Funda', 'Foco Melhorado'], 'O que você sabe pôr em um objeto comum.');
    if (h.classe === 'bruxo' && n >= 3) pe('dadiva', 'Dádiva do Pacto', 1, menuDe('dadiva'), ['Tomo'], 'O presente do patrono.');
    if (h.classe === 'bruxo' && n >= 2) { const D = h.opcoes?.dadiva?.[0] || '';
      pe('invocacoes', 'Invocações Místicas', parseInt(T.invocacoes) || 0, menuDe('invocacoes').filter(o => o.n <= n && !(/Lâmina|Tomo|Corrente|Talismã/.test(o.pede) && !o.pede.includes(D || '~')) && !(/Ganância/.test(o.pede) && !temSub(h, 'bruxa-da-ganancia', 1)) && !(/Rajada do Credor/.test(o.pede) && !vistas(h).some(v => v.truques.includes('Rajada do Credor')))), ['Rajada Agonizante', 'Olho do Diabo', 'Armadura de Sombras', 'Vigor Emprestado', 'Rajada que Repele', 'Boca Doce'], 'Segredos que você arrancou do pacto.'); }
    if (h.classe === 'bruxo' && n >= 23) pe('assimilacao', 'Assimilação de Patrono', 1, menuDe('assimilacao'), ['Soberania Arcana'], 'O patrono mora em você agora.');
    if (h.classe === 'andarilho-do-vazio' && n >= 2) { const s = sub(h), a = s && NOME[s.ancora]; if (a) pe('marcas', 'Marcas do Vazio', (n >= 19 ? 3 : n >= 7 ? 2 : 1) - +caminho(h).marca, menuDe('marcas').filter(o => o.de === a), [], 'O que o Vazio mudou em você.'); }
    if (h.classe === 'avatar') pe('maos', 'Mãos Emprestadas', maosQ(n), C.maos.filter(o => o.n <= n).map(o => ({ ...o, custo: o.de })), ['Ação Ardilosa', 'Sola Gasta', 'Aura de Coragem'], 'Poderes que você pega emprestado de outras classes. Só um de cada classe.');
    if (h.classe === 'avatar') for (const k of [6, 9, 10, 11]) if (n >= k) pe('evol' + k, 'Evolução do nível ' + k, 1, EVOL_AV.filter(e => e[0] === k).map(e => ({ nome: e[1], custo: e[2], t: e[3] })), [], 'Uma das duas.');
    return l;
  }
  const ate = (n, l) => l.find(x => n <= x[0])[1];
  const VEZ = { uma: 1, duas: 2, oito: 8 };
  function recursos(h, r, T) {
    const n = h.nivel, pb = r.pb, M = r.M, V = r.V, m1 = a => Math.max(1, M[a]), nome = t => ({ Troco: 'Precognição', 'Marcada pela Lâmina': 'Maldição', 'Reagente Forte': 'Tirar o Espinho', 'A Ferramenta Certa para o Trabalho': 'Gambiarra', 'Armadura-Motor': 'Muralha: PV temporários' })[t] || t.replace(/^Canalização, |^Canalizar: /, '');
    const cu = 'descanso curto', lo = 'descanso longo', lu = 'fim da luta';
    const S = [], usos = [], al = [], sumiu = new Set(), sd = (d, b) => d + (b ? (b < 0 ? ' − ' + -b : ' + ' + b) : '');
    const poe = o => { if (o.q > 0 || o.tipo === 'copo' || o.tipo === 'dado' || o.tipo === 'escolha' && caminho(h).desvio) S.push({ tipo: o.q > 25 ? 'numero' : 'marcas', gasta: [], ...o }); };
    const ca = caminho(h), subs = [h.sub, ...(ca.desvio ? [ca.b.id] : [])];
    const nomeSub = id => ca.desvio ? cls[h.classe].subs.find(s => s.id === id)?.nome : '';
    const g = (...ids) => ids.flatMap(id => (GASTA[id] || []).filter(x => id === h.classe || !ca.desvio ? x[0] <= n : temSub(h, id, x[0])).map(x => ({ custo: x[1], nome: x[2], t: x[3], ...(nomeSub(id) ? { emUso: nomeSub(id) } : {}) })));
    const dg = h.pred || 'for', cdF = 8 + pb + Math.max(M.for, M.des, h.raiz && temInter(h, 'Engenheiro Tático') ? M.int : -9), maisD = h.raiz ? 2 * temInter(h, 'Engenheiro Tático') + 2 * temInter(h, 'Gambito Arcano') : 0, at = r.magia ? sinal(r.magia.ataque) : '';
    const de = (min, ...ss) => ss.some(id => temSub(h, id, min));
    const fera = o => al.push(o);
    switch (h.classe) {
      case 'monge': if (n >= 2) poe({ id: 'ki', nome: 'Ki', q: parseInt(T.ki) || 0, volta: cu, d: 'conta', forma: 'colar', cd: 8 + pb + M.sab, extra: ['Artes Marciais', T['artes-marciais']], como: 'Cada conta é um Ponto de Ki. Gastou, risque.', gasta: g('monge', ...subs) }); break;
      case 'barbaro': { const q = parseInt(T.furias) || 0; poe({ id: 'furia', nome: 'Fúria', q: q || 0, volta: lo, d: 'chama', extra: ['Dano a mais', T['dano-de-furia']], como: 'Ação Bônus, 1 minuto. Uma Fúria volta no descanso curto.' + (n >= 11 ? '' : ''), gasta: [{ nome: 'Enquanto dura', t: 'Vantagem em testes e resistências de Força.' }, { nome: 'Você bate mais', t: T['dano-de-furia'] + ' de dano corpo a corpo com Força.' }, { nome: 'Você sente menos', t: 'Resistência a Cortante, Perfurante e Concussão.' }, { nome: 'Acaba', t: 'Se passar uma rodada sem atacar um inimigo nem sofrer dano, ou se você cair Inconsciente.' }] });
        if (!q) poe({ id: 'furia', tipo: 'dado', nome: 'Fúria', valor: 'Sem limite', d: 'chama', extra: ['Dano a mais', T['dano-de-furia']], como: 'Ação Bônus, 1 minuto.' }); break; }
      case 'bardo': poe({ id: 'inspiracao', nome: 'Inspiração', q: m1('car'), volta: n >= 5 ? cu : lo, d: 'dado', escrito: T.inspiracao, extra: ['Seu dado', T.inspiracao], como: 'Ação Bônus: alguém a até 18 m que ouça você ganha o dado. Ele soma a um ataque, teste ou resistência, por 10 minutos. Falhou mesmo assim? Fica com o dado.' }); break;
      case 'feiticeiro': if (n >= 2) poe({ id: 'feiticaria', nome: 'Feitiçaria', q: n + (n >= 23 ? Math.max(0, M.car) : 0), volta: lo, d: 'fagulha', forma: 'colar', como: 'Cada fagulha é um Ponto de Feitiçaria.', gasta: g('feiticeiro', ...subs) }); break;
      case 'avatar': if (n >= 2) poe({ id: 'adaptacao', nome: 'Adaptação', q: n, volta: cu, d: 'casulo', forma: 'colar', como: 'Cada casulo é um Ponto de Adaptação.', gasta: g('avatar', ...subs) });
        if (n >= 12) { const b = n >= 17; for (const [x, q, v] of [['Fúria (dano ' + (b ? '+3' : '+2') + ')', b ? 2 : 1, lo], ['Inspiração (' + (b ? 'd8' : 'd6') + ')', b ? 2 : 1, lo], ['Canalizar: Expulsar Mortos-Vivos', b ? 2 : 1, lo], ['Forma Selvagem (Pequena ou Nadadora)', 1, lo], ['Feitiçaria', b ? 4 : 2, lo], ['Retomar o Fôlego (1d10 + Foco)', 1, cu], ['Dado de Superioridade (d8)', b ? 2 : 1, cu], ['Ki', b ? 3 : de(3, 'eco-de-drop') ? 2 : 1, cu], ['Sentido Divino', 1, lo], ['Mente Preparada', 1, lo]]) usos.push({ nome: x, q, volta: v, de: 'Fragmento' });
          usos.push({ nome: 'Cura pelas Mãos', q: b ? 30 : 12, volta: lo, num: 1, de: 'Fragmento' }, { nome: 'Espaços de Pacto', q: 2, volta: lo, de: 'Fragmento' }); }
        break;
      case 'paladino': poe({ id: 'cura', tipo: 'numero', nome: 'Cura pelas Mãos', q: 5 * n, volta: lo, d: 'maos', como: 'Ação: toque alguém e passe quantos PV quiser. Com 5 pontos, encerra um veneno ou uma doença.', gasta: [...(n >= 2 ? [{ sub: 'Punição Divina, em PM. Uma vez por turno, ao acertar corpo a corpo' }, ...[['2 PM', '2d8'], ['3 PM', '3d8'], ['6 PM', '4d8'], ['9 PM', '5d8'], ['15 PM', '7d8']].filter(x => parseInt(x[0]) <= Math.max(2, r.magia?.custo?.[r.magia.circ] || 0)).map(x => ({ custo: x[0], nome: x[1] + ' Radiante', t: '' }))] : [])] });
        if (n >= 3) usos.push({ nome: 'Canalização', q: 1, volta: cu }); break;
      case 'ladino': poe({ id: 'furtivo', tipo: 'dado', nome: 'Ataque Furtivo', valor: T.furtivo, d: 'adaga', como: 'Uma vez por turno, ao acertar com arma de Acuidade ou à distância. Precisa de Vantagem, ou de um aliado de pé a até 1,5 m do alvo e você sem Desvantagem.' }); break;
      case 'patrulheiro': poe({ id: 'presa', tipo: 'dado', nome: 'A Presa', valor: ate(n, [[4, '1d6'], [10, '2d6'], [16, '3d6'], [22, '4d6'], [25, '5d6']]), d: 'pata', campos: ['Quem é', 'Onde vi por último'], como: 'Escolha uma criatura que você vê ou rastreia. Uma vez por turno, ao acertar com arma, some o dado. Você sabe a direção dela até 1,5 km.' }); break;
      case 'artifice': if (n >= 2) poe({ id: 'infundidos', tipo: 'lista', nome: 'Itens infundidos', q: ate(n, [[5, 2], [9, 3], [13, 4], [17, 5], [21, 6], [23, 7], [25, 8]]), volta: '', d: 'engrenagem', linhas: ['Objeto', 'Infusão', 'Com quem'], como: 'No descanso longo, ponha uma infusão em cada objeto. Passou do número? A mais antiga acaba.' });
        if (de(3, 'alquimista')) poe({ id: 'frascos', tipo: 'lista', nome: 'Os frascos de hoje', q: ate(n, [[5, 7], [14, 9], [25, 11]]), d: 'frasco', linhas: ['Receita', 'Com quem'], como: 'Encha na véspera, e mais um sem rótulo, pelo Fundo do Tacho. Beber, ou dar a alguém a até 1,5 m, é Ação Bônus.' }); break;
      case 'druida': if (n >= 2) { poe({ id: 'forma', nome: 'Forma Selvagem', q: 2, volta: cu, d: 'pata', como: 'Ação: vire bicho por ' + (n >> 1) + (n >> 1 > 1 ? ' horas' : ' hora') + ' e ganhe ' + (h.sub === 'ramo-da-lua-partida' && !ca.desvio ? 4 : 3) * n + ' PV temporários.' + (n >= 20 ? ' Sem caixas, você ainda vira bicho, mas sem PV temporários e sem gastar usos nos poderes do Ramo.' : '') });
        for (const [x, ca, d, a, t] of [['Caçador, como lobo e onça', 11, '12 m', '1d8', 'Vantagem se um aliado está a até 1,5 m do alvo.'], ['Muralha, como urso e javali', 9, '9 m', '1d10', 'Uma vez por turno, derruba quem falhar em Força.'], ['Pequeno, como gato e rato' + (n >= 8 ? ' e coruja' : ''), 12, '9 m, escala' + (n >= 8 ? ' e voa' : ''), '', 'Vantagem em Furtividade. Causa 1 de dano.'], ['Nadador, como foca e enguia', 10, '3 m, nada 15 m', '1d8', 'Respira na água.']]) fera({ grupo: 'As formas', nome: x, ca: ca + pb, desl: d, ataque: a && sinal(pb + M.sab), dano: a && sd(a, M.sab), t, semPv: 1 }); } break;
      case 'clerigo': if (n >= 2) poe({ id: 'canalizar', nome: 'Canalizar Divindade', q: n >= 23 ? 4 : n >= 18 ? 3 : n >= 6 ? 2 : 1, volta: cu, d: 'sol', cd: r.magia?.cd, como: 'Cada uso serve para um destes, à sua escolha.', gasta: [{ nome: 'Expulsar Mortos-Vivos', t: 'Ação: mortos-vivos a até 9 m testam Sabedoria, ou fogem por 1 minuto.' }, ...r.poderes.filter(p => /^Canalizar: /.test(p.nome)).map(p => ({ nome: nome(p.nome), t: curto(p.h), ...(p.deSub ? { emUso: p.deSub } : {}) })), ...(n >= 5 ? [{ nome: 'Último Serviço', t: 'Ação Bônus: o corpo de um inimigo morto nesta luta se levanta e bate uma vez, ' + 3 * n + ' Radiante, ou mostra por onde entrou.' }] : [])] }); break;
      case 'bruxo': if (r.magia?.espacos) poe({ id: 'pacto', nome: 'Espaços de Pacto', q: r.magia.espacos, volta: cu, d: 'olho', extra: ['Círculo', r.magia.circ + 'º'], cd: r.magia.cd, como: 'Cada magia gasta um espaço e sai no ' + r.magia.circ + 'º círculo. Cântico fica no círculo dele.' }); break;
      case 'andarilho-do-vazio': if (r.vazio) poe({ id: 'copo', tipo: 'copo', nome: 'O Copo', ...r.vazio, cd: r.vazio.cd, d: 'copo', como: 'Seus poderes enchem o copo. Pinte um risco por ponto.', gasta: [...g('andarilho-do-vazio', ...subs), ...(n >= 2 ? [{ nome: 'Meditação Nula', t: 'Ação: tire do copo 1d4 + ' + Math.max(1, M[r.sub.ancora]) + '.', tira: 1 }] : [])] }); break;
      case 'guerreiro': if (n >= 2) poe({ id: 'surto', nome: 'Surto de Ação', q: n >= 21 ? 3 : n >= 17 ? 2 : 1, volta: cu, d: 'raio', como: 'No seu turno, mais uma Ação. Só um Surto por turno, com até dois ataques.' });
        usos.push({ nome: 'Retomar o Fôlego', q: 1, volta: cu, t: '1d10 + ' + n + ' PV' }); if (n >= 9) usos.push({ nome: 'Indomável', q: n >= 23 ? 4 : n >= 17 ? 3 : n >= 13 ? 2 : 1, volta: lo }); break;
      case 'mago': usos.push({ nome: 'Recuperação Arcana', q: 1, volta: 'por dia', t: 'volta ' + (n + Math.max(0, M.int)) + ' PM' }); sumiu.add(n >= 21 ? '' : 'Recuperação Arcana'); break;
    }
    /* subclasses */
    if (ca.desvio && de(3, 'ramo-da-lua-partida')) {
      const forma = S.find(o => o.id === 'forma');
      forma.gasta.push({ nome: 'Garra de Combate', t: 'Ação Bônus. Ganhe ' + 4 * n + ' PV temporários.', emUso: nomeSub('ramo-da-lua-partida') });
    }
    const sup = k => de(k, 'mestre-das-manobras'), dadoSup = sup(14) ? 'd12' : sup(10) ? 'd10' : 'd8';
    if (de(3, 'mestre-das-manobras')) S.unshift({ tipo: 'marcas', id: 'superioridade', nome: 'Superioridade', q: (sup(14) ? 6 : sup(6) ? 5 : 4) + maisD, volta: cu, d: 'dado', escrito: dadoSup, extra: ['Seu dado', dadoSup], cd: cdF, como: 'Cada manobra gasta um dado. Uma manobra por ataque.', gasta: [] });
    if (de(3, 'punho-rubro')) S.unshift({ tipo: 'marcas', id: 'rubras', nome: 'Marcas Rubras', q: pb + 2, volta: '10 minutos depois da luta, somem', ganha: 1, d: 'gota', como: 'Uma vez por rodada, ganhe 1 ao derrubar um inimigo ou sofrer dano dele. Ao acertar, gaste até 3: +1d8 por Marca.', gasta: [] });
    if (de(3, 'arqueiro-da-muralha')) S.unshift({ tipo: 'marcas', id: 'flechas', nome: 'Flechas Preparadas', q: pb + 2, volta: cu, d: 'flecha', cd: 8 + pb + M.des, como: 'Uma por ataque, ao acertar.', gasta: lidos(r, 'Flecha Preparada') });
    if (de(3, 'irmao-de-armas')) S.unshift({ tipo: 'marcas', id: 'dupla', nome: 'Golpes em Dupla', q: 3, volta: 'próxima luta', d: 'elo', como: 'Risque uma em cada golpe em dupla. Nele, os dois gastam a Reação e ninguém gasta Dado de Vida.', gasta: [] });
    if (de(3, 'escola-do-arquiteto')) poe({ id: 'protecao', tipo: 'numero', nome: 'Proteção', q: 2 * n + M.int, volta: lo, d: 'escudo', como: 'Barreira que sofre o dano no seu lugar. Cada abjuração paga com PM devolve 2 × o círculo.' });
    if (de(3, 'tres-faces-de-hecate')) poe({ id: 'face', tipo: 'escolha', nome: 'A face do dia', d: 'lua', opcoes: [['Jovem', 'Ao conjurar com PM, role 1d6. Em 6, a magia não gasta PM. Em 1, o alvo muda.'], ['Mãe', 'Ao conjurar com PM, um aliado a até 9 m ganha 3 × o círculo em PV temporários.'], ['Anciã', texto((cls.mago.subs.find(s => s.id === 'tres-faces-de-hecate').poderes[0].h.match(/Anciã:?<\/strong>:?(.*?)<\/li>/s) || [])[1] || '').trim()]], como: 'Escolha no descanso longo.' });
    if (de(1, 'dominio-da-inveja')) poe({ id: 'seudado', nome: 'O seu dado', q: m1('sab'), volta: lo, d: 'd20', campos: ['Número que está na mesa'], como: 'Na iniciativa, role 1d20 e deixe à vista. Reação: troque pelo d20 de alguém a até 18 m.' }), sumiu.add('O Dado do Vizinho');
    if (de(1, 'dominio-do-orgulho')) poe({ id: 'coroas', nome: 'Coroas', q: 3, volta: 'somem no fim da luta', ganha: 1, d: 'coroa', como: 'Anuncie a façanha no começo do turno. Cumpriu, ganhe. Falhou, perca uma. Sem nenhuma, fique Caído. Gaste uma por turno: +1d6 no dano.', gasta: [{ custo: '+1', nome: '“Eu não erro”', t: 'Ataque ou use um truque: todo ataque precisa acertar, e ninguém pode passar no teste.' }, { custo: '+2', nome: '“Ninguém me toca”', t: 'Ninguém pode ferir você até o seu próximo turno.' }, { custo: '+3', nome: '“Esse cai agora”', t: 'O inimigo apontado precisa chegar a 0 PV neste turno, por você.' }] });
    if (de(1, 'gula-a-panela')) poe({ id: 'pedacos', tipo: 'lista', nome: 'Pedaços na bolsa', q: 1 + pb, d: 'carne', linhas: ['De que criatura', 'Estraga no dia'], como: 'Corte um de cada criatura vencida. Dura 7 dias. Cozinhe um no descanso: ' + (n + Math.max(0, M.sab)) + ' PV temporários para cada pessoa.' });
    if (de(1, 'gula-variante-cabe-mais-um')) poe({ id: 'barriga', tipo: 'lista', nome: 'Na barriga', q: 1 + pb, d: 'carne', linhas: ['O que você engoliu'], como: 'Ação Bônus para engolir, outra para cuspir. Cada coisa tira 1,5 m do seu deslocamento.' });
    if (de(1, 'dominio-da-preguica')) poe({ id: 'pilha', tipo: 'numero', nome: 'A Pilha', q: 3 + 3 * n, volta: 'a luta acaba, e você sofre o que sobrou', ganha: 1, d: 'pilha', como: 'Reação: ponha aqui o dano que um inimigo causou a você ou a alguém a até 9 m.' });
    if (de(1, 'dominio-da-guerra')) poe({ id: 'ticao', nome: 'O Tição', q: m1('sab'), volta: lo, d: 'chama', escada: ['d4', 'd6', 'd8', 'd10', 'd12'].slice(de(8, 'dominio-da-guerra') ? n >= 14 ? 3 : 2 : 0), como: 'Ação Bônus: acenda e dê a alguém. Acertou, some o dado de Fogo e passe adiante. Ele sobe a cada passagem.' }), sumiu.add('Passa a Brasa');
    if (de(1, 'dominio-da-luxuria')) poe({ id: 'fio', nome: 'O Fio', q: m1('sab'), volta: lo, d: 'elo', campos: ['Uma ponta', 'A outra ponta'], cd: r.magia?.cd, como: 'Ação Bônus: ligue dois inimigos a até 9 m. Quando um sofre dano, o outro também sofre.' }), sumiu.add('O Fio');
    if (de(1, 'bruxa-da-ganancia')) poe({ id: 'creditos', nome: 'Créditos', q: n + Math.max(0, M.car), volta: 'no descanso longo, viram ' + pb, ganha: 1, d: 'moeda', forma: 'pilha', extra: ['Seu dado', de(14, 'bruxa-da-ganancia') ? '1d10' : de(10, 'bruxa-da-ganancia') ? '1d8' : de(6, 'bruxa-da-ganancia') ? '1d6' : '1d4'], como: 'Ação Bônus: destrua ouro. 10 po viram 1 Crédito. Compre no máximo ' + pb + ' entre descansos longos.', gasta: g('bruxa-da-ganancia') });
    if (de(1, 'bruxa-da-ira')) poe({ id: 'brasas', nome: 'Brasas', q: pb + 1, volta: 'somem no fim da luta', ganha: 1, d: 'chama', como: 'Cada golpe ou efeito de um inimigo que ferir você dá 1 Brasa.', gasta: g('bruxa-da-ira') });
    if (de(1, 'o-sol-sorridente')) poe({ id: 'manha', nome: 'Pedaço de Manhã', q: 1 + n, volta: lo, d: 'sol', forma: 'colar', extra: ['Cada um', 'd6'], como: 'Ação Bônus: gaste até ' + m1('car') + (m1('car') > 1 ? ' dados' : ' dado') + ' e cure alguém a até 18 m.' }), sumiu.add('Pedaço de Manhã');
    if (de(1, 'os-dez-mandamentos')) poe({ id: 'leis', nome: 'Leis', q: m1('car'), volta: 'descanso longo, e uma no curto', d: 'lei', cd: r.magia?.cd, como: 'Ação Bônus: diga uma Lei a um inimigo a até 18 m. Quebrou? ' + (ca.desvio && de(6, 'os-dez-mandamentos') ? '2d8' : '1d8') + ' + Carisma Psíquico.', gasta: lidos(r, 'Decretar') }), sumiu.add('Decretar');
    if (de(1, 'o-deus-afogado')) poe({ id: 'tentaculo', nome: 'Tentáculo do Fundo', q: m1('car'), volta: lo, d: 'onda', extra: ['Dano', (n >= 10 ? '2d8' : '1d8')], como: 'Ação Bônus: surge a até 18 m por 1 minuto, anda 9 m e ataca a até 1,5 m.' }), sumiu.add('Tentáculo do Fundo');
    /* quem anda com você */
    const D = h.opcoes?.dadiva?.[0];
    if (de(3, 'senhor-das-feras')) fera({ nome: 'Companheiro Teimoso', nomeia: 1, ca: 11 + pb + M.sab, pv: 4 * n, desl: '12 m', ataque: at, dano: sd('1d6', M.sab), campos: ['Teimosia'], t: de(10, 'senhor-das-feras') ? 'Ataca duas vezes. Caiu? Volta com 1 PM e 1 minuto de cuidado.' : 'Caiu? Volta com 1 PM e 1 minuto de cuidado.' });
    if (de(3, 'ferreiro-de-guerra')) fera({ nome: 'Companheiro de Aço', nomeia: 1, ca: 12 + pb + (de(15, 'ferreiro-de-guerra') ? 2 : 0), pv: 2 + M.int + 5 * n, desl: '9 m', ataque: at, dano: sd('1d8', pb), t: 'Age logo depois de você.' + (de(15, 'ferreiro-de-guerra') ? ' Ataca duas vezes.' : '') + ' Caiu? Volta no descanso longo.' });
    if (de(3, 'artilheiro')) fera({ nome: 'Canhão de Bancada', ca: 15 + pb, pv: 5 * n, desl: '4,5 m', t: 'Fica de pé por 1 hora. O primeiro do dia é de graça, os outros custam 2 PM.' });
    if (de(6, 'ramo-do-pastor')) fera({ nome: 'Amigo de Verdade', nomeia: 1, ca: 11 + pb, pv: 5 * n, desl: '9 m', ataque: at, dano: sd('1d10', pb), t: 'Age logo depois de você. Morreu? Outro atende no descanso longo.' });
    if (de(3, 'ramo-da-chuva')) fera({ nome: 'Poça que Guarda', pv: 4 * n, t: 'Cada aliado que começa o turno nela recupera até ' + (n >= 10 ? 10 : 5) + ' desses PV.' });
    if (de(3, 'ramo-do-bosque-de-astora')) fera({ nome: 'A Árvore', ca: 9 + pb, pv: 5 * n, ataque: at, dano: sd('1d8', M.sab), t: 'Dura 1 minuto. O galho alcança até 6 m dela.' });
    if (de(6, 'lamina-maldita')) fera({ nome: 'Espectro', nomeia: 1, ca: 12 + pb, pv: 10 + (n >> 1), ataque: at, dano: '2d6', t: 'De um humanoide que você matou. Fica até o próximo descanso longo.' });
    if (de(6, 'berco-de-sombra')) fera({ nome: 'Cão de Breu', ca: 12 + pb, pv: 5 * n, desl: '9 m', ataque: at, dano: sd('2d6', M.car), t: 'Persegue um inimigo por 5 minutos. Um por vez.' });
    if (h.classe === 'bruxo' && D === 'Corrente' && n >= 3) fera({ nome: 'Espírito da Corrente', nomeia: 1, ca: 13, pv: 10 + 2 * n, desl: 'voa 9 m', t: 'Não ataca, mas pode Ajudar. Entrega a sua magia de toque.' });
    if (r.poderes.some(p => p.grupo === 'car' && p.nome === 'Cavaleiro')) fera({ nome: 'Montaria', nomeia: 1, ca: 11 + pb, pv: 5 * raizDe(h).nivel, desl: '18 m', t: 'Grande. Não ataca. Morreu? Outra atende você em 1 semana.' });
    if (de(3, 'costureiro-de-retalho')) poe({ id: 'remendos', tipo: 'lista', nome: 'Remendos', q: 1 + m1('int'), d: 'remendo', linhas: ['Na roupa de quem'], como: 'No descanso longo, um em cada pessoa. Sofreu dano? Ela gasta o remendo, sem Reação, e o dano diminui ' + sd(n >= 15 ? '3d10' : n >= 9 ? '2d10' : '1d10', M.int) + '.' });
    /* usos que o próprio texto do poder conta */
    const fora = new Set(['Infusões', 'Golpe em Dupla', 'Juramento', 'É Seu!', 'Lenda Marcial', 'Inspiração de Bardo', 'Poder Divino', 'Juramento Transcendental', 'A Poça Anda', 'A Mão que Não Bateu', 'Duas Portas Abertas', 'Mestre Alquimista', 'Marcas do Vazio', ...sumiu]);
    if (D !== 'Talismã') fora.add('Dádiva do Pacto');
    const RE = /(?:(uma|duas|oito|\d+|PB|Sabedoria|Carisma|Inteligência|Constituição|Destreza) (?:vez(?:es)?|usos|tentativas?)|Usos: ([^.;]{1,40}?)) por (?:cada )?(descanso curto|descanso longo|luta|dia)/gi, ID = { Força: 'for', Destreza: 'des', Constituição: 'con', Inteligência: 'int', Sabedoria: 'sab', Carisma: 'car' };
    const vale = e => { e = e.trim(); if (VEZ[e.toLowerCase()]) return VEZ[e.toLowerCase()]; let s = 0; for (const p of e.split('+')) { const q = p.trim(); s += /^\d+$/.test(q) ? +q : q === 'PB' ? pb : ID[q] ? Math.max(0, M[ID[q]]) : NaN; } return Math.max(1, s); };
    /* só a Marca escolhida conta os usos dela, não a tabela inteira */
    const marcas = h.classe === 'andarilho-do-vazio' && n >= 2 ? menuDe('marcas').filter(o => escolhas(h).find(e => e.k === 'marcas')?.tem.includes(o.nome)).map(o => ({ grupo: 'classe', nome: o.nome, h: o.t })) : [];
    for (const p of [...r.poderes, ...marcas]) {
      if (fora.has(p.nome) || p.grupo === 'meu') continue;
      const x = texto(p.h).replace(/\s+/g, ' '); let k = 0;
      for (const m of x.matchAll(RE)) {
        let q = vale(m[1] || m[2]); if (!q || q > 12) continue;
        const dep = x.slice(m.index + m[0].length, m.index + m[0].length + 48), mais = dep.match(/^(?:;| ?, ou)? ?(\d+|duas) (?:a partir do|no) nível (\d+)/); if (mais && (/^(povo|car)$/.test(p.grupo) ? raizDe(h).nivel : n) >= +mais[2]) q = VEZ[mais[1]] || +mais[1];
        const v = /curto/i.test(m[3]) ? cu : /longo/i.test(m[3]) ? lo : /luta/i.test(m[3]) ? 'por luta' : 'por dia';
        if (p.nome === 'Forma do Juramento' && n >= 21) q = 2;
        if (p.nome === 'Determinação' && r.poderes.some(o => o.nome === 'Mais Uma Tentativa')) q = r.misto ? 3 : 2;
        usos.push({ nome: nome(p.nome) + (k ? ' (fora da luta)' : ''), q, volta: v, ...(p.deSub ? { emUso: p.deSub } : {}) }); k++;
        if (p.nome !== 'Amanhã Eu Vejo') break;
      }
    }
    if (de(3, 'magia-quebrada')) usos.push({ nome: 'Sorte Fiada', q: 1 + pb, volta: lo, ...(nomeSub('magia-quebrada') ? { emUso: nomeSub('magia-quebrada') } : {}) });
    if (r.poderes.some(p => p.grupo === 'car' && p.nome === 'Peça que Sobrou')) usos.push({ nome: 'Peças que sobraram', q: 2, volta: lo });
    if (D === 'Talismã' && h.opcoes.invocacoes?.includes('Proteção do Talismã')) usos.push({ nome: 'Talismã: só resistências', q: pb, volta: lo });
    const esc = escolhas(h);
    if (h.classe === 'feiticeiro' || h.classe === 'avatar') { const s = S.find(x => /feiticaria|adaptacao/.test(x.id)); if (s) for (const e of esc) if (e.k !== 'maos') for (const t of e.tem) { const o = e.ops.find(x => x.nome === t); s.gasta.push({ custo: o.custo, nome: o.nome, t: o.t }); } }
    if (S[0]?.id === 'superioridade') { const e = esc.find(x => x.k === 'manobras'); S[0].gasta = (e?.tem || []).map(t => { const o = e.ops.find(x => x.nome === t); return { nome: o.nome, t: o.t }; }); }
    const lista = esc.filter(e => /infusoes|invocacoes|marcas|dadiva|assimilacao|elemento/.test(e.k) && e.tem.length).map(e => ({ nome: e.nome, l: e.tem.map(t => { const o = e.ops.find(x => x.nome === t); return { nome: o.nome, t: o.t }; }) }));
    if (ca.desvio) {
      const porId = { superioridade: 'mestre-das-manobras', rubras: 'punho-rubro', flechas: 'arqueiro-da-muralha', dupla: 'irmao-de-armas', protecao: 'escola-do-arquiteto', face: 'tres-faces-de-hecate', seudado: 'dominio-da-inveja', coroas: 'dominio-do-orgulho', pedacos: 'gula-a-panela', barriga: 'gula-variante-cabe-mais-um', pilha: 'dominio-da-preguica', ticao: 'dominio-da-guerra', fio: 'dominio-da-luxuria', creditos: 'bruxa-da-ganancia', brasas: 'bruxa-da-ira', manha: 'o-sol-sorridente', leis: 'os-dez-mandamentos', tentaculo: 'o-deus-afogado', frascos: 'alquimista', remendos: 'costureiro-de-retalho' };
  
      for (const o of S) if (porId[o.id]) o.emUso = nomeSub(porId[o.id]);
      for (const o of al) o.emUso = r.poderes.find(p => p.nome === o.nome)?.deSub || (o.nome === 'Companheiro de Aço' ? nomeSub('ferreiro-de-guerra') : o.nome === 'Cão de Breu' ? nomeSub('berco-de-sombra') : o.nome === 'A Árvore' ? nomeSub('ramo-do-bosque-de-astora') : '');
    }
    for (const p of h.contadores || []) if (p.nome) (p.q > 0 ? usos.push({ nome: p.nome, q: Math.min(99, +p.q), volta: p.volta || '', num: p.q > 12, de: 'Seu' }) : 0);
    return { principal: S, usos, aliados: al, escolhas: lista, vale: !!(S.length || al.length || lista.length || usos.length > 2) };
  }
  const curto = t => { const x = texto(t).replace(/\s+/g, ' ').trim(); if (x.length < 150) return x; const p = x.slice(0, 150), i = Math.max(p.lastIndexOf('. '), p.lastIndexOf('! '), p.lastIndexOf('? ')); return i > 40 ? x.slice(0, i + 1) : p.slice(0, p.lastIndexOf(' ')) + '…'; };
  /* as opções que o livro escreve em lista dentro do poder: <li><strong>Nome:</strong> texto */
  const lidos = (r, nome) => [...(r.poderes.find(p => p.nome === nome)?.h || '').matchAll(/<li>\s*<strong>(.*?)<\/strong>(.*?)<\/li>/gs)].map(m => ({ nome: texto(m[1]).replace(/[:.]\s*$/, ''), t: texto(m[2]).replace(/^[:.\s]+/, '').trim() }));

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
    const [, lp] = r.limites = limites(h.nivel);
    /* golpes em dupla: os seis de todos, os do par das suas classes e os raros que o grupo ganhou */
    if (C.golpes) { const ids = vistas(h).map(v => v.classe); r.golpes = { gerais: C.golpes.gerais, combos: C.golpes.combos, pares: C.golpes.pares.filter(g => g.c.some(c => ids.includes(c))).map(g => ({ ...g, com: (g.c.filter(c => !ids.includes(c)).length ? g.c.filter(c => !ids.includes(c)) : g.c).map(c => cls[c].nome) })), raros: C.golpes.raros.filter(g => h.raros?.includes(g.nome)), irmao: r.poderes.some(p => p.nome === 'É Seu!') }; }
    r.teto = Object.fromEntries(ATR.map(a => [a, teto(h, a)]));
    r.saldo = ATR.reduce((s, a) => s + 9 - h.base[a], 0);
    for (const a of ATR) {
      const L = r.teto[a];
      if (r.V[a] > L) r.avisos.push(NOME[a] + ' passou do limite de ' + L + (ehPred(h, a) || L >= lp ? '.' : '. Só o Predileto vai até ' + lp + '.'));
    }
    const vs = vistas(h);
    if (vs.length > 1) {
      for (const v of vs) { const p = pede(v.classe, v.sub); if (p && !p.ok(r.V)) r.avisos.push('Para juntar classes, ' + cls[v.classe].nome + ' pede ' + p.t + '.'); }
      const e = vs.filter(v => v.estilo && v.nivel >= (ESTILO_NIVEL[v.classe] || 99)).map(v => v.estilo);
      if (new Set(e).size < e.length) r.avisos.push('Os Estilos de Luta das suas classes precisam ser diferentes.');
      if (h.pred && vs.some(v => v.classe === 'andarilho-do-vazio' && !v.sub)) r.avisos.push('Escolha a Âncora do Andarilho, em Caminho.');
    } else if (h.classe === 'avatar' && h.outras?.length) r.avisos.push('O Avatar não se junta a outra classe.');
    if (r.per.margem && !r.per.margem.length) r.avisos.push('Nota de Margem só serve se você dominar Arcanismo, História, Investigação ou Religião.');
    else if (r.per.margem && !h.esp.some(x => r.per.margem.includes(x))) r.avisos.push('Nota de Margem pede a Especialização em ' + r.per.margem.join(' ou ') + ', em Perícias.');
    for (const [id, x] of Object.entries(h.evol)) if (x?.t === 'car' && carac[x.v]?.req && !cabeInter(h, carac[x.v]) && evolucoes(h).some(e => e.id === id)) r.avisos.push(x.v + ' pede: ' + carac[x.v].pre);
    for (const v of vs.slice(1)) { const t = treino(h, v, r.V); if (!t.direto && !t.livre && !v.per) r.avisos.push('Escolha a perícia que o treino de ' + cls[v.classe].nome + ' ensinou, em Classe.'); }
    { let g = 0; for (const e of evolucoes(h)) if (h.evol[e.id]?.t === 'grau' && ++g > grauAte(h, e.n + 1).g) { r.avisos.push('Nível ' + e.n + ': ainda não dá para pegar este Grau do Domínio.'); break; } }
    if (r.classes.some(q => q.duasSub?.pendente)) r.avisos.push('Escolha de qual subclasse vem o próximo poder, em Escolhas.');
    if (r.dominio && !h.dominio?.ancora) r.avisos.push('Diga qual é a âncora do seu Domínio, em Escolhas.');
    if (etapasMar(h) === 4 && !h.mar.a) r.avisos.push('Escolha o atributo do Treino de Marinheiro, em Nome.');
    for (const g of ganhos(h)) if (!g.a && (g.mais || g.nome === 'Resiliente')) r.avisos.push('Escolha o atributo de ' + g.nome + ', em Corpo e mente.');
    for (const e of evolucoes(h)) for (const o of evolucoes(h)) if (h.classe === 'avatar' && /^[3478]$/.test(e.n) && e.n === o.n && e.id < o.id && h.evol[e.id]?.t === 'atr' && h.evol[o.id]?.t === 'atr' && h.evol[e.id].v === h.evol[o.id].v) r.avisos.push('Nível ' + e.n + ': os atributos precisam ser diferentes.');
    if (nivelEm(h, 'andarilho-do-vazio') >= 21 && sub(vs.find(v => v.classe === 'andarilho-do-vazio'))?.ancora === 'con' && !h.ascensao) r.avisos.push('Escolha o segundo atributo da Ascensão Épica, em Corpo e mente.');
    if (vs.some(v => temSub(v, 'punho-das-cinzas', 3)) && !h.opcoes?.elemento?.length) r.avisos.push('Escolha o elemento do espírito, em Escolhas.');
    if (r.saldo < 0) r.avisos.push('Você pôs ' + -r.saldo + (r.saldo < -1 ? ' pontos' : ' ponto') + ' a mais do que tirou.');
    if (r.saldo > 0) r.avisos.push(r.saldo > 1 ? 'Sobram ' + r.saldo + ' pontos de atributo.' : 'Sobra 1 ponto de atributo.');
    if (r.fraquezas.some(f => f.nome === 'Atrofia Severa') && (h.escudo || armaduras[h.armadura]?.cat === 'pesada')) r.avisos.push('Atrofia Severa: sem armadura pesada e sem escudo.');
  }

  return { C, cls, povos, antes, armas, armaduras, magias, carac, tudoCar, slotItem, sub, calc, evolucoes, sobe, sobeEm, ganhos, teto, predLista, limites, opcoesMagia, dominaArma, dominaArmadura, vistas, chegada, duplas, pede, treino, grauEm, intersDe, cabeInter,
    caminho, temSub, renova, povoPer: h => POVO_PER[h.povo] || {}, povoFer: h => POVO_FER[h.povo] || '' };
}
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
raiz.LunRegras = { ATR, NOME, SIGLA, mod, sinal, pbDe, texto, slotsDe, numero, novo, criar, esc, semAcento, MAR, POSTOS, ESTILOS, ESTILO_NIVEL, OURO, CUSTO };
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

/* desenhos a bico de pena (desenhos.py): p = papel, t = cor clara, i = tinta */
const peca = (D, k, cls = '') => { const q = D?.[k]; return q ? '<svg class="lunPeca ' + cls + '" viewBox="0 0 ' + q.v[0] * 20 + ' ' + q.v[1] * 20 + '" aria-hidden="true">' + (q.p ? '<path class="p" d="' + q.p + '"/>' : '') + (q.t ? '<path class="t" d="' + q.t + '"/>' : '') + '<path class="i" d="' + q.i + '"/></svg>' : ''; };
const semTom = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ARMA = [[/desarmad|punho|soco|cascos|golpe com o espirito/, 'punho'], [/mandibula|garra|mordida|presa|chifre|cauda|bico/, 'garra'], [/besta/, 'besta'], [/arco/, 'arco'], [/adaga|punhal|kunai/, 'adaga'], [/picareta/, 'picareta'], [/foice/, 'foice'], [/machad/, 'machado'], [/chicote/, 'chicote'], [/dardo|funda|zarabatana/, 'dardo'], [/lanca|azagaia|tridente|alabarda|glaive|pique/, 'lanca'], [/bordao|cajado/, 'bordao'], [/maca|martelo|mangual|clava|malho|estrela/, 'martelo'], [/escudo/, 'escudo']];
const armaDe = n => { const x = semTom(n); return 'arma/' + (ARMA.find(([r]) => r.test(x))?.[1] || 'espada'); };
/* o desenho da magia sai do nome dela e, se o nome não disser, do texto */
const MAGIA = [[/cura|vida|restaur|bencao|heroismo|cordial/, 'cura'], [/fogo|chama|flamej|incend|queima|brasa|fogueira/, 'fogo'], [/gelo|gelid|congel|neve|frio|inverno/, 'gelo'], [/raio lunar|luz|lumin|sol|dia|aurora|sagrad/, 'luz'], [/relampago|raio|chocante|eletr|trovao|troveja/, 'raio'], [/escudo|armadura|protec|santuario|globo|barreira|muralha|parede|casca/, 'escudo'], [/invis|ilus|disfar|imagem|reflex|miragem|cenario/, 'ilusao'], [/mort|cadav|necro|funebre|esquelet|maldi|praga|caveira|tumulo/, 'caveira'], [/sombra|escurid|trevas|noite|vazio/, 'sombra'], [/pensament|mente|mental|enfeit|sugest|confus|sono|medo|loucura|domin|comando|zombaria|riso|amiz|encant/, 'mente'], [/animal|animais|fera|bicho|familiar|criatura|metamorf|besta/, 'criatura'], [/planta|arvore|espinh|cipo|raiz|raizes|fruto|floresta|madeira|constritor|terra|pedra|solo/, 'planta'], [/agua|onda|mar|chuva|mare|afog|nevoa/, 'onda'], [/vento|voo|voar|ar |queda|salto|passo|veloc|porta|teleport|teletransp|desloc|movimento|correr/, 'vento'], [/detect|visao|ver |olho|vidente|localiz|identific|augurio|adivinh|clariv|verdade|idioma/, 'visao'], [/tempo|lentid|acelera|parar/, 'tempo'], [/som|silencio|sussurr|grito|canc|sino|dobre|mensagem|voz|palavra|estilha/, 'som'], [/mao|toque|soco|golpe|forca|agarr/, 'mao']];
const ESCOLA = [[/dano de fogo|de fogo/, 'fogo'], [/de frio/, 'gelo'], [/eletric|de raio/, 'raio'], [/recupera|cura /, 'cura'], [/necrotic/, 'caveira'], [/psiquic/, 'mente'], [/radiante/, 'luz'], [/^abjur/, 'escudo'], [/^adivin/, 'visao'], [/^encant/, 'mente'], [/^ilus/, 'ilusao'], [/^necrom/, 'caveira'], [/^transm/, 'tempo'], [/^conjur|^invoc/, 'estrela']];
const magiaDe = M => { const n = semTom(M.v || M.nome) + ' ', t = semTom(M.cab) + ' ' + semTom(M.h.replace(/<[^>]+>/g, ' ')); return 'magia/' + (MAGIA.find(([r]) => r.test(n)) || ESCOLA.find(([r]) => r.test(t)) || [0, 'estrela'])[1]; };

/* onde a vida cabe melhor em cada figura: [direita, baixo] em mm */
const VIDA = { guerreiro: [0, -1.5], ladino: [0, 5], feiticeiro: [0, 4], patrulheiro: [3.5, 0], 'andarilho-do-vazio': [0, 2], mago: [0, 1], druida: [0, 3] };
/* As folhas, na ordem de fábrica. A Mesa vem sempre primeiro. */
const FOLHAS = ['recursos', 'poderes', 'magias', 'historia', 'guia', 'dupla', 'imagem', 'notas'];
const temFolha = (h, k) => h.pag?.[k] ?? ({ guia: h.guia ?? h.nivel < 3, imagem: false, notas: false, dupla: h.sub === 'irmao-de-armas' && h.nivel > 2 || !!h.raros?.length }[k] ?? true);
const parte = (h, k) => h.partes?.[k] !== false;
/* com mais de uma classe, a arte e a cor são as da classe de nível mais alto */
function rosto(h) {
  const o = (h.outras || []).filter(x => x.classe && x.nivel > 0); if (!o.length || h.classe === 'avatar') return h;
  const n0 = h.nivel - o.reduce((s, x) => s + x.nivel, 0), m = o.reduce((a, b) => b.nivel > a.nivel ? b : a);
  return m.nivel > n0 ? { ...h, classe: m.classe, sub: m.sub } : h;
}
/* Cada lugar da ficha que recebe imagem. h.im[lugar] = { u, x, y, z, tom, cabe }; u: '' (de fábrica), 'nenhuma', chave de arte ou 'minha:id' */
function imagem(h, lugar, A) {
  h = rosto(h);
  const q = h.im?.[lugar] || {}, meu = u => u?.startsWith?.('data:') ? { u, p: '50% 25%', minha: 1 } : u?.startsWith?.('minha:') ? h.fotos?.[u.slice(6)] ? { u: h.fotos[u.slice(6)], p: '50% 25%', minha: 1 } : null : A[u];
  const classe = A[h.classe + '/' + h.sub] || A[h.classe] || A['povo/' + h.povo];
  let u = lugar === 'faixa' ? q.u || h.foto : q.u;
  if (u === 'nenhuma') return null;
  let i = u === 'igual' ? imagem(h, 'faixa', A) : u ? meu(u) : null;
  if (!i) i = { faixa: () => classe, outras: () => A[h.classe] || imagem(h, 'faixa', A), inteira: () => imagem(h, 'faixa', A) || classe }[lugar]?.();
  if (!i) return null;
  const [px, py] = i.p.split(' ').map(parseFloat);
  return { ...i, p: (q.x ?? px) + '% ' + (q.y ?? py) + '%', z: q.z || (u === 'igual' && i.z) || 1, tom: h.papel === 'pb' || h.papel === 'economico' && !/faixa|outras/.test(lugar) ? 'pb' : q.tom || '', cabe: !!q.cabe };
}
const quadro = (i, cls = '') => '<div class="lunImg ' + cls + (i.tom ? ' tom-' + i.tom : '') + (i.cabe ? ' cabe' : '') + '"><img class="lunArte" alt="" src="' + i.u + '" style="object-position:' + i.p + (i.z !== 1 ? ';transform:scale(' + i.z + ');transform-origin:' + i.p : '') + '"></div>';
/* os poderes que têm lista de escolha: escolhida a opção, a lista inteira sai do texto */
const LISTA = { Maestria: 'manobras', Metamagia: 'metamagia', Infusões: 'infusoes', 'Marcas do Vazio': 'marcas', 'Dádiva do Pacto': 'dadiva', 'Assimilação de Patrono': 'assimilacao' };
function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

/* op: { artes, oficina, textos: 'completo'|'nomes' } ; destino: elemento onde as folhas entram (precisa estar visível para medir) */
function desenhar(R, h, destino, op = {}) {
  const r = R.calc(h), hv = rosto(h), c = R.cls[hv.classe], A = op.artes || {};
  const cor = h.papel === 'pb' ? '#2e2b2c' : h.cor || CORES[hv.classe] || '#7a4a2a', papel = op.papel || h.papel, seca = papel === 'economico' || papel === 'pb' && h.pbSeca;
  const nome = h.nome || 'Sem nome', folhas = [], D = op.desenhos || raiz.LunDesenhos || {}, dc = D[hv.classe + '/vida'] ? hv.classe : 'guerreiro';
  const letreiro = (t, cls = '') => '<div class="lunLetreiro ' + cls + '">' + peca(D, dc + '/nome') + '<h1>' + t + '</h1></div>';
  const foto = imagem(h, 'faixa', A), fotoClasse = imagem(h, 'outras', A);
  const url = k => A[k] ? 'url(' + A[k].u + ')' : 'none';
  const mascaras = '--m-borda:' + url('_borda') + ';--m-desfaz:' + url('_desfaz') + ';--m-moldura:' + url('_moldura-' + (MOTIVO[hv.classe] || 'geometria'));
  /* na oficina as máscaras ficam num estilo só, para a ficha salva não repetir em cada folha */
  const pecas = '--lun:' + cor + ';--wine:' + cor + (op.oficina ? '' : ';' + mascaras);
  const faixa = f => '<div class="lunMoldura" aria-hidden="true"></div><div class="lunFaixa' + (f && !op.oficina ? ' artwork' : '') + '">' + (f ? quadro(f) : '') + '</div>';
  const subNome = r.subNome;

  const pagina = (tipo, rotulo, cab) => {
    const a = el('<article class="lun ' + tipo + (seca ? ' lunSeca' : '') + (papel === 'pb' ? ' lunPb' : '') + (h.moldura === false ? ' lunLisa' : '') + '" data-nome="' + esc(rotulo) + '" style="' + pecas + '">' + cab + '<footer><span>' + LUA + 'Lunária' + P + esc(nome) + '</span><b>' + esc(rotulo) + '</b></footer></article>');
    destino.append(a); folhas.push(a); return a;
  };
  const limite = a => a.querySelector('footer').offsetTop - 8;

  /* ---------- o que a classe gasta: painel com peças para riscar ---------- */
  const rec = r.recursos, usosDaMesa = rec.principal.length + rec.aliados.length + rec.escolhas.length + (rec.usos.length > 2) > 0;
  const comPainel = temFolha(h, 'recursos') && usosDaMesa;
  const volta = v => !v ? '' : /^(descanso|próxima)/.test(v) ? 'Volta no ' + v.replace('próxima luta', 'começo da próxima luta') : v[0].toUpperCase() + v.slice(1);
  const linhaDe = (n, c) => '<b data-campo="' + esc(c) + '">&nbsp;</b>' + n;
  const ficha1 = (o, estilo = '') => '<span class="lunTk"' + estilo + '>' + peca(D, 'r/' + o.d) + (o.escrito ? '<em>' + o.escrito + '</em>' : '') + '<input type="checkbox" class="tick nua" aria-label="' + esc(o.nome) + '"></span>';
  /* contas de Ki, fagulhas e casulos vão em um cordão; o resto, em fila */
  function fichas(o, larg) {
    if (o.forma === 'colar' && o.q > 2) {
      const porLinha = o.q > 13 ? Math.ceil(o.q / 2) : o.q, tam = Math.min(11.5, larg / (porLinha + .4)); let html = '', y0 = 0;
      for (let i = 0; i < o.q; i += porLinha) {
        const n = Math.min(porLinha, o.q - i), w = Math.min(larg, tam * 1.55 * porLinha), x0 = (larg - w) / 2, f = Math.min(7, w * .05), xs = k => x0 + w * (k + .5) / porLinha + (porLinha - n) * w / porLinha / 2, ys = x => y0 + 4 * f * ((x - x0) / w) * (1 - (x - x0) / w);
        html += '<svg class="lunCorda" viewBox="0 0 ' + larg + ' ' + (y0 + tam + f + 3) + '" style="height:' + (y0 + tam + f + 3) + 'mm"><path d="M' + x0 + ' ' + (y0 + tam / 2) + 'Q' + (x0 + w / 2) + ' ' + (y0 + tam / 2 + 2 * f) + ' ' + (x0 + w) + ' ' + (y0 + tam / 2) + '"/></svg>';
        for (let k = 0; k < n; k++) { const x = xs(k); html += ficha1(o, ' style="position:absolute;width:' + tam.toFixed(2) + 'mm;height:' + tam.toFixed(2) + 'mm;left:' + (x - tam / 2).toFixed(2) + 'mm;top:' + ys(x).toFixed(2) + 'mm"'); }
        y0 += tam + f - 1;
      }
      return '<div class="lunColar" style="height:' + (y0 + 2).toFixed(1) + 'mm">' + html + '</div>';
    }
    return '<div class="lunFila' + (o.q > 8 ? ' miuda' : '') + '">' + ficha1(o).repeat(o.q) + '</div>';
  }
  const emUso = o => o.emUso ? ' <small>Com ' + esc(o.emUso) + ' em uso</small>' : '';
  const gastos = l => l.length ? '<div class="lunGastos">' + l.map(g => g.sub ? '<p class="lunGsub">' + esc(g.sub) + '</p>' : '<div class="lunGasto"><span class="lunPreco' + (String(g.custo ?? '').length > 2 ? ' longo' : '') + '">' + (g.custo ?? mk('l')) + '</span><p><b>' + esc(g.nome) + '</b>' + emUso(g) + (g.t ? ' ' + esc(g.t) : '') + '</p></div>').join('') + '</div>' : '';
  function recurso(o, grande) {
    const larg = grande ? 182 : 86, selo = v => '<div class="lunSelo">' + peca(D, o.tipo === 'copo' ? 's/copo' : 'r/' + o.d) + (v ? '<strong' + (String(v).length > 3 ? ' class="longo"' : '') + '>' + v + '</strong>' : '') + '</div>';
    const dados = [volta(o.volta), o.cd && 'CD ' + o.cd, o.extra?.join(' ')].filter(Boolean).map(x => '<span>' + esc(x) + '</span>').join('');
    const campos = (o.campos || []).map(c => '<p class="lunCampo"><small>' + esc(c) + '</small><b data-campo="' + esc(c) + '">&nbsp;</b></p>').join('');
    const topo = v => '<div class="lunRtopo">' + selo(v) + '<div><h2>' + esc(o.nome) + '</h2>' + (o.emUso ? '<p>' + emUso(o) + '</p>' : '') + (dados ? '<p class="lunRdados">' + dados + '</p>' : '') + '<p>' + esc(o.como) + '</p>' + campos + (o.escada ? '<p class="lunEscada">' + o.escada.map(x => '<span>' + peca(D, 'r/dado') + '<em>' + x + '</em></span>').join('') + '</p>' : '') + '</div></div>';
    let c;
    if (o.tipo === 'copo') {
      const N = o.critico, niveis = []; for (let i = 1; i <= N; i++) niveis.push(i);
      const lin = []; for (let i = 0; i < N; i += 5) lin.unshift(niveis.slice(i, i + 5));
      c = '<div class="lunCopo"><div class="lunVidro">' + peca(D, 's/copo') + '<div>' + lin.map(l => '<p>' + l.map(i => '<span class="' + (i === N ? 'fim' : i > o.seguro ? 'inst' : '') + '">' + (i === N ? peca(D, 's/caveira') : '<input type="checkbox" class="tick">') + '<small>' + i + '</small></span>').join('') + '</p>').join('') + '</div></div><div><h2>' + esc(o.nome) + '</h2><p class="lunRdados"><span>CD ' + o.cd + '</span><span>Esvazia no descanso longo</span></p><p>' + esc(o.como) + '</p><div class="lunMarcos"><p><b>Até ' + o.seguro + '</b> Seguro. Nada acontece.</p>' + (N - 1 > o.seguro ? '<p><b>' + (o.seguro + 1 === N - 1 ? N - 1 : o.seguro + 1 + ' a ' + (N - 1)) + '</b> No fim de cada turno seu, ' + o.dano + ' de dano por ponto acima de ' + o.seguro + '.</p>' : '') + '<p><b>' + N + '</b> Colapso. Você cai a 0 PV, marca 1 Falha de Morte e tudo a até 6 m sofre ' + r.vazio.n + 'd10.</p></div></div></div>' + gastos(o.gasta);
    } else if (o.tipo === 'lista') {
      const tab = q => '<table class="lunLista"><tr>' + o.linhas.map(x => '<th>' + esc(x) + '</th>').join('') + '</tr>' + ('<tr>' + o.linhas.map(x => '<td data-campo="' + esc(x) + '">&nbsp;</td>').join('') + '</tr>').repeat(q) + '</table>';
      c = topo('') + (o.q > 4 && o.linhas.length < 3 ? '<div class="lunMeios">' + tab(Math.ceil(o.q / 2)) + tab(o.q >> 1) + '</div>' : tab(o.q));
    }
    else if (o.tipo === 'escolha') c = topo('') + '<div class="lunGastos">' + o.opcoes.map(x => '<div class="lunGasto"><span class="lunPreco so"><input type="checkbox" class="tick"></span><p><b>' + esc(x[0]) + '</b> ' + esc(x[1]) + '</p></div>').join('') + '</div>';
    else if (o.tipo === 'numero') c = topo('').replace(/<\/div>$/, '<div class="lunLado lunGrandao"><small>' + (o.ganha ? 'Agora' : 'Restam') + '</small>' + '<b data-campo="' + esc(o.nome) + '">&nbsp;</b><span>de ' + o.q + '</span></div></div>') + gastos(o.gasta);
    else if (o.tipo === 'dado') c = topo(o.valor) + gastos(o.gasta || []);
    else if ((grande ? o.q <= 5 : o.q <= 3) && o.forma !== 'colar') c = topo(o.q).replace(/<\/div>$/, '<div class="lunLado">' + fichas(o, larg) + '</div></div>') + gastos(o.gasta);
    else c = topo(o.q) + fichas(o, larg) + gastos(o.gasta);
    return '<section class="lunRec ' + (grande ? 'grande' : 'medio') + ' r-' + o.id + '">' + c + '</section>';
  }
  const usosHtml = () => {
    const g = {}; for (const u of rec.usos) (g[(u.de === 'Fragmento' ? 'Fragmentos. ' : '') + volta(u.volta)] ||= []).push(u);
    return rec.usos.length ? '<section class="lunUsos">' + Object.entries(g).map(([v, l]) => '<div><h3>' + esc(v.replace(/^Por dia$/, 'Uma vez por dia').replace(/^Por luta$/, 'Em cada luta') || 'Para marcar') + '</h3>' + l.map(u => '<div class="flex"><span>' + esc(u.nome) + emUso(u) + (u.t ? ' <i>' + esc(u.t) + '</i>' : '') + '</span>' + (u.num ? '<span class="lunConta"><b data-campo="' + esc(u.nome) + '">&nbsp;</b> de ' + u.q + '</span>' : ticks(u.q)) + '</div>').join('') + '</div>').join('') + '</section>' : '';
  };
  const aliadosHtml = () => rec.aliados.length ? '<section class="lunAliados' + (rec.aliados.length > 1 ? '' : ' um') + '">' + rec.aliados.map(a => '<div class="lunAliado"><h3>' + esc(a.nome) + '</h3>' + (a.emUso ? '<p>' + emUso(a) + '</p>' : '') + (a.nomeia ? '<p class="lunCampo"><small>Nome</small><b data-campo="nome">&nbsp;</b></p>' : '') + (a.campos || []).map(c => '<p class="lunCampo"><small>' + c + '</small><b data-campo="' + c + '">&nbsp;</b></p>').join('') + '<div class="lunAnum">' + (a.ca ? '<span class="ca">' + peca(D, 's/escudo') + '<strong>' + a.ca + '</strong></span>' : '') + (a.pv ? '<span class="pv"><small>PV</small><b data-campo="pv">&nbsp;</b><small>de ' + a.pv + '</small></span>' : '') + '<span>' + [a.desl && 'Anda ' + a.desl, a.ataque && 'Ataque <b>' + a.ataque + '</b>', a.dano && 'Dano <b>' + a.dano + '</b>'].filter(Boolean).map(x => x.replace('Anda voa', 'Voa')).join('<br>') + '</span></div><p>' + esc(a.t || '') + '</p></div>').join('') + '</section>' : '';
  const escolhasBl = () => rec.escolhas.flatMap(e => [{ titulo: e.nome }, ...e.l.map(x => ({ no: el('<div class="lunPoder lunOpcao"><p><b>' + esc(x.nome) + '.</b> ' + esc(x.t) + '</p></div>') }))]);
  const painel = () => { const [a, ...b] = rec.principal; return '<div class="lunPainel">' + (a ? recurso(a, true) : '') + (b.length ? '<div class="lunMeios">' + b.map(o => recurso(o, false)).join('') + '</div>' : '') + aliadosHtml() + usosHtml() + '</div>'; };

  /* ---------- folha 1: mesa ---------- */
  const quem = [r.povo?.nome.replace('Animal Amaldiçoado: ', 'Animal, '), r.ante?.nome].filter(Boolean).map(esc).join(P + '/' + P);
  const cab1 = faixa(foto) + '<header><div><div class="tag">' + [r.titulo, subNome, 'Nível ' + h.nivel].filter(Boolean).map(esc).join(P + '·' + P) + '</div>' + letreiro(esc(nome)) + '<p>' + (quem || '&nbsp;') + '</p>' + (h.frase && parte(h, 'frase') ? '<p class="lunFrase">' + esc(h.frase) + '</p>' : '') + '</div></header>';
  const p1 = pagina('ranger lunMesa', 'Mesa', cab1);
  p1.style.setProperty('--notes-top', '250mm');
  /* nome comprido: a letra diminui até caber na faixa */
  const h1 = p1.querySelector('h1'), topo = p1.querySelector('header');
  for (let t = 32; t > 9 && (h1.offsetHeight > 19 * p1.offsetWidth / 210 || h1.scrollWidth > h1.clientWidth); t -= 1) h1.style.fontSize = t + 'pt';
  const pe = p1.querySelector('footer');
  const por = (html) => { const x = el(html); pe.before(x); return x; };
  const cols = por('<div class="columns"><section></section><section></section></div>');
  const [esq, dir] = cols.children;
  for (const a of ATR) {
    const pred = a === h.pred || h.nivel >= 10 && a === h.pred2;
    esq.append(el('<div class="ability" data-label="' + NOME[a] + '"><div class="lunElos"></div><div class="score">' + peca(D, dc + '/medalha') + '<b>' + sinal(r.M[a]) + '</b><span>' + r.V[a] + '</span></div><div><div class="attr"><b>' + NOME[a] + (pred ? mk('e') : '') + '</b><small' + (r.res[a].tem ? ' class="lunTem"' : '') + '>' + (r.res[a].tem ? mk('b') : '') + 'Resist. ' + sinal(r.res[a].b) + '</small></div>' +
      r.per.linhas.filter(p => p.atr === a).map(p => '<div class="skill ' + ['', 'prof', 'expert'][p.grau] + '"><span>' + p.nome + '</span><b>' + sinal(p.b) + '</b></div>').join('') + '</div></div>'));
  }
  const est = r.per.est;
  esq.append(el('<p class="hint">' + mk('b') + 'Domina' + P + mk('l') + 'Bônus dobrado' + P + mk('e') + 'Predileto' + (est ? '<br>Com a armadura: −' + est + ' em Acrobacia, Atletismo, Furtividade e Prestidigitação.' : '') + '</p>'));

  /* o fio que liga as medalhas */
  const mm = p1.offsetWidth / 210;
  [...esq.querySelectorAll('.ability')].forEach((x, i, l) => { if (i === l.length - 1) return; const vao = l[i + 1].offsetTop - x.offsetTop - 17.5 * mm, q = Math.max(1, Math.round(vao / (5.9 * mm))); x.querySelector('.lunElos').innerHTML = Array.from({ length: q }, (_, k) => { const s = el('<i>' + peca(D, dc + '/elo') + '</i>'); s.style.top = (17.2 * mm + (vao + .6 * mm) * k / q) / mm + 'mm'; return s.outerHTML; }).join(''); });

  /* a figura da classe guarda a vida; em volta, os números que se usa toda hora */
  const num = (cls, d, rot, v) => '<div class="lunNum ' + cls + '">' + peca(D, 's/' + d) + '<strong>' + v + '</strong><small>' + rot + '</small></div>';
  dir.append(el('<div class="lunFigura piece" data-label="Vida e defesa">' + peca(D, dc + '/vida', 'lunVida ' + (/mago|bruxo/.test(dc) ? 'menor' : '')) +
    '<div class="lunPv" style="margin:' + (VIDA[hv.classe] || [0, 0]).map(v => v + 'mm').reverse().join(' 0 0 ') + '"><div><small>Vida agora (PV)</small><strong data-campo="pv">' + (op.oficina ? r.pv || '' : '') + '&nbsp;</strong></div><div><small>Máxima</small><strong>' + (r.pv || '') + '</strong></div><div><small>Temporária</small><strong data-campo="temporarios">&nbsp;</strong></div></div>' +
    num('nCa', 'escudo', 'Defesa (CA)', r.ca) + num('nPb', 'estrela', 'Proficiência', '+' + r.pb) + num('nIni', 'raio', 'Iniciativa', sinal(r.ini)) + num('nDes', 'bota', 'Anda por turno', r.desl) + num('nPer', 'olho', 'Percepção passiva', r.passiva) + '</div>'));
  const vida = el('<div class="lunCordao"></div>'); dir.append(vida);
  if (r.deslDentro) vida.append(el('<div class="flex"><span>Anda ' + esc(r.desl) + ' fora do Domínio</span><span>' + esc(r.deslDentro) + ' dentro</span></div>'));
  for (const i of r.iniSub || []) vida.append(el('<div class="flex"><span>Iniciativa com ' + esc(i.nome) + ' em uso</span><span>' + sinal(i.bonus) + '</span></div>'));
  if (r.misto) { const dd = {}; for (const q of r.classes) dd[q.dado] = (dd[q.dado] || 0) + q.n;
    vida.append(el('<div class="flex"><span>Dados de Vida</span>' + Object.entries(dd).sort((a, b) => b[0] - a[0]).map(([d, q]) => '<span' + (h.nivel <= 10 ? '' : ' class="lunConta"') + '>d' + d + ' ' + (h.nivel <= 10 ? ticks(q) : '<b data-campo="dados d' + d + '">&nbsp;</b> de ' + q) + '</span>').join('') + '</div>')); }
  else if (r.dado) vida.append(el(h.nivel <= 10
    ? '<div class="flex"><span>Dados de Vida · d' + r.dado + '</span>' + ticks(h.nivel) + '</div>'
    : '<div class="flex"><span>Dados de Vida · d' + r.dado + '</span><span class="lunConta"><b data-campo="dados">&nbsp;</b> de ' + h.nivel + '</span></div>'));
  vida.append(el('<div class="flex"><span>Contra a Morte</span><span>' + peca(D, 's/coracao', 'mini') + ticks(3) + '</span><span>' + peca(D, 's/caveira', 'mini') + ticks(3) + '</span></div>'));
  if (!comPainel) for (const u of r.usos) vida.append(el('<div class="flex"><span>' + esc(u.nome) + (u.volta ? ' <i>· ' + u.volta + '</i>' : '') + '</span>' + ticks(u.q) + '</div>'));
  for (const u of r.reservas) if (!comPainel || u.nome === 'PM') vida.append(el('<div class="flex"><span>' + esc(u.nome) + ' <i>· ' + u.volta + '</i></span><span class="lunConta"><b data-campo="' + esc(u.nome) + '">&nbsp;</b> de ' + u.q + '</span></div>'));
  if (r.vazio && !comPainel) vida.append(el('<div class="flex"><span>Saturação <i>· seguro até ' + r.vazio.seguro + ', colapso em ' + r.vazio.critico + '</i></span><span class="lunConta"><b data-campo="Saturação">&nbsp;</b></span></div>'));

  if (comPainel && rec.principal.length) vida.append(el('<p class="hint lunOnde">Marque ' + rec.principal.filter(o => !/dado|escolha/.test(o.tipo)).map(o => '<b>' + esc(o.nome) + '</b>').join(', ').replace(/, ([^,]*)$/, ' e $1') + ' na folha 2.</p>'));
  if (vida.lastElementChild?.textContent === 'Marque  na folha 2.') vida.lastElementChild.remove();
  const recorte = imagem(h, 'recorte', A);
  if (recorte) p1.append(el(quadro({ ...recorte, cabe: true }, 'lunRecorte')));

  const sobra = [];
  const sabe = '<div class="block lunSabe"><h2>O que sabe</h2><p><b>Idiomas</b> · ' + esc(r.idiomas || 'Comum') + '.</p>' + (r.usa ? '<p><b>Usa</b> · Armaduras: ' + esc(r.usa.armaduras) + '. Armas: ' + esc(r.usa.armas) + '.</p>' : '') + (r.ferramentas ? '<p><b>Ferramentas</b> · ' + esc(r.ferramentas) + '.</p>' : '') + '</div>';
  if (parte(h, 'sabe')) esq.append(el(sabe));
  const notas = el('<div class="deskNotes piece" data-label="Anotações da sessão"><h2>Anotações da sessão</h2><div class="ruled" contenteditable="plaintext-only" data-campo="sessao"></div></div>'); esq.append(notas);
  const cabe = () => cols.offsetTop + dir.lastElementChild.offsetTop - dir.offsetTop * (dir.offsetParent === dir.lastElementChild.offsetParent ? 1 : 0) + dir.lastElementChild.offsetHeight <= limite(p1);
  const tenta = (html, alternativa) => {
    const x = el(html); dir.append(x);
    if (cabe()) return x;
    x.remove();
    if (alternativa) return tenta(alternativa);
    return null;
  };
  const linhaAt = a => '<tr><td class="lunIc">' + peca(D, armaDe(a.nome)) + '</td><td><b class="lunArmaN">' + esc(a.nome) + (a.q > 1 ? ' ×' + a.q : '') + '</b>' + (a.prop ? '<br><small class="lunProp">' + esc(a.prop) + '</small>' : '') + (a.emUso ? '<br>' + emUso(a) : '') + '</td><td><b>' + sinal(a.ataque) + '</b></td><td><b class="lunDano">' + esc(a.dano) + '</b><br><small>' + esc(a.tipo) + '</small></td></tr>';
  const atq = l => '<div class="block"><h2>Ataques</h2><table class="lunAtaques"><tr><th></th><th></th><th>Para acertar</th><th>Dano</th></tr>' + l.map(linhaAt).join('') + '</table></div>';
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
    : '<div class="block lunMochila">' + peca(D, 's/mochila') + '<div class="packTitle"><h2>Mochila</h2><span class="money">' + ouro + ' po</span></div>' + bolso('À mão', junta(0)) + bolso('Guardado', junta(1)) + '<p class="hint">' + carga + ' slots</p></div>';
  const moch = el(mochilaHtml);
  if (op.oficina) moch.style.minHeight = '26mm';
  dir.append(moch);
  const at = r.ataques;
  let k = at.length, bl;
  for (; k > 0; k--) { bl = el(atq(at.slice(0, k))); moch.before(bl); if (cabe()) break; bl.remove(); }
  if (k < at.length) sobra.push(['Ataques', atq(at.slice(k)).replace('class="block"', 'class="lunBloco"')]);
  const mais = [];
  if (r.fraquezas.length && parte(h, 'fraquezas')) mais.unshift('<div class="block"><h2>Fraquezas</h2>' + r.fraquezas.map(f => '<p><b>' + f.nome + '</b> · ' + esc(f.t) + '</p>').join('') + '</div>');
  for (const b of mais) { const x = el(b); moch.before(x); if (!cabe()) { x.remove(); sobra.push(['', b.replace('class="block', 'class="lunBloco')]); } }
  /* o que sobra de altura vira linha de anotação; com folga, a mesa do jogo aparece */
  const ruled = notas.querySelector('.ruled'), alto = (x) => { let y = 0, q = x; while (q && q !== p1) { y += q.offsetTop; q = q.offsetParent; } return y; };
  const livre = () => limite(p1) - alto(notas);
  if (livre() < 27 * mm) { const x = esq.querySelector('.lunSabe'); if (x) { x.remove(); if (tenta(sabe)) ; else sobra.push(['', sabe.replace('class="block', 'class="lunBloco')]); } }
  if (!parte(h, 'anotacoes') || livre() < 20 * mm) notas.remove();
  else { if (livre() > 62 * mm) notas.prepend(el('<div class="lunMesinha">' + peca(D, 's/mesa') + '</div>')); pautar(ruled, Math.max(1, Math.min(12, Math.floor((limite(p1) - alto(ruled)) / (7 * mm))))); }

  /* ---------- folhas corridas em duas colunas ---------- */
  /* monta as folhas; se a última levar só uma pontinha de texto, tenta de novo um pouco mais apertado */
  function fluxo(tipo, rotulo, cabeca, blocos, fim) {
    const de = folhas.length, copias = () => blocos.map(b => b.no ? { ...b, no: b.no.cloneNode(true) } : b), extra = copias(), volta = copias();
    const junta = tipo === 'lunPoderes' && temFolha(h, 'historia') && h.pag?.historia !== 'propria', a = correr(tipo, rotulo, cabeca, blocos), n = folhas.length - de;
    const usa = [...a.querySelectorAll('.lunFluxo>section')].reduce((t, x) => t + (x.lastElementChild ? x.lastElementChild.getBoundingClientRect().bottom - x.getBoundingClientRect().top : 0), 0) / a.getBoundingClientRect().height;
    const limpa = () => { while (folhas.length > de) folhas.pop().remove(); };
    let u = a;
    if (n > 1 && usa < .42 && !junta) { limpa(); u = correr(tipo + ' lunAperta', rotulo, cabeca, extra); if (folhas.length - de >= n) { limpa(); u = correr(tipo, rotulo, cabeca, volta); } }
    fim?.(u);
    return u;
  }
  function correr(tipo, rotulo, cabeca, blocos) {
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
    const [s1, s2] = a.querySelector('.lunFluxo').children, nos = [...s1.children, ...s2.children], antes = s1.children.length;
    if (nos.length < 2) return;
    s1.append(...nos);
    const topo = s1.offsetTop, cabe = limite(a) - topo, y = nos.map(n => n.offsetTop + n.offsetHeight - topo), tot = y[y.length - 1];
    let melhor = nos.length, alt = tot;
    /* só separa um bloco do próprio resto quando não há outro jeito de caber */
    for (const segue of [false, true]) {
      if (segue && alt <= cabe) break;
      for (let i = 1; i < nos.length; i++) {
        if (nos[i - 1].classList.contains('lunTit') || nos[i].classList.contains('lunSegue') !== segue) continue;
        const m = Math.max(y[i - 1], tot - y[i - 1]);
        if (m < alt) { alt = m; melhor = i; }
      }
    }
    s2.append(...nos.slice(alt <= cabe ? melhor : antes));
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

  const daClasse = r.classes.map((q, i) => ({ ...q, g: i ? i + 1 : '' })).sort((a, b) => b.n - a.n);
  const GRUPO = { ...Object.fromEntries(daClasse.flatMap(q => [['classe' + q.g, (q.classe?.nome || 'Classe') + (r.misto ? ' ' + q.n : '')], ['sub' + q.g, q.sub?.nome || 'Subclasse'], ['sub2-' + q.g, q.duasSub?.sub.nome]])), povo: r.povo?.nome || 'Povo', car: 'Características', meu: 'Outros' };
  const nomes = (op.textos || h.textos) === 'nomes', ordem = [...new Set([...(h.ordem || []).filter(k => FOLHAS.includes(k)), ...FOLHAS])], junta1 = h.pag?.recursos !== 'propria';
  const cabFluxo = (t, extra) => prim => faixa(prim ? fotoClasse : null) + '<header class="' + (prim ? '' : 'lunCont') + '"><div><div class="tag">' + [nome, r.titulo].filter(Boolean).map(esc).join(P + '·' + P) + '</div>' + (prim ? letreiro(t, 'menor') : '<h1>' + t + '</h1>') + '</div></header>' + (prim ? extra || '' : '');
  const escolhidas = new Set(rec.principal.some(o => o.id === 'superioridade' && o.gasta.length) ? ['manobras'] : []); r.opcoes.forEach(e => { if (e.tem.length && e.k !== 'manobras') escolhidas.add(e.k); });
  /* texto solto ganha parágrafo, para a quebra de coluna não separar as palavras; lista numerada leva o número escrito */
  const contada = t => (/^\s*<(p|ul|ol|table)/.test(t) ? t : t.replace(/^([\s\S]*?)(?=<(?:p|ul|ol|table)>|$)/, '<p>$1</p>')).replace(/(<\/(?:ul|ol|table)>)\s*(?!<(?:p|ul|ol|table)>)([^\s][\s\S]*?)(?=<(?:p|ul|ol|table)>|$)/g, (m, a, b) => /^<\/(li|td)/.test(b) ? m : a + '<p>' + b + '</p>').replace(/<ol>(.*?)<\/ol>/gs, (_, l) => { let i = 0; return '<ul class="lunNumerada">' + l.replace(/<li>/g, () => '<li><b>' + ++i + '.</b> ') + '</ul>'; });
  const blocos = [];
  for (const [, html] of sobra) blocos.push({ no: el(html) });
  const duplas = daClasse.filter(q => q.duasSub);
  if (duplas.length) {
    blocos.push({ no: el('<div class="lunPoder"><h3>Duas subclasses</h3><p>Antes da iniciativa, diga qual está em uso. A outra fica de reserva. Uma vez por luta, troque no começo do seu turno com uma Ação Bônus. Use as magias que vieram de uma subclasse só com ela em uso.</p><p>Da reserva, só valem PV máximos, CA, Resistência, sentidos e movimento que são do seu corpo o tempo todo. Fora da luta, as duas funcionam.</p><p>Ao ir para a reserva, o que a subclasse mantém acaba. O efeito que ficou para depois acontece na hora. O que já aconteceu fica e o que você gastou continua gasto. Trocar não repete o que já passou.</p></div>') });
    for (const q of duplas) blocos.push({ no: el('<div class="lunPoder">' + (r.misto ? '<h3>' + esc(q.classe.nome) + '</h3>' : '') + '<p>Marque qual está em uso. A outra fica de reserva.</p><p>' + [q.sub, q.duasSub.sub].map(s => '<label><input type="checkbox" class="tick" aria-label="' + esc(s.nome) + ' em uso"> ' + esc(s.nome) + '</label>').join(' &nbsp; ') + '</p><p class="lunCampo lunLinha"><small>O que você deixou de ser</small><b data-campo="O que você deixou de ser">' + (esc(q.duasSub.historia) || '&nbsp;') + '</b></p></div>') });
  }
  if (temFolha(h, 'poderes')) for (const g of [...daClasse.flatMap(q => ['classe' + q.g, 'sub' + q.g, ...(q.duasSub ? ['sub2-' + q.g] : [])]), 'povo', 'car', 'meu']) {
    const l = r.poderes.filter(p => p.grupo === g); if (!l.length) continue;
    blocos.push({ titulo: GRUPO[g] });
    for (const p of l) {
      let t = p.nome === 'Espírito do Exílio' && escolhidas.has('elemento') ? p.h.replace(/<table>.*<\/table>/s, '') : p.h; const k = LISTA[p.nome], i = t.search(/<(table|ul)/); if (comPainel && k && escolhidas.has(k) && i > 0) t = t.slice(0, i).replace(/<p><strong>Lista de Infusões<\/strong><\/p>$/, '');
      if (comPainel && p.nome === 'Forma Selvagem') t = t.replace(/Não existe ficha.*?<\/table>/s, '</p>');
      blocos.push({ no: el('<div class="lunPoder"><h3>' + esc(p.nome) + (p.n && g !== 'povo' ? '<small>Nível ' + p.n + '</small>' : '') + '</h3>' + (nomes ? '' : contada(t)) + '</div>') });
    }
  }
  let fimPoderes = null;
  const recBl = comPainel ? escolhasBl() : [];
  /* painel maior que a folha (três classes em nível alto): divide em quantas folhas precisar */
  function dividido(titulo) {
    const [a, ...b] = rec.principal, peca1 = a ? [recurso(a, true)] : [], out = [[]];
    for (let i = 0; i < b.length; i += 2) peca1.push('<div class="lunMeios">' + b.slice(i, i + 2).map(o => recurso(o, false)).join('') + '</div>');
    peca1.push(aliadosHtml(), usosHtml());
    const html = l => '<div class="lunPainel">' + l.join('') + '</div>';
    const cabe = (l, folga = 0) => { const f = pagina('lunPoderes lunSoRec lunAbre', 'x', cabFluxo(titulo, html(l))(true)), u = f.querySelector('.lunPainel'); let y = 0; for (let q = u; q && q !== f; q = q.offsetParent) y += q.offsetTop; const ok = y + u.offsetHeight + folga * mm <= limite(f); f.remove(); folhas.pop(); return ok; };
    /* as escolhas vêm embaixo: sem lugar para elas, começam na folha seguinte */
    const fim = l => recBl.length && !cabe([l], 45) ? [l, ''] : [l];
    if (cabe([painel()])) return fim(painel());
    for (const x of peca1.filter(Boolean)) { const l = out[out.length - 1]; if (l.length && !cabe([...l, x])) out.push([x]); else l.push(x); }
    const h1 = out.map(html); return [...h1.slice(0, -1), ...fim(h1[h1.length - 1])];
  }
  function folhaRecursos() {
    const tit = esc(rec.principal[0]?.nome || 'Recursos'), ps = dividido(tit), ultimo = ps.pop();
    for (const x of ps) pagina('lunPoderes lunSoRec lunAbre', rec.principal[0]?.nome || 'Recursos', cabFluxo(tit, x)(true));
    /* folha só dela: painel grande, escolhas e linhas para anotar */
    fluxo('lunPoderes lunSoRec', rec.principal[0]?.nome || 'Recursos', cabFluxo(tit, ultimo), recBl, a => {
      const t = a.querySelector('.two'), vazio = !recBl.length; if (vazio) t.remove();
      const u = vazio ? a.querySelector('.lunPainel') : t; let y = 0; for (let q = u; q && q !== a; q = q.offsetParent) y += q.offsetTop; y += u.offsetHeight;
      const n = Math.floor((limite(a) - y - 14 * mm) / (7 * mm));
      if (n > 1) { const x = el('<div class="block"><h2>Anotações</h2><div class="ruled" contenteditable="plaintext-only" data-campo="recursos"></div></div>'); a.querySelector('footer').before(x); pautar(x.querySelector('.ruled'), n); }
    });
  }
  /* o painel abre a folha de Poderes. Se tomar quase tudo, ganha a folha só para ele */
  function folhaPoderes() {
    let extra = '';
    if (comPainel && !feito.recursos) {
      const a = pagina('lunPoderes lunAbre', 'x', cabFluxo('Poderes', painel())(true)), u = a.querySelector('.lunPainel'); let y = 0; for (let q = u; q && q !== a; q = q.offsetParent) y += q.offsetTop;
      const resta = limite(a) - y - u.offsetHeight; a.remove(); folhas.pop();
      if (resta < 70 * mm) folhaRecursos(); else { extra = painel(); blocos.unshift(...recBl); }
      feito.recursos = 1;
    }
    if (blocos.length || extra) fimPoderes = fluxo('lunPoderes', 'Poderes', cabFluxo('Poderes', extra), blocos);
  }
  const feito = {};
  function fazPoderes() { if (temFolha(h, 'poderes')) folhaPoderes(); else if (blocos.length) fimPoderes = fluxo('lunPoderes', 'Mais da mesa', cabFluxo('Mais da mesa'), blocos); }

  /* ---------- magias ---------- */
  const m = r.magia;
  function fazMagias() { const ms = m?.varias || (m ? [m] : []), junta = m?.varias; if (m && (m.pm || m.espacos || ms.some(q => q.h.truques.length || q.h.magias.length))) {
    const caixa = (rot, v) => '<div><small>' + rot + '</small><strong>' + v + '</strong></div>', iguais = ms.every(q => q.cd === m.cd && q.ataque === m.ataque && q.atr === m.atr), esp = m.pacto || m;
    const pacto = '<div><small>Espaços · ' + esp.circ + (junta ? 'º' : 'º círculo') + '</small><strong>' + ticks(m.espacos || 0) + '</strong></div>', paga = m.paga ?? m.circ;
    const st = '<div class="stats' + (iguais ? '' : ' varias') + '">' + (iguais ? caixa(NOME[m.atr], sinal(m.mod)) + caixa('CD de magia', m.cd) + caixa('Ataque mágico', sinal(m.ataque)) : ms.map(q => caixa('CD · ' + esc(q.nome), q.cd) + caixa('Ataque · ' + esc(q.nome), sinal(q.ataque))).join('')) +
      (m.espacos && !m.pm ? pacto : junta && m.espacos ? pacto + caixa('PM', m.pm) : caixa('PM', m.pm)) + '</div>' +
      (m.pm ? '<p class="hint lunCusto">Custo em PM' + P + Array.from({ length: paga }, (_, i) => (i + 1) + 'º círculo: <b>' + m.custo[i + 1] + '</b>').join(P + '·' + P) + P + '·' + P + 'Truques: <b>0</b>' + (junta && m.espacos ? '<br>PM pagam magia de Bruxo, e Espaço de Pacto paga magia de outra classe, no ' + esp.circ + 'º círculo.' : '') + '</p>' : '');
    const todas = new Map(), poe = (q, x, marca) => { const a = todas.get(x) || []; if (!a.some(y => y[0] === q.nome)) todas.set(x, [...a, [q.nome, marca]]); };
    for (const q of ms) {
      const deSub = x => { const nome = q.magiasSub?.[x] || (q.soSub ? q.subEmUso : ''); return nome ? 'Com ' + nome + ' em uso' : ''; };
      q.h.truques.forEach(x => poe(q, x, deSub(x)));
      q.sempre.forEach(x => poe(q, x, [R.magias[x]?.c === 0 && deSub(x) ? '' : 'Sempre preparada', deSub(x)].filter(Boolean).join('. ')));
      q.h.magias.forEach(x => poe(q, x, deSub(x))); q.h.grimorio.forEach(x => poe(q, x, 'Só no grimório'));
    }
    const b2 = [];
    for (let k = 0; k <= 10; k++) {
      const l = [...todas].filter(([x]) => R.magias[x]?.c === k).sort((a, b) => a[0].localeCompare(b[0], 'pt')); if (!l.length) continue;
      b2.push({ titulo: k ? k + 'º círculo' : 'Truques' });
      for (const [x, de] of l) {
        const marca = de.map(([n, q]) => [junta && n, q].filter(Boolean).join(': ')).filter(Boolean).join(', ');
        const M = R.magias[x], [, , ...resto] = M.cab.split(' · ');
        b2.push({ no: el('<div class="lunPoder lunFeitico">' + peca(D, magiaDe(M)) + '<h3>' + esc(x) + (marca ? '<small>' + esc(marca) + '</small>' : '') + '</h3><p class="lunCab">' + esc(resto.join(' · ') || M.cab) + '</p>' + (nomes ? '' : M.h) + '</div>') });
      }
    }
    if (!b2.length) b2.push({ no: el('<div class="lunPoder"><p>Nenhuma magia escolhida ainda.</p></div>') });
    fluxo('lunMagias', 'Magias', cabFluxo('Magias', st), b2);
  } }

  /* ---------- história ---------- */
  const d = h.divida;
  const resp = (t, v, q = 2) => '<p><b>' + esc(t) + '</b></p>' + (v ? '<p class="lunResp">' + esc(v).replace(/\n/g, '<br>') + '</p>' : '<div class="ruled" data-linhas="' + q + '" contenteditable="plaintext-only"></div>');
  let ph, pf;
  const bota = html => { const x = el(html); pf.before(x); return x; };
  const alturaEm = (x, a) => { let y = 0, q = x; while (q && q !== a) { y += q.offsetTop; q = q.offsetParent; } return y; };
  const moldura = () => { const e = imagem(h, 'espelho', A); return '<section class="lunEspelho">' + (e ? quadro(e, 'lunNoEspelho') : '') + peca(D, e ? 's/moldura' : 's/espelho') + '<div>' + (e ? '' : '<small>Desenhe o seu herói aqui</small>') + '</div></section>'; };
  const historia = () => {
    const div = parte(h, 'divida') && '<section class="lunContrato">' + peca(D, 's/contrato') + '<div><h2>A dívida</h2>' + resp('Devo a', d.quem, 1) + resp('O que quita', d.quita, 1) + resp('Se eu nunca pagar', d.nunca, 1) + '</div>' + peca(D, 's/lacre', 'lunLacre') + '</section>', esp = parte(h, 'retrato') && moldura();
    const q1 = parte(h, 'pergunta') && '<section>' + (r.classe?.pergunta ? resp(r.classe.pergunta, h.resposta) : resp('Quem é', h.resposta)) + '</section>', q2 = parte(h, 'aparencia') && '<section>' + resp('Aparência', h.aparencia || '') + '</section>';
    const dupla = (a, b, k) => a || b ? bota('<div class="two lunQuem ' + k + (a && b ? '' : ' so') + '">' + (a || '') + (b || '') + '</div>') : null;
    return [dupla(div, esp, ''), dupla(q1, q2, 'lunQuem2'),
      parte(h, 'campanha') ? bota('<div class="block lunNotas"><h2>Notas da campanha</h2>' + (h.notas ? '<p class="lunResp">' + esc(h.notas).replace(/\n/g, '<br>') + '</p>' : '') + '<div class="ruled" contenteditable="plaintext-only" data-campo="campanha"></div></div>') : null].filter(Boolean);
  };
  const fechar = (l, minimo) => {
    ph.querySelectorAll('[data-linhas]').forEach(x => pautar(x, +x.dataset.linhas));
    const rn = l[l.length - 1].querySelector('.lunNotas>.ruled'); if (!rn && !l[l.length - 1].matches('.lunNotas')) return Math.floor((limite(ph) - alturaEm(l[l.length - 1], ph) - l[l.length - 1].offsetHeight) / (7 * mm)) + 2;
    const rr = l[l.length - 1].querySelector('.ruled'), q = Math.floor((limite(ph) - alturaEm(rr, ph)) / (7 * mm));
    if (q >= 2) pautar(rr, q); else if (!minimo) rr.remove();
    return q;
  };
  function fazHistoria() {
    if (!['divida', 'retrato', 'pergunta', 'aparencia', 'campanha'].some(k => parte(h, k))) return;
    /* sobrou lugar embaixo dos poderes? a história mora ali e a ficha fica com uma folha a menos */
    let junto = false;
    if (fimPoderes && h.pag?.historia !== 'propria') {
      ph = fimPoderes; pf = ph.querySelector('footer');
      const l = historia(); l[0].classList.add('lunJunto');
      junto = fechar(l, true) >= 2;
      if (!junto) l.forEach(x => x.remove());
    }
    if (!junto) {
      ph = pagina('lunHist lunAbre', 'História', faixa(fotoClasse) + '<header><div><div class="tag">' + esc(nome) + P + '·' + P + 'Todo mundo deve a alguém</div>' + letreiro('História', 'menor') + '</div></header>');
      pf = ph.querySelector('footer');
      if (h.frase && parte(h, 'frase')) bota('<p class="quote">“' + esc(h.frase.replace(/^[“"]|[”"]$/g, '')) + '”</p>');
      fechar(historia());
    } else fimPoderes.dataset.nome = 'Poderes e história';
  }

  /* ---------- a imagem na folha inteira ---------- */
  function fazImagem() {
    const i = imagem(h, 'inteira', A); if (!i) return;
    pagina('lunInteira', 'Retrato', '<div class="lunMoldura" aria-hidden="true"></div>' + quadro(i, 'lunCartaz') + '<div class="lunPlaca">' + letreiro(esc(nome)) + (h.frase && parte(h, 'frase') ? '<p>' + esc(h.frase) + '</p>' : '') + '</div>');
    const a = folhas[folhas.length - 1], t1 = a.querySelector('h1'); for (let t = 32; t > 9 && (t1.offsetHeight > 19 * mm || t1.scrollWidth > t1.clientWidth); t--) t1.style.fontSize = t + 'pt';
  }
  /* ---------- folhas de anotação ---------- */
  function fazNotas() {
    for (let i = 0, n = Math.min(4, +h.pag?.notas || 1); i < n; i++) {
      const a = pagina('lunNotasF', 'Anotações', faixa(null) + '<header class="lunCont"><div><div class="tag">' + esc(nome) + '</div><h1>Anotações</h1></div></header><div class="block"><div class="ruled" contenteditable="plaintext-only" data-campo="folha"></div></div>'), x = a.querySelector('.ruled');
      pautar(x, Math.floor((limite(a) - alturaEm(x, a)) / (7 * mm)));
    }
  }

  /* ---------- como jogar: para quem nunca abriu o livro ---------- */
  function fazGuia() {
    const g = pagina('lunGuia lunAbre', 'Como jogar', faixa(fotoClasse) + '<header><div><div class="tag">' + esc(nome) + P + '·' + P + 'Para jogar sem ter lido o livro</div>' + letreiro('Como jogar', 'menor') + '</div></header>');
    g.querySelector('footer').before(el('<div class="two lunFluxo"><section></section><section></section></div>'));
    const [s1] = g.querySelector('.lunFluxo').children;
    guia(h, r).forEach(x => s1.append(el('<div class="lunPoder lunPasso">' + peca(D, x.d) + '<h3>' + x.t + '</h3>' + x.h + '</div>')));
    equilibrar(g);
    if ([...g.querySelectorAll('.lunPasso')].some(n => alturaEm(n, g) + n.offsetHeight > limite(g))) { g.querySelector('.lunAmigo')?.remove(); equilibrar(g); }
  }
  function fazDupla() {
    let l = r.golpes ? golpesEmDupla(r).folha : [], resto = [];
    while (l.length) {
      const g = pagina('lunGuia lunAbre', 'Golpes em Dupla', faixa(fotoClasse) + '<header><div><div class="tag">' + esc(nome) + P + '·' + P + 'Dois heróis, um inimigo</div>' + letreiro('Em dupla', 'menor') + '</div></header>');
      g.querySelector('footer').before(el('<div class="two lunFluxo"><section></section><section></section></div>'));
      const [s1, s2] = g.querySelector('.lunFluxo').children, fim = () => { const x = [...s1.children, ...s2.children].map(n => alturaEm(n, g) + n.offsetHeight); return Math.max(...x); };
      l.forEach(x => s1.append(el('<div class="lunPoder lunPasso">' + peca(D, x.d) + '<h3>' + x.t + '</h3>' + x.h + '</div>')));
      equilibrar(g);
      /* faltou pouco para caber numa folha só? A letra diminui um tiquinho */
      const teto = limite(g) - 14;
      if (fim() > teto) { g.classList.add('lunMiudo'); equilibrar(g); if (fim() > teto) { g.classList.remove('lunMiudo'); equilibrar(g); } }
      /* muitas classes ou muitos golpes raros: o que não couber vai para outra folha */
      while (l.length > 1 && fim() > teto) { resto.unshift(l.pop()); const u = [...s2.children].pop() || [...s1.children].pop(); u.remove(); equilibrar(g); }
      l = resto; resto = [];
    }
  }

  /* a História pode dividir a folha com os Poderes, então entra logo depois deles se couber */
  const FAZ = { recursos: () => { if (comPainel && !feito.recursos && (!junta1 || !temFolha(h, 'poderes'))) { feito.recursos = 1; folhaRecursos(); } }, poderes: fazPoderes, magias: fazMagias, historia: fazHistoria, guia: fazGuia, dupla: fazDupla, imagem: fazImagem, notas: fazNotas };
  for (const k of ordem) if (temFolha(h, k) || k === 'poderes') FAZ[k]();
  p1.querySelector('.lunOnde')?.replaceChildren(...(() => { const o = p1.querySelector('.lunOnde'), i = folhas.findIndex(f => f.querySelector('.lunPainel')); if (i > 0) o.innerHTML = o.innerHTML.replace('folha 2', 'folha ' + (i + 1)); return [...o.childNodes]; })());

  folhas.forEach((f, i) => { f.querySelector('footer b').textContent = f.dataset.nome + P + String(i + 1).padStart(2, '0'); });
  return { mascaras, r, folhas };
}
/* O guia rápido, com os números deste herói. Serve à folha e à tela do criador. */
const EXEMPLO = { Acrobacia: 'andar na corda do mastro', 'Adestrar Animais': 'acalmar um cavalo no meio do fogo', Arcanismo: 'entender um círculo riscado no chão', Atletismo: 'escalar um muro', Atuação: 'segurar uma plateia', Enganação: 'mentir para o guarda', Furtividade: 'passar sem ser visto', História: 'saber de quem é o brasão', Intimidação: 'fazer alguém recuar', Intuição: 'sentir que há algo errado na conversa', Investigação: 'achar o fundo falso', Medicina: 'estancar sangue', Natureza: 'saber qual fruta mata', Percepção: 'ouvir o passo atrás da porta', Persuasão: 'convencer sem mentir', Prestidigitação: 'tirar a chave do cinto', Religião: 'reconhecer um rito', Sobrevivência: 'seguir um rastro' };
/* Golpes em Dupla: a versão curta entra em Como jogar, a inteira tem folha própria */
function golpesEmDupla(r) {
  const parte5 = l => l.length > 5 ? [l.slice(0, Math.ceil(l.length / 2)), l.slice(Math.ceil(l.length / 2))] : l.length ? [l] : [];
  const g = r.golpes, li = (x, com) => '<li><b>' + esc(x.nome) + '</b>' + (com ? ', com ' + com : '') + '<b>:</b> ' + x.t + '</li>';
  const preco = 'Os dois gastam a Reação. ' + (g.irmao ? 'Você é Irmão de Armas: risque uma das suas 3 caixas, e ninguém gasta Dado de Vida.' : 'Quem deu o segundo golpe gasta também 1 Dado de Vida, sem curar.'), como = '<p>Feriu um inimigo? Grite <b>“É seu!”</b>. Se um amigo ferir o mesmo inimigo antes do seu próximo turno, ele soma dados ao dano. Quando o segundo golpe é seu, some <b>' + r.pb + 'd6</b>.</p>';
  return {
    curto: '<li class="lunAmigo"><b>Com um amigo:</b> vocês dois feriram o mesmo inimigo? Dá para fazer um <b>golpe em dupla</b>. Está no livro, em Combate.</li>',
    folha: [
      { d: 'arma/espada', t: 'Como fazer', h: como + '<p>O amigo errou? Ninguém paga nada.</p>' },
      { d: 's/gota', t: 'O preço', h: '<p>' + preco + '</p>' },
      { d: 's/raio', t: 'Os limites', h: '<ul><li>Você dá o segundo golpe ' + (g.irmao ? 'até 3 vezes' : '1 vez') + ' por luta.</li><li>Cada golpe da lista sai 1 vez por luta, para o grupo todo.</li><li>Os d6 não dobram no crítico.</li></ul>' },
      { d: 's/estrela', t: 'Escolham um destes', h: '<ul>' + g.gerais.map(x => li(x)).join('') + '</ul>' },
      ...parte5(g.pares).map((l, i) => ({ d: 's/coracao', t: i ? 'Mais Golpes do Par' : 'Ou o Golpe do Par', h: (i ? '' : '<p>Só se o amigo for da classe certa.</p>') + '<ul>' + l.map(x => li(x, x.com.join(' ou '))).join('') + '</ul>' })),
      ...parte5(g.raros).map((l, i) => ({ d: 's/lacre', t: i ? 'Mais golpes raros' : 'Ou um golpe raro do grupo', h: '<ul>' + l.map(x => '<li><b>' + esc(x.nome) + ':</b> <em>Precisa: ' + esc(x.pede) + '</em> ' + x.t + '</li>').join('') + '</ul>' })),
      ...(g.combos ? [
        { d: 's/mesa', t: 'A mesa inteira', h: '<p>A dupla acertou? Quem mais ferir o mesmo inimigo antes do próximo turno de quem gritou também soma: você, <b>' + r.pb + 'd6</b>.</p><ul><li>Cada um gasta a Reação e 1 Dado de Vida e diz uma palavra do nome do golpe.</li><li>1 vez por descanso longo, para o grupo. Não gasta o seu segundo golpe da luta.</li></ul>' },
        { d: 'r/elo', solto: 1, t: 'Uma coisa puxa a outra', h: '<p>Um herói deixa o inimigo assim, e outro aproveita até o fim do próximo turno do primeiro. Não custa nada. 1 vez por rodada, para o grupo. Vale o maior PB dos dois, sem dobrar no crítico.</p><ul>' + g.combos.map(([a, b, c]) => '<li><b>' + a + ' + ' + b + ':</b> ' + c + '</li>').join('') + '</ul>' }] : [])] };

}
function guia(h, r) {
  const m = r.magia, a = r.ataques.filter(x => !x.ligado && !x.emUso).reduce((x, y) => y.ataque > x.ataque ? y : x), per = r.per.linhas.reduce((x, y) => y.b > x.b ? y : x);
  const lista = l => l.length ? l.map(x => '<b>' + esc(x) + '</b>').join(', ') : '';
  const usa = re => lista([...new Set(r.poderes.filter(p => re.test(p.h.replace(/<[^>]+>/g, ' '))).map(p => p.nome))].slice(0, 5));
  const bonus = usa(/A[çc][ãa]o B[ôo]nus/), reacao = usa(/\bRea[çc][ãa]o\b/);
  const mais = n => !n ? 'não some nada' : (n < 0 ? 'tire ' : 'some ') + '<b>' + Math.abs(n) + '</b>';
  return [
    { d: 's/estrela', t: 'Quando algo pode dar errado', h: '<p>Diga o que você quer fazer. O Mestre diz qual número da ficha usar. Role o dado de 20 lados (<b>1d20</b>) e some esse número. Igualou ou passou a dificuldade (<b>CD</b>)? Deu certo.</p><p>Exemplo com você: para ' + EXEMPLO[per.nome] + ', role 1d20 e ' + mais(per.b) + ' (' + esc(per.nome) + ').</p>' },
    { d: 's/bota', t: 'No seu turno, na luta', h: '<ul><li><b>Movimento:</b> ande até ' + esc(String(r.desl)) + (r.deslDentro ? ' fora do Domínio e ' + esc(r.deslDentro) + ' dentro' : '') + '.</li><li><b>1 Ação:</b> atacar' + (m ? ', conjurar' : '') + ', correr, se esconder ou ajudar alguém.</li><li><b>1 Ação Bônus:</b> só quando um poder' + (m ? ' ou magia' : '') + ' pedir.' + (bonus ? ' Leia ' + bonus + '.' : '') + '</li><li><b>1 Reação:</b> uma resposta rápida, até no turno dos outros.' + (reacao ? ' Leia ' + reacao + '.' : '') + '</li>' + (r.golpes ? golpesEmDupla(r).curto : '') + '</ul>' },
    { d: armaDe(a.nome), t: 'Para atacar', h: '<p>Com ' + esc(a.nome.toLowerCase()) + ': role 1d20 e ' + mais(a.ataque) + '. Igualou ou passou a CA do inimigo? Acertou. Role <b>' + esc(a.dano) + '</b> de dano.</p><p>Tirou 20 no dado? Acerta, e é um golpe crítico: chame o Mestre. Tirou 1? Erra.</p>' },
    ...(m ? [{ d: 'magia/estrela', t: 'Para fazer magia', h: '<p><b>Truques</b> são de graça, use à vontade. ' + (m.pm ? 'As outras magias gastam <b>PM</b>, os Pontos de Magia. Você tem <b>' + m.pm + '</b>, e o custo está na folha de Magias. ' : m.espacos ? 'As outras magias gastam um <b>espaço</b>. Você tem <b>' + m.espacos + '</b>. ' : '') + '</p><p>Se a magia pede ataque, role 1d20 e ' + (m.varias ? 'o <b>ataque</b> da classe dela' : mais(m.ataque)) + '. Se ela pede resistência, é o alvo que rola, contra a ' + (m.varias ? '<b>CD</b> da classe dela. Os números estão na folha de Magias' : 'sua CD <b>' + m.cd + '</b>') + '.</p>' + '<p>Magia com <b>concentração</b>: só uma por vez. Sofreu dano? Faça um teste de Constituição para não perder.</p>' }] : []),
    { d: 's/coracao', t: 'Quando acertam você', h: '<p>O inimigo precisa tirar <b>' + r.ca + '</b> ou mais para acertar: essa é a sua <b>CA</b>. O dano sai dos seus <b>PV</b>. Você tem <b>' + (r.pv ?? '?') + '</b>.</p><p>Chegou a 0? Você cai. Em cada turno seu, role 1d20 puro. 11 ou mais é um coração, 10 ou menos é uma caveira. Com três corações, você para de rolar. Com três caveiras, morre. Qualquer cura põe você de pé.</p>' },
    { d: 's/mochila', t: 'Para descansar', h: '<ul><li><b>Curto, 1 hora:</b> gaste Dados de Vida. Cada um cura ' + (r.misto ? 'o que o dado rolar' : '1' + esc(r.classe?.dado || 'd8')) + (r.M.con ? ' e ' + mais(r.M.con) : '') + '.</li><li><b>Longo, 8 horas:</b> voltam todos os PV' + (m?.pm ? ', os PM' : '') + ' e os poderes. Precisa de comida, água e lugar para deitar.</li></ul>' },
    { d: 's/olho', t: 'Palavras da ficha', h: '<ul><li><b>Vantagem:</b> role dois d20 e fique com o maior.</li><li><b>Desvantagem:</b> role dois e fique com o menor.</li><li><b>Teste de resistência (Resist.):</b> 1d20 e o número do atributo, para escapar de algo ruim.</li><li><b>Proficiência (PB):</b> o quanto você treinou. Já está somada onde precisa.</li><li><b>Iniciativa:</b> role no começo da luta. Quem tira mais age primeiro.</li><li><b>1d8, 2d6:</b> quantos dados rolar e de quantos lados.</li></ul>' },
  ];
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
/* encaixa a imagem num retângulo com as mesmas contas do CSS: posição, zoom e tom */
function pousa(im, w, h, lun, recorte) {
  const c = nova(w, h), g = c.getContext('2d'), q = im.parentElement, [px, py] = im.style.objectPosition.split(' ').map(v => parseFloat(v) / 100), zoom = +(im.style.transform.match(/scale\((.*?)\)/)?.[1] || 1);
  const z = Math[q.matches('.cabe') ? 'min' : 'max'](w / im.naturalWidth, h / im.naturalHeight), W = im.naturalWidth * z, H = im.naturalHeight * z;
  const poe = () => g.drawImage(im, w * px * (1 - zoom) + (w - W) * px * zoom, h * py * (1 - zoom) + (h - H) * py * zoom, W * zoom, H * zoom);
  const tom = q.matches('.tom-pb') ? '#808080' : q.matches('.tom-classe') ? lun : '';
  poe();
  if (tom) { g.globalCompositeOperation = 'color'; g.fillStyle = tom; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; poe(); }
  g.globalCompositeOperation = 'source-over'; return c;
}
/* imagem no quadro, no cartaz ou recortada, no tamanho de impressão */
async function pintaImg(q) {
  const im = q.querySelector('.lunArte'); await im.decode().catch(() => {}); if (!im.naturalWidth) return null;
  const lw = q.offsetWidth, lh = q.offsetHeight, lun = rgb(getComputedStyle(q).getPropertyValue('--lun').trim()), recorte = q.matches('.lunRecorte'), chave = ['q', lw, lh, q.className, im.style.cssText, im.src, lun].join('|');
  if (telas.has(chave)) return { chave, tela: telas.get(chave), recorte };
  const e = Math.min(1654 / 794, 2.09), tela = pousa(im, Math.round(lw * e), Math.round(lh * e), lun);
  if (!recorte) { const g = tela.getContext('2d'); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, tela.width, tela.height); }
  if (telas.size > 24) telas.clear();
  telas.set(chave, tela); return { chave, tela, recorte };
}
async function pinta(el) {
  const cs = getComputedStyle(el), im = el.querySelector('.lunArte'), mold = el.matches('.lunMoldura'), lw = el.offsetWidth, lh = el.offsetHeight;
  const valor = v => cs.getPropertyValue(v).match(/url\(["']?(.*?)["']?\)/)?.[1];
  const fundo = rgb(cs.getPropertyValue(mold ? '--lun' : 'background-color')), corte = valor(mold ? '--m-moldura' : '--m-borda');
  const chave = [mold, fundo, lw, lh, im?.offsetHeight, im?.style.cssText, im?.parentElement.className, rgb(cs.getPropertyValue('--lun')), im?.src, corte].join('|');
  if (telas.has(chave)) return { chave, tela: telas.get(chave) };
  const w = mold ? 1100 : 1654, h = Math.round(w * lh / lw), e = w / lw, c = nova(w, h), g = c.getContext('2d');
  g.fillStyle = fundo; g.fillRect(0, 0, w, h);
  if (im) await im.decode().catch(() => {});
  if (im?.naturalWidth) {
    const iw = Math.round(im.offsetWidth * e), ih = Math.round(im.offsetHeight * e), a = pousa(im, iw, ih, rgb(cs.getPropertyValue('--lun').trim())), ga = a.getContext('2d');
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
  for (const el of [...folhas].flatMap(f => [...f.querySelectorAll('.lunFaixa,.lunMoldura,.lunImg:not(.lunFaixa .lunImg)')])) {
    if (!el.offsetWidth) continue;
    const q = el.matches('.lunImg') ? await pintaImg(el) : await pinta(el); if (!q) continue;
    let i = el.querySelector(':scope>.lunPronta');
    if (!i) { i = document.createElement('img'); i.className = 'lunPronta'; i.alt = ''; el.append(i); }
    i.src = q.recorte ? q.tela.toDataURL('image/png') : q.tela.toDataURL('image/jpeg', .84); await i.decode().catch(() => {}); el.classList.add('lunFeita');
  }
}

raiz.LunFolha = { rosto, FOLHAS, temFolha, parte, imagem, quadro, guia, golpesEmDupla, EXEMPLO, peca, armaDe, magiaDe, pinta, pintaImg, prontas, desenhar, artes, CORES, LUA };
})(window);

/* Criador de ficha de Lunária: uma pergunta por tela, para quem nunca leu o livro. */
(function (raiz) {
'use strict';
const L = raiz.LunRegras, { ATR, NOME, sinal, esc, texto, semAcento, numero } = L;
const CHAVE = 'lunaria-fichas-v1';
const PASSOS = [['jeito', 'Jeito'], ['classe', 'Classe'], ['caminho', 'Caminho'], ['povo', 'Povo'], ['passado', 'Passado'], ['talentos', 'Perícias'], ['corpo', 'Corpo e mente'], ['equip', 'Equipamento'], ['magias', 'Magias'], ['escolhas', 'Escolhas'], ['nome', 'Nome'], ['divida', 'Dívida'], ['ficha', 'Ficha']];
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
const JEITOS = [
  { id: 'frente', nome: 'Entro na frente e bato', t: 'Aguenta pancada e protege os outros.', d: 'arma/espada', c: ['guerreiro', 'barbaro', 'paladino'] },
  { id: 'longe', nome: 'Acerto de longe', t: 'Flecha, faca ou raio, sem chegar perto.', d: 'arma/arco', c: ['ladino', 'patrulheiro', 'bruxo'] },
  { id: 'sombra', nome: 'Passo sem ninguém ver', t: 'Fechadura, telhado, sombra.', d: 'arma/adaga', c: ['ladino', 'monge', 'patrulheiro'] },
  { id: 'magia', nome: 'Uso magia', t: 'Fogo, sono, escudo, ilusão.', d: 'magia/fogo', c: ['bruxo', 'mago', 'feiticeiro'] },
  { id: 'cura', nome: 'Cuido de quem se machuca', t: 'Cura, bênção e proteção.', d: 'magia/cura', c: ['clerigo', 'paladino', 'druida'] },
  { id: 'fala', nome: 'Convenço o guarda', t: 'Conversa, canta, engana.', d: 'magia/mente', c: ['bardo', 'bruxo', 'ladino'] },
  { id: 'invento', nome: 'Construo uma saída', t: 'Ferramenta, elixir, engenhoca.', d: 'arma/martelo', c: ['artifice', 'mago'] },
  { id: 'estranho', nome: 'Faço algo que ninguém entende', t: 'Poderes raros, para quem quer desafio.', d: 'magia/sombra', c: ['monge', 'avatar', 'andarilho-do-vazio'] },
  { id: 'nada', nome: 'Não sei ainda', t: 'Mostramos as classes mais fáceis.', d: 's/olho' }];
const PARA = { for: 'Bater, erguer, agarrar, carregar.', des: 'Desviar, atirar, sumir, agir antes.', con: 'Aguentar. Dá mais PV.', int: 'Lembrar, deduzir, estudar.', sab: 'Perceber, intuir, resistir com a cabeça.', car: 'Convencer, mandar, mentir, brilhar.' };
/* da mais útil para a menos, para quem ainda não sabe escolher */
const UTEIS = ['Percepção', 'Furtividade', 'Persuasão', 'Atletismo', 'Investigação', 'Intuição', 'Acrobacia', 'Sobrevivência', 'Arcanismo', 'Medicina', 'Intimidação', 'Enganação', 'Prestidigitação', 'História', 'Natureza', 'Atuação', 'Religião', 'Adestrar Animais'];
/* as palavras do livro, em uma frase. Tocar nelas abre a explicação */
const TERMOS = [
  ['PV', 'Pontos de Vida', 'Quanto você aguenta. O dano tira PV. Chegou a 0, você cai.', 'PV'],
  ['PV temporários', 'PV temporários', 'Vida de empréstimo. O dano gasta esses primeiro. Eles não se somam: fique com o maior valor.', 'PV temporári[oa]s'],
  ['CA', 'Classe de Armadura', 'O número que o inimigo precisa tirar no dado para acertar você. Quanto maior, melhor.', 'CA'],
  ['CD', 'Classe de Dificuldade', 'O número que você precisa tirar para dar certo. Quem decide é o Mestre.', 'CD'],
  ['PB', 'Bônus de Proficiência', 'O quanto você treinou. Soma no que o seu herói sabe fazer. Na ficha já está somado.', 'PB|Bônus de Proficiência|[Pp]roficiência'],
  ['PM', 'Pontos de Magia', 'O fôlego para fazer magia. Cada magia gasta alguns. Eles voltam no descanso longo.', 'PM'],
  ['d20', 'Dados', 'd20 é o dado de 20 lados, o mais usado. 1d8 é um dado de 8 lados, 2d6 são dois dados de 6. Não tem dados? Qualquer aplicativo de rolar dados serve.', '\\d*d(?:4|6|8|10|12|20)'],
  ['Vantagem', 'Vantagem', 'Role dois d20 e fique com o maior.', 'Vantagem'],
  ['Desvantagem', 'Desvantagem', 'Role dois d20 e fique com o menor.', 'Desvantagem'],
  ['Ação', 'Ação', 'No seu turno você tem uma: atacar, conjurar, correr, se esconder ou ajudar.', 'Ação(?! Bônus)'],
  ['Ação Bônus', 'Ação Bônus', 'Uma coisa rápida a mais no seu turno. Só existe quando um poder diz que ela serve para algo.', 'Ação Bônus'],
  ['Reação', 'Reação', 'Uma resposta rápida, que pode ser no turno dos outros. Você tem uma até o seu próximo turno.', 'Reação'],
  ['Teste de resistência', 'Teste de resistência', 'Quando algo ruim vem até você: role 1d20 e some o número do atributo, para escapar.', '[Tt]estes? de [Rr]esistência|[Rr]esistências?(?= de)|TR'],
  ['Dado de Vida', 'Dado de Vida', 'O dado que diz quanta vida a sua classe tem. No descanso curto, você gasta esses dados para se curar.', 'Dados? de Vida'],
  ['Descanso curto', 'Descanso curto', 'Uma hora parado. Você se cura com os Dados de Vida, e alguns poderes voltam.', '[Dd]escansos? curtos?'],
  ['Descanso longo', 'Descanso longo', 'Oito horas, uma vez por dia. Voltam todos os PV, os PM e os poderes.', '[Dd]escansos? longos?'],
  ['Truque', 'Truque', 'Magia pequena que não gasta nada. Use quantas vezes quiser.', '[Tt]ruques?'],
  ['Concentração', 'Concentração', 'Algumas magias pedem a sua atenção para durar. Só uma por vez. Sofreu dano? Faça um teste de Constituição para não perder.', '[Cc]oncentração'],
  ['Círculo', 'Círculo', 'O tamanho da magia. As de 1º círculo são as menores. Subindo de nível, você aprende as maiores.', '\\d+º círculo'],
  ['Predileto', 'Predileto', 'O atributo mais forte do seu herói. Ele pode subir mais que os outros.', 'Prediletos?'],
  ['Crítico', 'Golpe crítico', 'Tirou 20 no dado ao atacar: acerta e machuca bem mais.', '[Cc]ríticos?'],
  ['Slots', 'Slots', 'O espaço que um item ocupa. Carregou demais, anda mais devagar.', '[Ss]lots?'],
  ['po', 'Peças de ouro (po)', 'O dinheiro de Lunária.', 'po'],
  ['Mestre', 'Mestre', 'A pessoa que conta a história, faz os inimigos e diz qual é a dificuldade.', 'Mestre'],
];
const primeira = t => t ? t[0].toUpperCase() + t.slice(1) : '';
const dado = n => 1 + Math.floor(Math.random() * n);
const copia = o => JSON.parse(JSON.stringify(o));
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* mais de uma classe: garante o atributo que cada uma pede, tirando de quem não faz falta */
function cumpre(R, h) {
  if (!h.outras.length) return; const V = () => R.calc({ ...h, evol: {} }).V, usa = new Set([h.pred]), quer = [];
  for (const v of R.vistas(h)) { const p = R.pede(v.classe, v.sub); if (!p) continue; const l = p.um ? [p.um.slice().sort((a, b) => V()[b] - V()[a])[0]] : p.l; for (const a of l) { usa.add(a); quer.push([a, p.n]); } }
  for (const [a, n] of quer) while (V()[a] < n) { const x = V(), de = ATR.filter(b => !usa.has(b) && h.base[b] > 3).sort((b, c) => x[c] - x[b] || (b === 'con') - (c === 'con'))[0]; if (!de) return; h.base[de]--; h.base[a]++; }
}
function distribuir(R, h) { sugere(R, h); cumpre(R, h); }
function sugere(R, h) {
  for (const a of ATR) h.base[a] = 9;
  /* o Avatar luta e conjura com o Foco: é nele que os pontos entram. Os outros ficam em 9, por causa da Harmonia. Ficha antiga segue como foi feita */
  if (h.classe === 'avatar') { h.foco ||= 'sab'; if (h.auto?.sug === 2) h.pred = h.foco; }
  const pl = R.predLista(h); if (!pl.includes(h.pred)) h.pred = pl[0] || '';
  const p = R.povos[h.povo], pr = h.pred; if (!pr) return;
  if (p?.livre.length && !(p.id === 'humano' && h.mais.modo === 'todos')) { const l = p.livre.slice(); if (l.includes(2) && !p.mais[pr]) h.mais.m2 = pr; for (const n of l) { if (n === 2 && h.mais.m2 === pr) continue; const o = [pr, 'con', 'des', 'sab', 'car', 'int', 'for'].find(a => !p.mais[a] && !(n === 1 && h.mais.m2 === a)); h.mais['m' + n] = o; } }
  if (h.classe === 'avatar') return;
  const falta = 16 - R.calc({ ...h, nivel: 1, outras: [] }).V[pr], ordem = ['int', 'car', 'for', 'sab', 'des', 'con'].filter(a => a !== pr);
  if (/^(clerigo|paladino|guerreiro|barbaro|druida|patrulheiro|ladino|avatar)$/.test(h.classe) || R.povos[h.povo]?.mais.for) ordem.splice(ordem.indexOf('for'), 1);
  let q = Math.max(0, falta); h.base[pr] += q;
  for (let v = 0; q > 0 && v < 3; v++) for (const a of ordem.slice(0, v ? 3 : 5)) if (q > 0) { h.base[a]--; q--; }
  if (q > 0) for (const a of ['int', 'car', 'for']) while (q > 0 && a !== pr && h.base[a] > 5) { h.base[a]--; q--; }
}

/* As alternativas trocam pontos da divisão inicial e preservam o Predileto. */
function divisoes(R, h) {
  const inicial = { ...h, base: { ...h.base }, mais: { ...h.mais } };
  distribuir(R, inicial);
  const atual = R.calc(h), eq = R.calc(inicial), avisos = new Set(atual.avisos);
  const valida = (x, r) => R.predLista(x).includes(x.pred) && !r.saldo &&
    ATR.every(a => x.base[a] >= 3 && r.V[a] <= r.teto[a]) &&
    (!r.misto || R.vistas(x).every(v => R.pede(v.classe, v.sub)?.ok(r.V) ?? true)) &&
    r.avisos.every(a => avisos.has(a));
  if (!valida(inicial, eq)) return [];
  const lista = [{ id: 'equilibrado', nome: 'Equilibrado', texto: 'É a divisão inicial. Mantém o forte da classe e distribui o restante.', heroi: inicial }];
  const efeitos = [
    ['con', 'Aguenta mais', 'mais fôlego para aguentar dano'],
    ['des', 'Mais ágil', 'mais agilidade para agir e se esquivar'],
    ['int', 'Mais esperto', 'mais facilidade para investigar e lembrar'],
    ['sab', 'Mais atento', 'mais facilidade para perceber perigo'],
    ['car', 'Mais convincente', 'mais facilidade para convencer'],
    ['for', 'Mais forte', 'mais força para esforço físico']
  ];
  for (const [a, nome, ganho] of efeitos) {
    if (a === inicial.pred || a === inicial.pred2 || eq.V[a] + 2 > eq.teto[a]) continue;
    const doadores = ['int', 'car', 'for', 'sab', 'des', 'con'].filter(d => d !== a && d !== inicial.pred && d !== inicial.pred2 && inicial.base[d] >= 5);
    for (const d of doadores.sort((x, y) => eq.V[y] - eq.V[x])) {
      const x = { ...inicial, base: { ...inicial.base, [a]: inicial.base[a] + 2, [d]: inicial.base[d] - 2 } };
      const r = R.calc(x);
      if (r.M[a] <= eq.M[a] || r.M[d] >= eq.M[d] || !valida(x, r)) continue;
      lista.push({ id: a, nome, texto: 'Ganha ' + ganho + ' (+' + (r.M[a] - eq.M[a]) + ' no dado de ' + NOME[a] + ') e perde ' + (eq.M[d] - r.M[d]) + ' no dado de ' + NOME[d] + '.', heroi: x });
      break;
    }
    if (lista.length === 3) break;
  }
  return lista;
}
const BOAS = ['Faísca Teimosa', 'Mãozinha', 'Luz de Casa', 'Ponto de Costura', 'Roupa de Retalho', 'Porta Fechada', 'Purpurina', 'Faro de Magia', 'Graça à Mesa', 'Vai Buscar!', 'Sono Falador', 'Amizade Inventada', 'Cama de Gato', 'Deve Ser o Vento', 'Fogueira do Exílio', 'Pedágio', 'Sem os Pés no Chão', 'Hora Emprestada'];
const segundos = (R, h) => {
  const lista = [...new Set(R.vistas(h).flatMap(v => R.predLista(v)))];
  return lista.length > 1 ? lista : ATR;
};
const conjurosDe = r => r.magia?.varias || (r.magia ? [r.magia] : []);
const casaDeNivel = (h, k) => k == null ? h : h.outras[k];
const opcaoNivel = (valor, nome = valor, html = '') => ({ valor, nome, html });

/* As escolhas antigas são a base imutável de cada prévia. Só as vagas novas recebem sugestões. */
function subirNivel(R, original, classe = original.classe, pedidos = {}, antes = R.calc(original)) {
  const vistas = R.vistas(original), velha = vistas.find(v => v.classe === classe);
  if (!original.classe || !velha || original.nivel >= 25) return null;
  const h = copia(original), escolhas = [], atributos = a => opcaoNivel(a, NOME[a]);
  const avisosAntes = new Set(antes.avisos.map(chaveAviso));
  const avisoNovo = a => !avisosAntes.has(chaveAviso(a));
  h.nivel = +h.nivel + 1;
  const casa = casaDeNivel(h, velha.k), n = +velha.nivel + 1;
  if (velha.k != null) casa.nivel = n;
  if (vistas.length > 1) {
    h.quando ||= {};
    const guardar = (c, k) => {
      const id = c + k;
      h.quando[id] ||= R.chegada(original, c, k).n;
    };
    for (const v of vistas) guardar(v.classe, 1);
    if (vistas.some(v => v.classe === 'mago' && v.nivel >= R.C.dominio.mago)) guardar('mago', R.C.dominio.mago);
    for (const d of R.duplas(original)) {
      guardar(d.c, d.k);
      const grupo = /^(guerreiro|paladino)$/.test(d.c) ? 'guerreiro' : 'ladino';
      h.quando['dupla-' + grupo + d.k] = d.c;
    }
    h.quando[classe + n] ||= h.nivel;
  }

  let r;
  const calc = () => r ||= R.calc(h);
  const escolher = (id, nome, opcoes, aplicar, dica = '') => {
    if (!opcoes.length) return;
    const valor = (opcoes.find(o => o.valor === pedidos[id]) || opcoes[0]).valor;
    escolhas.push({ id, nome, opcoes, valor, dica });
    aplicar(valor);
    r = null;
  };
  const campoNovo = (id, nome, dica, aplicar, sugestao = '') => {
    const valor = pedidos[id] ?? sugestao;
    escolhas.push({ id, nome, valor, dica });
    aplicar(valor);
    r = null;
  };
  const porEm = (id, nome, lista, q, opcoes, dica) => {
    for (let i = 0; i < q; i++) {
      const ops = opcoes();
      if (!ops.length) break;
      escolher(id + '-' + i, q > 1 ? nome + ' (' + (i + 1) + ' de ' + q + ')' : nome, ops, v => lista.push(v), dica);
    }
  };
  const vantagem = calc().classes.find(c => c.id === classe), caminhoAntes = R.caminho(velha);
  if (casa.duasSub?.sub && !casa.duasSub.nivel && !caminhoAntes.niveis.some(k => k <= velha.nivel) && caminhoAntes.niveis.includes(n)) {
    escolher('desvio', 'Começar a segunda subclasse?', [opcaoNivel('nao', 'Continuar no caminho atual'), opcaoNivel('sim', 'Começar agora')],
      v => { if (v === 'sim') casa.duasSub.nivel = n; });
  }
  const caminho = R.caminho(R.vistas(h).find(v => v.classe === classe));
  const proximo = caminho.passos.find(p => p.em === n && p.ops.length > 1 && !p.escolha);
  if (proximo) escolher('subclasse', 'De qual caminho vem o próximo poder?', proximo.ops.map(([v, nome]) => opcaoNivel(v, nome)),
    v => { (casa.duasSub.escolhas ||= {})[n] = v; });
  if (!casa.estilo && n === L.ESTILO_NIVEL[classe]) {
    const usados = vistas.filter(v => v.nivel >= L.ESTILO_NIVEL[v.classe]).map(v => v.estilo);
    const nome = classe === 'patrulheiro' ? 'Arqueria' : 'Defesa';
    escolher('estilo', 'Estilo de Luta', [...new Set([nome, ...L.ESTILOS])].filter(e => !usados.includes(e)).map(e => opcaoNivel(e)), v => { casa.estilo = v; });
  }
  if (h.nivel === 10 && !h.pred2) escolher('pred2', 'Seu segundo atributo forte', segundos(R, h).filter(a => a !== h.pred).map(atributos), v => {
    h.pred2 = v;
    (h.quando ||= {}).pred2 = h.nivel;
  });
  if (n === 21 && classe === 'andarilho-do-vazio' && vantagem.sub?.ancora === 'con' && !h.ascensao) {
    escolher('ascensao', 'Ascensão Épica. +4 em Constituição e em qual outro atributo?', ATR.filter(a => a !== 'con').map(atributos), v => { h.ascensao = v; });
  }
  if (calc().avisos.some(a => avisoNovo(a) && a.includes('Treino de Marinheiro'))) {
    escolher('mar', 'Atributo do Treino de Marinheiro', ['des', 'sab'].map(atributos), v => { h.mar.a = v; });
  }

  const evolAntes = new Set(R.evolucoes(original).map(e => e.id));
  for (const e of R.evolucoes(h)) {
    if (evolAntes.has(e.id) || h.evol[e.id] || !R.evolucoes(h).some(o => o.id === e.id)) continue;
    const agora = calc(), ord = [...new Set([h.classe === 'avatar' && h.foco, h.pred, h.pred2, 'con', 'des', 'sab', ...ATR].filter(Boolean))];
    const cabe = a => agora.V[a] < agora.teto[a];
    const distintos = h.classe === 'avatar' && [3, 4, 7, 8].includes(e.n);
    const usados = R.evolucoes(h).filter(o => o.n === e.n && h.evol[o.id]?.t === 'atr').map(o => h.evol[o.id].v);
    const ops = e.tipo === 'car' ? [] : ord.filter(a => cabe(a) && (!distintos || !usados.includes(a))).map(a => opcaoNivel('atr:' + a, '+1 em ' + NOME[a]));
    if (e.tipo !== 'atr') {
      const povo = agora.povo ? semAcento(agora.povo.nome.split(' ')[0]).slice(0, 5) : '~';
      const extras = [...R.C.dosPovos, ...R.C.mutacoes].filter(c => !c.pre || semAcento(c.pre).includes(povo));
      const usadas = Object.values(h.evol).filter(x => x.t === 'car').map(x => x.v);
      for (const c of [...R.C.caracteristicas, ...extras, ...R.intersDe(h)]) {
        const a = R.sobe(h, c.nome);
        if (a.length && !usadas.includes(c.nome) && !a.some(cabe)) continue;
        ops.push(opcaoNivel('car:' + c.nome, c.nome, c.h));
      }
      const grau = R.grauEm(h, e);
      if (grau) ops.push(opcaoNivel('grau:1', 'Domínio Pessoal, Grau ' + grau));
    }
    escolher(e.id, e.tipo === 'atr' ? 'Onde pôr +1?' : e.tipo === 'car' ? 'Qual Característica você quer?' : 'Quer +1 em um atributo ou uma Característica?', e.tipo === 'car' && ops.length ? [opcaoNivel('depois', 'Escolher depois'), ...ops] : ops,
      valor => { if (valor === 'depois') return; const i = valor.indexOf(':'); h.evol[e.id] = { t: valor.slice(0, i), v: valor.slice(i + 1) }; });
    const x = h.evol[e.id];
    const g = x?.t === 'car' && R.ganhos(h).find(g => g.id === e.id);
    if (g && (g.mais || g.nome === 'Resiliente')) {
      const ops = ord.filter(a => R.sobe(h, x.v).includes(a) && (!g.mais || cabe(a))).map(atributos);
      if (ops.length > 1 || !g.a) escolher(e.id + '-atributo', g.nome === 'Resiliente' ? 'Em qual atributo você resiste melhor?' : 'Em qual atributo entra o +1?', ops, a => { x.a = a; });
    }
  }

  if (calc().dominio && !antes.dominio) {
    if (!h.dominio.ancora) campoNovo('ancora', 'Qual é a âncora do seu Domínio?', 'Pode dar outro nome ao objeto.', v => { h.dominio.ancora = v.trim(); }, 'Meu amuleto');
    const linhas = R.C.dominio.ancoras.map(a => opcaoNivel(String(a[2]), a[0] + '. ' + a[2] + (a[2] > 1 ? ' poderes' : ' poder')));
    if (!original.dominio.ancora) escolher('linha', 'O que quebra a âncora?', linhas.sort((a, b) => Number(b.valor === h.dominio.linha) - Number(a.valor === h.dominio.linha)), v => { h.dominio.linha = v; });
  }
  const quantidade = (novo, velho, ja) => Math.max(0, (novo || 0) - Math.max(velho || 0, ja));
  const opcoesAntigas = new Map(antes.opcoes.map(e => [e.k, e.q]));
  const opcoesDaClasse = k => {
    const e = calc().opcoes.find(e => e.k === k);
    if (!e) return;
    const tem = h.opcoes?.[k] || [];
    const q = quantidade(e.q, opcoesAntigas.get(k), tem.length);
    if (!q) return;
    (h.opcoes ||= {})[k] = tem;
    porEm(k, e.nome, tem, q, () => {
      const ops = e.ops.filter(o => !tem.includes(o.nome) &&
        (k !== 'maos' || (!e.ops.some(p => p.de === o.de && tem.includes(p.nome)) && (o.nome !== 'Nota de Margem' || calc().per.linhas.some(p => p.grau && /^(Arcanismo|História|Investigação|Religião)$/.test(p.nome))))));
      return [...new Set([...e.boas, ...ops.map(o => o.nome)])].flatMap(nome => {
        const o = ops.find(o => o.nome === nome);
        return o ? [opcaoNivel(nome, nome, '<p>' + esc(texto(String(o.t || ''))) + '</p>')] : [];
      });
    }, e.dica);
  };
  for (const k of ['dadiva', 'maos', 'elemento', 'domEvol']) opcoesDaClasse(k);
  for (const { k } of calc().opcoes) if (!['dadiva', 'maos', 'elemento', 'domEvol', 'invocacoes'].includes(k)) opcoesDaClasse(k);
  if (calc().dominio?.duas && !antes.dominio?.duas && !h.dominio.frase2) {
    campoNovo('frase2', 'A segunda frase do Domínio', '', v => { h.dominio.frase2 = v; });
  }
  const P = calc().per;
  const ordemPer = l => l.slice().sort((a, b) => UTEIS.indexOf(a.nome) - UTEIS.indexOf(b.nome) - 4 * (calc().M[a.atr] - calc().M[b.atr]));
  for (const [k, novo, velho, nome, vale] of [
    ['per', P.q, antes.per.q, 'Perícia da classe', p => !p.grau && P.lista.includes(p.nome)],
    ['perLivres', P.livres, antes.per.livres, 'Perícia livre', p => !p.grau],
    ['esp', P.esp, antes.per.esp, 'Especialização de perícia', p => p.grau === 1]
  ]) {
    porEm(k, nome, h[k], quantidade(novo, velho, h[k].length), () => {
      const p = calc().per, ops = ordemPer(p.linhas.filter(vale));
      if (k === 'esp' && !h.esp.some(x => p.margem?.includes(x))) ops.sort((a, b) => Number(!!p.margem?.includes(b.nome)) - Number(!!p.margem?.includes(a.nome)));
      return ops.map(p => opcaoNivel(p.nome));
    }, k === 'esp' ? 'Nesta perícia, seu treino conta em dobro.' : '');
  }

  const pesos = x => BOAS.includes(x) ? BOAS.indexOf(x) : BOAS.length;
  for (const m of conjurosDe(calc())) {
    const ant = conjurosDe(antes).find(a => a.k === m.k);
    const x = casaDeNivel(h, m.k), nome = vistas.length > 1 ? ' de ' + m.nome : '';
    const fixo = m.aprende?.fixo;
    const tinha = (k, mot) => mot?.aprende?.[k] ?? mot?.[k];
    if (fixo && !ant?.aprende?.fixo && !x.truques.includes(fixo)) x.truques.push(fixo);
    const magia = l => l.map(v => opcaoNivel(v, v, '<p>' + esc(R.magias[v].cab) + '</p>' + R.magias[v].h));
    const de = k => R.opcoesMagia(m, k).filter(v => !m.sempre.includes(v) && v !== fixo).sort((a, b) => pesos(a) - pesos(b));
    const lista = Array.from({ length: m.circ }, (_, i) => de(m.circ - i)).flat();
    const livres = () => lista.filter(v => !x.magias.includes(v) && !x.grimorio.includes(v));
    porEm('truque' + nome, 'Truque' + nome, x.truques, quantidade(tinha('truques', m), tinha('truques', ant), x.truques.filter(v => v !== fixo && !m.sempre.includes(v)).length),
      () => magia(de(0).filter(v => !x.truques.includes(v))));
    const livros = () => new Set([...x.magias, ...x.grimorio]).size;
    const limiteLivro = livros() + quantidade(m.grim, ant?.grim, livros());
    const vagas = quantidade(tinha('magias', m), tinha('magias', ant), x.magias.filter(v => !m.sempre.includes(v)).length);
    const noLivro = () => x.grimorio.filter(v => lista.includes(v) && !x.magias.includes(v));
    const paraPreparar = () => m.grim && livros() >= limiteLivro ? noLivro() : livres();
    porEm('magia' + nome, (m.rot === 'preparadas' ? 'Magia para preparar' : 'Magia para aprender') + nome, x.magias, vagas, () => magia(paraPreparar()));
    porEm('grimorio' + nome, 'Magia para o grimório' + nome, x.grimorio, Math.max(0, limiteLivro - livros()), () => magia(livres()));
    r = null;
  }
  opcoesDaClasse('invocacoes');
  return { heroi: h, escolhas, antes, depois: calc(), desistir: () => original };
}

/* Quando um teto afrouxa, o mesmo atributo acima dele continua sendo uma pendência antiga. */
const chaveAviso = t => t.replace(/ passou do limite de .*/, ' passou do limite');

function ganhosNivel(antes, depois) {
  const frases = [], vistos = new Set();
  const dizer = frase => { if (!vistos.has(frase)) { vistos.add(frase); frases.push(frase); } };
  const mudou = (nome, a, b) => {
    if (b != null && b !== '' && a !== b) dizer(a == null || a === 0 || a === '' ? nome + ': agora ' + b + '.' : nome + ': de ' + a + ' para ' + b + '.');
  };
  mudou('PV', antes.pv, depois.pv);
  mudou('PM', antes.magia?.pm || 0, depois.magia?.pm || 0);
  mudou('Bônus de Proficiência', sinal(antes.pb), sinal(depois.pb));
  for (const a of ATR) mudou(NOME[a], antes.V[a], depois.V[a]);
  for (const [i, p] of depois.per.linhas.entries()) {
    const anterior = antes.per.linhas[i]?.grau || 0;
    if (p.grau > anterior) dizer(p.grau === 2 ? 'Você se especializou em ' + p.nome + '.' : 'Você aprendeu ' + p.nome + '.');
  }
  const chaves = new Set(antes.poderes.map(p => JSON.stringify([p.grupo, p.n, p.nome])));
  const poderes = depois.poderes.filter(p => !chaves.has(JSON.stringify([p.grupo, p.n, p.nome])));
  for (const e of depois.opcoes) {
    const velhas = antes.opcoes.find(o => o.k === e.k)?.tem || [];
    for (const nome of e.tem) {
      const o = e.ops.find(o => o.nome === nome);
      if (o?.t && !velhas.includes(nome) && !poderes.some(p => p.nome === nome)) poderes.push({ nome, h: '<p>' + esc(texto(String(o.t))) + '</p>' });
    }
  }
  const nomeDe = o => o.nome.replace(/ \([^)]*\)$/, '');
  for (const [velhos, novos, chave] of [
    [antes.recursos.principal, depois.recursos.principal, o => o.id],
    [antes.recursos.usos, depois.recursos.usos, o => nomeDe(o) + (o.de || '')],
    [antes.reservas, depois.reservas, o => o.nome],
    [antes.recursos.aliados, depois.recursos.aliados, o => o.nome]
  ]) for (const o of novos) {
    if (o.nome === 'PM' || /^Espaços de Pacto/.test(o.nome)) continue;
    const a = velhos.find(x => chave(x) === chave(o)), nome = nomeDe(o);
    if ((o.q || 0) > (a?.q || 0) && !depois.recursos.principal.some(x => novos === depois.reservas && x.nome === o.nome)) {
      mudou(nome, a?.q || 0, o.q);
    }
    if (!a && o.pv != null) dizer('Você ganhou ' + o.nome + '.');
    if (o.pv > (a?.pv || 0)) mudou('PV de ' + o.nome, a?.pv || 0, o.pv);
    if (o.ca > (a?.ca || 0)) mudou('CA de ' + o.nome, a?.ca, o.ca);
    if (o.volta && a?.volta && a.volta !== o.volta) dizer(nome + ' volta no ' + o.volta + '.');
    if (o.extra?.[1] && a?.extra?.[1] !== o.extra[1]) mudou(nome + ' (' + o.extra[0].toLowerCase() + ')', a?.extra?.[1], o.extra[1]);
    mudou(nome, a?.valor, o.valor);
    mudou(nome + ' (limite seguro)', a?.seguro, o.seguro);
    if (o.dano && a?.dano !== o.dano) mudou(nome + ' (dano)', a?.dano, o.dano);
    if (o.ataque && a?.ataque !== o.ataque) mudou(nome + ' (ataque)', a?.ataque, o.ataque);
    if (o.escada?.length && JSON.stringify(a?.escada) !== JSON.stringify(o.escada)) mudou(nome + ' (dados)', a?.escada?.join(', '), o.escada.join(', '));
    if (a?.como && o.como && a.como !== o.como) {
      const antigas = a.como.split(/(?<=\.)\s+/);
      for (const frase of o.como.split(/(?<=\.)\s+/)) if (/\d/.test(frase) && !antigas.includes(frase)) dizer(nome + ' · ' + frase);
    }
  }
  const todas = (m, k) => new Set([...(m?.h[k] || []), ...(k === 'magias' ? m?.sempre || [] : [])]);
  for (const m of conjurosDe(depois)) {
    const a = conjurosDe(antes).find(x => x.k === m.k);
    const nome = depois.misto ? ' de ' + m.nome : '';
    mudou('Espaços de Pacto' + nome, a?.espacos || 0, m.espacos || 0);
    if (m.circ > (a?.circ || 0)) dizer('Você pode usar magias' + nome + ' do ' + m.circ + 'º círculo.');
    for (const [k, rot] of [['truques', 'Truques'], ['magias', 'Magias'], ['grimorio', 'No grimório']]) {
      const velhas = todas(a, k), novas = [...todas(m, k)].filter(v => !velhas.has(v));
      if (novas.length) dizer(rot + nome + ' · ' + novas.join(', ') + '.');
    }
  }
  if (depois.magia?.paga > (antes.magia?.paga || 0) && depois.magia.paga > Math.max(0, ...conjurosDe(depois).map(m => m.circ))) {
    dizer('Você pode gastar PM até o ' + depois.magia.paga + 'º círculo.');
  }
  return { frases, poderes };
}

const CHAVE_MESA = 'lunaria-mesa-v1';
const inteiroMesa = (v, max = Number.MAX_SAFE_INTEGER) =>
  Math.min(max, Math.max(0, Number.isFinite(+v) ? Math.trunc(+v) : 0));
// Contadores que começam vazios têm saldo negativo quando ganham pontos.
const gastoMesa = (o, v) => o.ganha ? -inteiroMesa(-v, o.q) : inteiroMesa(v, o.q);
const restoMesa = (o, s) => (o.ganha ? 0 : o.q) - (s.usosGastos[o.chave] || 0);

function voltaMesa(v) {
  const rotulo = String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  const creditos = rotulo.match(/^no descanso longo, viram (\d+)$/);
  if (creditos) return { longo: +creditos[1] };
  switch (rotulo) {
    case 'descanso curto': return { curto: 'cheio', longo: 'cheio' };
    case 'descanso longo': return { longo: 'cheio' };
    case 'descanso longo, e uma no curto': return { curto: 1, longo: 'cheio' };
    case 'fim da luta':
    case 'próxima luta':
    case 'por luta': return { luta: 'cheio' };
    case 'somem no fim da luta': return { luta: 'vazio' };
    case '10 minutos depois da luta, somem': return { depoisDaLuta: 'vazio' };
    case 'a luta acaba, e você sofre o que sobrou': return { luta: 'dano' };
    default: return { manual: true };
  }
}

function limitesMesa(r) {
  const magia = r.magia;
  const pm = magia?.pm || 0;
  const custos = pm ? (magia.custo || L.CUSTO).slice(1, (magia.paga ?? magia.circ) + 1) : [];
  const dados = {};
  for (const c of r.classes) if (c.dado) dados[c.dado] = (dados[c.dado] || 0) + c.n;
  const principais = r.recursos?.principal || [], usos = r.recursos?.usos || [];
  const recursos = new Map(), nomes = new Set();
  function inclui(o, grupo, base = o.nome) {
    const q = inteiroMesa(o.q);
    const prefixo = grupo + ':' + encodeURIComponent(o.id || base);
    let chave = prefixo;
    for (let i = 2; recursos.has(chave); i++) chave = prefixo + ':' + i;
    const volta = o.id === 'copo' ? 'descanso longo' :
      o.id === 'furia' && q ? 'descanso longo, e uma no curto' : o.volta || '';
    recursos.set(chave, { ...o, q, volta, chave, grupo, retorno: voltaMesa(volta) });
    if (!o.de) nomes.add(o.nome);
  }
  for (const o of principais) inclui(o.tipo === 'copo' ? { ...o, q: o.critico, ganha: true } : o, 'principal');
  if (magia?.espacos && !principais.some(o => o.id === 'pacto')) {
    inclui({ id: 'pacto', nome: 'Espaços de Pacto', q: magia.espacos, volta: 'descanso curto',
      d: 'olho', extra: ['Círculo', (magia.pacto || magia).circ + 'º'] }, 'principal');
  }
  for (const o of usos) {
    const nome = o.de === 'Fragmento' ? o.nome.replace(/^(Fúria|Inspiração) \(.+\)$/, '$1') : o.nome;
    inclui(o, o.de || 'uso', nome);
  }
  for (const o of r.reservas || []) if (o.nome !== 'PM' && !nomes.has(o.nome)) inclui(o, 'reserva');
  for (const o of r.usos || []) {
    const nome = o.nome.replace(/^(Inspiração|Espaços de Pacto) \(.+\)$/, '$1');
    if (!nomes.has(nome)) inclui(o, 'uso', nome);
  }
  return { pv: r.pv, pm, custos, dados, recursos };
}

function estadoMesa(l, salvo = {}) {
  const s = {
    pvGasto: 0, pmGasto: inteiroMesa(salvo.pmGasto, l.pm),
    temporarios: inteiroMesa(salvo.temporarios), sucessos: inteiroMesa(salvo.sucessos, 3),
    falhas: inteiroMesa(salvo.falhas, 3), exaustao: inteiroMesa(salvo.exaustao, 6),
    sonoPilha: !!salvo.sonoPilha,
    condicoes: [...new Set(salvo.condicoes || [])],
    dadosGastos: { ...salvo.dadosGastos }, usosGastos: { ...salvo.usosGastos },
    marcacoes: { ...salvo.marcacoes }
  };
  s.pvGasto = inteiroMesa(salvo.pvGasto, maxPVMesa(l, s));
  for (const [d, q] of Object.entries(l.dados)) s.dadosGastos[d] = inteiroMesa(s.dadosGastos[d], q);
  for (const [k, o] of l.recursos) s.usosGastos[k] = gastoMesa(o, s.usosGastos[k]);
  if (pvMesa(l, s) > 0) { s.sucessos = 0; s.sonoPilha = false; }
  return s;
}

const maxPVMesa = (l, s) => s.exaustao >= 4 ? Math.max(1, Math.floor(l.pv / 2)) : l.pv;
const pvMesa = (l, s) => maxPVMesa(l, s) - s.pvGasto;
const pmMesa = (l, s) => l.pm - s.pmGasto;
const morteMesa = (l, s) => pvMesa(l, s) ? '' :
  s.sonoPilha ? 'Seu herói dorme e acorda em 1 hora, com 1 PV.' :
    s.falhas === 3 ? 'Seu herói morreu.' : s.sucessos === 3 ? 'Seu herói está estável.' : '';

function danoMesa(l, s, valor) {
  const absorve = Math.min(s.temporarios, valor);
  s.temporarios -= absorve;
  s.pvGasto = Math.min(maxPVMesa(l, s), s.pvGasto + valor - absorve);
}

function curaMesa(l, s, valor, tiraFalha = true) {
  const estavaEmZero = pvMesa(l, s) === 0;
  s.pvGasto = Math.max(0, s.pvGasto - valor);
  if (estavaEmZero && pvMesa(l, s) > 0) {
    s.sucessos = 0;
    s.sonoPilha = false;
    if (tiraFalha) s.falhas = Math.max(0, s.falhas - 1);
  }
}

function exaustaoMesa(l, s, valor) {
  const antes = pvMesa(l, s);
  s.exaustao = inteiroMesa(valor, 6);
  s.pvGasto = Math.max(0, maxPVMesa(l, s) - antes);
}

function voltaUsosMesa(l, s, quando) {
  for (const [k, o] of l.recursos) {
    const volta = o.retorno[quando];
    if (volta === 'dano') {
      const sobra = restoMesa(o, s), antes = pvMesa(l, s);
      s.pvGasto = Math.min(maxPVMesa(l, s), s.pvGasto + sobra);
      if (antes && !pvMesa(l, s)) s.sonoPilha = true;
    }
    if (['vazio', 'dano'].includes(volta)) s.usosGastos[k] = o.ganha ? 0 : o.q;
    else if (volta === 'cheio') s.usosGastos[k] = 0;
    else if (typeof volta === 'number') s.usosGastos[k] = o.ganha ?
      -Math.min(o.q, volta) : Math.max(0, s.usosGastos[k] - volta);
  }
}

function descansoMesa(l, s, a) {
  const abrigo = a.tipo === 'longo' ? inteiroMesa(a.abrigo, 3) : 0;
  voltaUsosMesa(l, s, abrigo >= 2 ? 'longo' : 'curto');
  if (abrigo < 2) {
    for (const [d, q] of Object.entries(l.dados)) {
      s.dadosGastos[d] += inteiroMesa(a.dados?.[d], q - s.dadosGastos[d]);
    }
    curaMesa(l, s, inteiroMesa(a.cura));
    return;
  }
  if (abrigo === 2) {
    curaMesa(l, s, Math.max(0, Math.floor(maxPVMesa(l, s) / 2) - pvMesa(l, s)), false);
    s.pmGasto = Math.min(s.pmGasto, Math.ceil(l.pm / 2));
    return;
  }
  exaustaoMesa(l, s, s.exaustao - 1);
  curaMesa(l, s, maxPVMesa(l, s), false);
  s.falhas = Math.max(0, s.falhas - 1);
  s.pmGasto = s.temporarios = 0;
  let recupera = Math.max(1, Math.floor(Object.values(l.dados).reduce((a, b) => a + b, 0) / 2));
  for (const d of Object.keys(l.dados).reverse()) {
    const q = Math.min(recupera, s.dadosGastos[d]);
    s.dadosGastos[d] -= q;
    recupera -= q;
  }
}

function mesaDe(l, registro = {}) {
  let estado = estadoMesa(l, registro.estado), historico = (registro.historico || []).slice(-20);
  return {
    get estado() { return copia(estado); },
    get podeDesfazer() { return historico.length > 0; },
    registro: () => copia({ estado, historico }),
    desfazer() {
      if (!historico.length) return false;
      estado = estadoMesa(l, historico.pop());
      return true;
    },
    agir(a) {
      const s = copia(estado), q = inteiroMesa(a.q), recurso = l.recursos.get(a.chave);
      switch (a.tipo) {
        case 'dano': danoMesa(l, s, q); break;
        case 'cura': curaMesa(l, s, q); break;
        case 'temporarios': s.temporarios = Math.max(s.temporarios, q); break;
        case 'exaustao': exaustaoMesa(l, s, q); break;
        case 'sucessos':
        case 'falhas':
          if (!pvMesa(l, s) && !s.sonoPilha && q >= 1 && q <= 3) s[a.tipo] = s[a.tipo] >= q ? q - 1 : q;
          break;
        case 'acordar': if (s.sonoPilha) curaMesa(l, s, 1, false); break;
        case 'condicao':
          s.condicoes = s.condicoes.includes(a.nome) ? s.condicoes.filter(x => x !== a.nome) : [...s.condicoes, a.nome];
          break;
        case 'pm':
          if (a.devolve) s.pmGasto = Math.max(0, s.pmGasto - q);
          else if (q <= pmMesa(l, s)) s.pmGasto += q;
          break;
        case 'uso':
          if (recurso?.q) s.usosGastos[a.chave] = gastoMesa(recurso, s.usosGastos[a.chave] + (a.devolve ? -q : q));
          break;
        case 'voltou':
          if (recurso?.retorno.manual) s.usosGastos[a.chave] = 0;
          break;
        case 'marcacao':
          if (recurso?.opcoes?.some(([nome]) => nome === a.nome)) {
            s.marcacoes[a.chave] = s.marcacoes[a.chave] === a.nome ? '' : a.nome;
          }
          break;
        case 'dado':
          if (l.dados[a.chave]) s.dadosGastos[a.chave] = inteiroMesa(s.dadosGastos[a.chave] + (a.devolve ? -q : q), l.dados[a.chave]);
          break;
        case 'curto':
        case 'longo': descansoMesa(l, s, a); break;
        case 'luta':
        case 'depoisDaLuta': voltaUsosMesa(l, s, a.tipo); break;
      }
      if (JSON.stringify(s) === JSON.stringify(estado)) return false;
      historico = [...historico.slice(-19), estado];
      estado = s;
      return true;
    }
  };
}

function guardarMesas(acesso, avisar) {
  const pendentes = new Map();
  let avisou = false;
  const falhou = () => { if (!avisou) { avisou = true; avisar(); } };
  const ler = () => JSON.parse(acesso().getItem(CHAVE_MESA) || '{}') || {};
  return {
    ler(id) {
      if (pendentes.has(id)) return pendentes.get(id);
      try {
        const mesas = ler();
        return Object.hasOwn(mesas, id) ? mesas[id] : undefined;
      } catch { falhou(); }
    },
    gravar(id, registro) {
      pendentes.set(id, registro);
      try {
        const mesas = ler();
        for (const [k, valor] of pendentes) {
          if (valor == null) delete mesas[k];
          else Object.defineProperty(mesas, k, { value: valor, enumerable: true, configurable: true });
        }
        acesso().setItem(CHAVE_MESA, JSON.stringify(mesas));
        pendentes.clear();
      } catch { falhou(); }
    }
  };
}

function montar(alvo, op) {
  const { catalogo: C, artes } = op, R = L.criar(C), { CORES, LUA } = raiz.LunFolha;
  for (const k of ['borda', 'mancha', 'desfaz', 'chao']) alvo.style.setProperty('--m-' + k, 'url(' + artes['_' + k].u + ')');
  let loja = { atual: '', lista: [] }, passo = 'jeito', zoom = false, todos = new Set(), h, r, folhas = null, buscaPovo = '', buscaMagia = '', aviso = '', apagar = false, mapa = false, abertos = new Set();
  try { const x = JSON.parse(localStorage.getItem(CHAVE)); if (x?.lista) loja = x; } catch {}
  const D = () => raiz.LunDesenhos || {}, FAZ = raiz.LunFolha.EXEMPLO;
  const estilos = Object.fromEntries([...(C.classes[0].feitos.find(f => f.nome === 'Estilo de Luta')?.h || '').matchAll(/<strong>(.*?):<\/strong>(.*?)<\/li>/g)].map(x => [x[1], primeira(x[2].replace(/<[^>]+>/g, '').trim())]));
  const TUDO = () => ({ sub: 1, base: 1, per: 1, kit: 1, ouro: 1, magia: 1, evol: 1, esc: 1, sug: 2 });
  const F = raiz.LunFolha;
  let mesaAtiva, limitesAtuais;
  /* ficha guardada abre como foi salva: as sugestões só voltam quando a pessoa muda algo que mexe nelas */
  let parada = false, nivelando = null, ultimoNivel = null, voltarNivelAoReabrir = false;
  let retorno = '', destino = '';
  let aba = 'paginas', lugar = 'faixa', pagN = 0, vaiPara = ''; const razao = { faixa: 3, outras: 5, espelho: 1.5, inteira: .72, recorte: .75 };
  const passos = () => PASSOS.filter(p => (p[0] !== 'magias' || r?.magia) && (p[0] !== 'escolhas' || (r?.opcoes?.length || R.vistas(h).some(v => v.nivel >= 7 && R.sub(v)))));
  const normal = ({ passoSalvo, ...x }) => { const n = L.novo(), auto = { ...x.auto }, o = { ...n, ...x, base: { ...n.base, ...x.base }, auto, divida: { ...n.divida, ...x.divida }, extra: { ...n.extra, ...x.extra }, ...copia({ opcoes: x.opcoes || {}, duasSub: x.duasSub || null, pag: x.pag || {}, partes: x.partes || {}, im: x.im || {}, fotos: x.fotos || {}, outras: x.outras || [], quando: x.quando || {}, dominio: { ...n.dominio, ...x.dominio }, ordem: x.ordem || [], raros: x.raros || [], mar: { ...n.mar, ...x.mar }, contadores: x.contadores || [] }) }, f = o.foto;
    /* ficha guardada antes de existirem os cinco lugares de imagem */
    if (f) { if (f.startsWith('data:')) { o.fotos.f1 = f; o.im.faixa = { u: 'minha:f1' }; } else o.im.faixa = { u: f }; o.foto = ''; }
    return R.renova(o); };
  h = loja.lista.find(x => x.id === loja.atual); passo = h?.passoSalvo || passo; h = h ? normal(h) : null; parada = !!h?.classe;
  let relogio;
  const confereDesfazer = () => {
    if (ultimoNivel && (passo !== 'ficha' || ultimoNivel.salvo !== JSON.stringify(h))) {
      ultimoNivel = null;
      $('[data-a="desfazerNivel"]')?.remove();
    }
  };
  const gravarAgora = () => {
    clearTimeout(relogio);
    if (!h) return;
    const salvo = { ...copia(h), passoSalvo: nivelando ? 'ficha' : passo };
    const i = loja.lista.findIndex(x => x.id === h.id);
    if (i < 0) loja.lista.unshift(salvo); else loja.lista[i] = salvo;
    loja.atual = h.id;
    try {
      localStorage.setItem(CHAVE, JSON.stringify(loja));
      return true;
    } catch {
      diz('O navegador não guardou a ficha. Salve o arquivo do herói para não perder.');
      return false;
    }
  };
  const gravar = () => { confereDesfazer(); if (!h) return; clearTimeout(relogio); relogio = setTimeout(gravarAgora, 150); };
  const abrir = (x, p = 'classe', nova) => {
    if (mesaAtiva) {
      if (dialogoMesa.open) dialogoMesa.close();
      mesaAtiva = limitesAtuais = null;
      const { lcMesa, ...atual } = history.state || {};
      if (lcMesa) try { history.replaceState(atual, ''); } catch {}
    }
    nivelando = ultimoNivel = null; h = normal(x); parada = !nova && !!h.classe; h.id ||= id(); passo = p; retorno = destino = ''; folhas = null; todos.clear(); abertos.clear(); aviso = ''; completar(); gravar(); tela(); raiz.scrollTo?.(0, 0);
  };

  alvo.classList.add('lc');
  alvo.innerHTML = '<div class="lc-topo"><' + (op.site ? 'a href="' + op.site + '"' : 'div') + ' class="lc-marca">' + LUA + '<b>LUNÁRIA</b></' + (op.site ? 'a' : 'div') + '><span class="lc-onde">Criar ficha</span><button type="button" class="lc-ajuda" data-a="termo" data-v="" aria-label="O que significam as palavras">?</button><div class="lc-herois"></div></div><div class="lc-passos" role="navigation" aria-label="Passos"></div><div class="lc-faixa"></div><p class="lc-diz" role="status" hidden></p><div class="lc-corpo"><section class="lc-passo" tabindex="-1"></section><div class="lc-resumo" role="complementary" aria-label="Resumo do herói"></div></div><div class="lc-pe"></div><dialog class="lc-termo"><div></div></dialog><input class="lc-arq" type="file" accept=".json,application/json" hidden><input class="lc-img" type="file" accept="image/*" hidden>';
  const $ = s => alvo.querySelector(s);
  const caixa = $('.lc-passo');
  let tDiz; const diz = t => { const d = $('.lc-diz'); d.textContent = t; d.hidden = !t; clearTimeout(tDiz); if (t) tDiz = setTimeout(() => { d.hidden = true; }, 6000); };
  const mesas = guardarMesas(() => raiz.localStorage,
    () => diz('O navegador não guardou a Mesa. Nesta sessão você ainda pode jogar.'));
  const dialogoMesa = document.createElement('dialog');
  dialogoMesa.className = 'lc-mesa-dialogo';
  dialogoMesa.setAttribute('aria-labelledby', 'lc-mesa-descanso');
  alvo.append(dialogoMesa);
  const avisoMesa = document.createElement('span');
  avisoMesa.className = 'lc-mesa-leitor';
  avisoMesa.setAttribute('role', 'status');
  alvo.append(avisoMesa);

  /* ---------- pedaços de tela ---------- */
  const sel = (k, v, ops, vazio) => '<select data-k="' + k + '">' + (vazio != null ? '<option value="">' + vazio + '</option>' : '') + ops.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(a) + '"' + (String(a) === String(v ?? '') ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') + '</select>';
  const campo = (k, rot, v, dica = '', longo) => '<label class="lc-campo"><span>' + rot + '</span>' + (longo ? '<textarea data-t="' + k + '" rows="' + longo + '" placeholder="' + esc(dica) + '">' + esc(v) + '</textarea>' : '<input data-t="' + k + '" value="' + esc(v) + '" placeholder="' + esc(dica) + '">') + '</label>';
  const chip = (on, a, v, rot, off) => '<button type="button" class="lc-chip" aria-pressed="' + !!on + '" data-a="' + a + '" data-v="' + esc(v) + '"' + (off ? ' disabled' : '') + '>' + rot + '</button>';
  const cartao = (on, a, v, nome, sub, img, cor) => '<button type="button" class="lc-cartao' + (img !== undefined ? ' placa' : '') + (img ? ' tem' : '') + '" aria-pressed="' + !!on + '" data-a="' + a + '" data-v="' + esc(v) + '"' + (cor ? ' style="--cor:' + cor + '"' : '') + '>' + (img ? '<img loading="lazy" alt="" src="' + img.u + '" style="object-position:' + img.p + '">' : img === null ? LUA : '') + '<span><b>' + esc(nome) + '</b><small>' + esc(sub || '') + '</small></span></button>';
  const gaveta = (k, rot, corpo) => '<details class="lc-gaveta" data-d="' + esc(k) + '"' + (abertos.has(k) ? ' open' : '') + '><summary>' + rot + '</summary><div class="lc-texto">' + corpo + '</div></details>';
  const poderes = (k, l) => l.map(p => gaveta(k + p.nome + p.n, (p.n ? '<small>Nível ' + p.n + '</small> ' : '') + esc(p.nome), p.h)).join('');
  const conta = (n, m, rot) => '<span class="lc-conta' + (n === m ? ' ok' : n > m ? ' mais' : '') + '">' + n + ' de ' + m + ' ' + rot + '</span>';

  /* Cada tela é uma pergunta. O que não for mexido já vem preenchido (veja completar). */
  const abre = (titulo, dica) => '<h2>' + titulo + '</h2><p class="lc-dica">' + dica + '</p>';
  const icone = (k, cls) => raiz.LunFolha.peca(D(), k, cls);
  const linhaIc = (k, nome, sub, fim = '') => '<div class="lc-coisa">' + icone(k) + '<div><b>' + nome + '</b><small>' + sub + '</small></div>' + fim + '</div>';
  const pontos = (rot, n, diz) => '<div class="lc-medida"><span>' + rot + '</span><i aria-hidden="true">' + [1, 2, 3, 4].map(i => '<u' + (i <= n ? ' class="on"' : '') + '></u>').join('') + '</i><small>' + diz + '</small></div>';
  /* grade em que a explicação abre logo abaixo da carta escolhida */
  const grade = (cls, l, escolhido, carta, ficha) => '<div class="lc-grade placas ' + cls + '">' + l.map(x => carta(x) + (x.id === escolhido ? '<div class="lc-explica">' + ficha() + '</div>' : '')).join('') + '</div>';
  const mais = (k, n, rot) => n ? '<button type="button" class="lc-bt lc-todos" data-a="todos" data-v="' + k + '">' + rot + '</button>' : '';

  /* ---------- mais de uma classe: opcional, guardado numa gaveta ---------- */
  const outras = () => r.classes.filter(q => q.k != null), casaDe = k => k == null ? h : h.outras[k], vistaDe = q => R.vistas(h).find(v => v.classe === q.id);
  function misturar() {
    if (!h.classe) return '';
    if (h.classe === 'avatar') return gaveta('misturar', 'Juntar outra classe', '<p class="lc-dica">O Avatar não se junta a nenhuma outra classe. No lugar disso, do nível 4 em diante ele pega poderes emprestados delas, em Escolhas.</p>');
    const o = outras(), n0 = r.classes[0].n, livres = C.classes.filter(c => c.id !== 'avatar' && !r.classes.some(q => q.id === c.id));
    const pedido = q => { const p = R.pede(q.id, q.sub?.id); return p ? '<small class="' + (p.ok(r.V) ? '' : 'lc-pouco') + '">Pede ' + p.t + '. ' + (p.ok(r.V) ? 'Você tem.' : 'Você ainda não tem.') + '</small>' : ''; };
    /* quem não entra direto treina, e o treino ensina uma perícia da lista da classe nova */
    const treinou = q => { const t = R.treino(h, vistaDe(q), r.V), tem = new Set(r.per.linhas.filter(x => x.grau).map(x => x.nome)), v = h.outras[q.k].per || '';
      return t.direto ? '<small>Entra direto: a sua classe já ensina o caminho.</small>' : '<small>Pede treino: 3 Semanas de jogo e a Prova: ' + esc(t.prova[0].toLowerCase() + t.prova.slice(1)) + (h.nivel > 1 ? ' Se o herói já começa neste nível, isso já aconteceu.' : '') + '</small><label class="lc-campo"><span>Perícia que o treino ensinou</span>' + sel('outras.' + q.k + '.per', v, [...t.lista.filter(x => x === v || !tem.has(x)), ...(t.livre ? [['nao', 'Nenhuma: fiz só a Prova']] : [])], 'Escolha') + '</label>' + (t.livre ? '<small>Com o atributo em 14 ou mais, dá para fazer só a Prova, sem as Semanas e sem a perícia.</small>' : ''); };
    const direta = c => R.treino({ ...h, nivel: Math.max(h.nivel, 2 + h.outras.reduce((s, x) => s + x.nivel, 0)), outras: [...h.outras, { classe: c.id, sub: '', nivel: 1 }] }, { classe: c.id, sub: '' }).direto;
    return gaveta('misturar', o.length ? 'Suas classes: ' + esc(r.titulo) : 'Juntar outra classe (opcional)',
      '<p class="lc-dica">Ao subir de nível, você pode aprender outra classe em vez de crescer na sua. A ficha fica com mais coisas para lembrar. É o seu primeiro herói? Fique com uma classe só.</p>' +
      (o.length ? '<div class="lc-lista"><div class="lc-item"><div><b>' + esc(r.classe.nome) + '</b><small>A classe em que você começou. Fica com o que sobra.</small>' + pedido(r.classes[0]) + '</div><strong class="lc-nivel">' + n0 + (n0 > 1 ? ' níveis' : ' nível') + '</strong></div>' +
        o.map(q => '<div class="lc-item"><div><b>' + esc(q.classe.nome) + '</b>' + pedido(q) + treinou(q) + '<button type="button" class="lc-link" data-a="tiraClasse" data-v="' + q.k + '">Tirar</button></div><label class="lc-campo curto"><span>Níveis</span>' + sel('outras.' + q.k + '.nivel', q.n, Array.from({ length: q.n + n0 - 1 }, (_, i) => i + 1)) + '</label></div>').join('') + '</div><p class="lc-dica">Seu herói é do nível ' + h.nivel + '. O caminho de cada classe se escolhe na próxima tela.</p>' : '') +
      '<label class="lc-campo"><span>Juntar</span><select data-add="classe"><option value="">Escolha a classe</option>' + livres.map(c => '<option value="' + c.id + '">' + esc(c.nome) + ' (pede ' + R.pede(c.id).t + (direta(c) ? '' : ' e treino') + ')</option>').join('') + '</select></label>' + (h.nivel === 1 ? '<p class="lc-dica">A segunda classe só chega no nível 2. Se juntar agora, o seu herói passa para o nível 2.</p>' : ''));
  }
  function juntar(c) {
    h.outras = h.outras.filter(x => R.cls[x.classe] && x.classe !== h.classe); const soma = h.outras.reduce((s, x) => s + x.nivel, 0);
    h.outras.push({ classe: c, sub: '', duasSub: null, nivel: 1, estilo: '', truques: [], magias: [], grimorio: [] });
    if (h.nivel < soma + 2) { h.nivel = Math.min(25, soma + 2); diz('Seu herói passou para o nível ' + h.nivel + '.'); }
    ajeita();
  }
  /* a soma dos níveis nunca passa do nível do herói, e a primeira classe fica com 1 ou mais */
  function ajeita(subiu) {
    h.outras = h.classe === 'avatar' ? [] : h.outras.filter(x => x.classe !== h.classe);
    for (let i = h.outras.length - 1, s = h.outras.reduce((q, x) => q + x.nivel, 0) + 1 - h.nivel; i >= 0 && s > 0; i--) { const tira = Math.min(s, h.outras[i].nivel); h.outras[i].nivel -= tira; s -= tira; }
    h.outras = h.outras.filter(x => x.nivel > 0); if (subiu) return; /* subir de nível nunca desfaz o que já foi escolhido */
    if (h.auto.evol) h.evol = {};
    if (h.auto.magia) for (const x of h.outras) Object.assign(x, { truques: [], magias: [], grimorio: [] });
  }

  const pactosECicatrizes = () => {
    const d = r.dominio, tem = d.cicatrizes.map(c => c[0]);
    const [nome, paga, ganha] = d.pacto || [];
    return '<label class="lc-campo"><span>Pacto opcional, ao criar o Domínio ou subir de Grau</span>' + sel('dominio.pacto', nome, C.dominio.pactos.map(p => p[0]), 'Sem pacto') + '</label>' +
      (nome ? '<p class="lc-dica"><b>O que você paga.</b> ' + esc(L.texto(paga)) + ' <b>O que você ganha.</b> ' + esc(L.texto(ganha)) + '</p>' : '') +
      gaveta('cicatrizes', 'Cicatrizes' + (tem.length ? ' (' + tem.length + ' de 3)' : ''), '<p class="lc-dica">Ganhe uma Cicatriz quando consertar por inteiro a âncora que um inimigo quebrou numa luta, até o máximo de três.</p><div class="lc-opcoes">' +
        C.dominio.cicatrizes.map(([nome, t]) => '<button type="button" class="lc-opcao" aria-pressed="' + tem.includes(nome) + '"' + (tem.length >= 3 && !tem.includes(nome) ? ' disabled' : '') + ' data-a="cicatriz" data-v="' + esc(nome) + '"><i aria-hidden="true"></i><span><b>' + esc(nome) + '</b><small>' + esc(L.texto(t)) + '</small></span></button>').join('') + '</div>');
  };
  const telaDuasSub = () => R.vistas(h).filter(v => v.nivel >= 7 && R.sub(v)).map(v => {
    const q = R.caminho(v), prefixo = (v.k == null ? '' : 'outras.' + v.k + '.') + 'duasSub.', d = v.duasSub || {}, c = R.cls[v.classe], niveis = q.niveis.filter(n => n <= v.nivel);
    const seletor = (chave, rot, val, lista, vazio) => '<label class="lc-campo"><span>' + rot + '</span>' + sel(prefixo + chave, val, lista, vazio) + '</label>';
    return gaveta('duasSub-' + c.id, 'Duas subclasses' + (r.misto ? ' · ' + esc(c.nome) : '') + (q.desvio ? ' · ' + esc(q.b.nome) : ''), '<p class="lc-dica">Se quiser, aprenda outro caminho da mesma classe. Você abre mão do último poder das duas subclasses.</p>' +
      (!niveis.length ? '<p class="lc-dica">Você pode desviar no nível ' + q.niveis[0] + ' desta classe.</p>' :
        seletor('sub', 'Segunda subclasse', q.b?.id, c.subs.filter(a => a !== q.a).map(a => [a.id, a.nome]), 'Sem segunda subclasse') +
        (q.b ? seletor('nivel', 'Nível em que desviou', q.desvio, niveis.map(n => [n, 'Nível ' + n + (c.id === 'andarilho-do-vazio' && n === 7 ? ' (troca a Marca do Vazio)' : '')]), 'Escolha o nível') : '') +
        (q.desvio ? '<p class="lc-dica">No desvio, você ganha ' + q.ganhos.filter(a => a.em === q.desvio).map(a => esc(a.s.nome) + ' (' + (a.s === q.b ? '1º poder' : 'próximo poder') + ')').join(' e ') + '.</p>' +
          q.passos.map(p => p.ops.length > 1 ? seletor('escolhas.' + p.em, 'Poder do nível ' + p.em, p.escolha, p.ops, 'Escolha de qual subclasse') : '<p class="lc-dica">Nível ' + p.em + '. ' + esc(p.ops[0][1]) + '.</p>').join('') +
          campo(prefixo + 'historia', 'O que você deixou de ser', d.historia, 'Uma linha basta') + '<p class="lc-dica">Aprenda com alguém em uma semana de Interlúdio ou numa cena forte. Se alguém usar um dos últimos poderes que você perdeu, leia sua frase. Se a cena doer, ganhe Inspiração uma vez por arco.</p>' : '')));
  }).join('');
  /* a âncora e a frase; os poderes e as Evoluções vêm logo abaixo, como as outras escolhas */
  const telaDominio = () => { const d = r.dominio, x = h.dominio;
    return '<h3>Domínio Pessoal, Grau ' + d.g + '</h3><p class="lc-dica">Uma vez por descanso longo, você diz uma frase e o mundo em volta obedece por 1 minuto. Ele nasce de uma coisa que você ama: a âncora. Se ela quebrar, você quase morre.</p>' +
      campo('dominio.ancora', 'A âncora', x.ancora, 'O anel da minha avó') + '<label class="lc-campo"><span>O que quebra a âncora</span>' + sel('dominio.linha', x.linha, C.dominio.ancoras.map(a => [a[2], a[0] + ', como: ' + a[1].toLowerCase() + '. ' + a[2] + (a[2] > 1 ? ' poderes' : ' poder')])) + '</label>' +
      campo('dominio.frase', 'A frase', x.frase, 'Enquanto este anel estiver inteiro, aqui ninguém da família cai.', 2) + (d.duas ? campo('dominio.frase2', 'A segunda frase', x.frase2, 'Enquanto este anel estiver inteiro, aqui ninguém mente.', 2) : '') + pactosECicatrizes(); };
  const TELAS = {
    jeito: () => abre('Como o seu herói resolve um problema?', 'Imagine uma porta trancada e um guarda na frente. Isto só separa as classes que combinam com você. Dá para mudar depois.') +
      '<div class="lc-grade jeitos">' + JEITOS.map(j => '<button type="button" class="lc-cartao lc-jeito" aria-pressed="' + (h.jeito === j.id) + '" data-a="jeito" data-v="' + j.id + '">' + icone(j.d) + '<span><b>' + j.nome + '</b><small>' + j.t + '</small></span></button>').join('') + '</div>',
    classe: () => {
      const j = JEITOS.find(x => x.id === h.jeito), ids = todos.has('classe') || !j ? null : j.id === 'nada' ? C.classes.filter(c => c.dif === 'Fácil').map(c => c.id) : j.c;
      const l = ids ? ids.map(i => R.cls[i]) : C.classes.slice(); if (ids && h.classe && !ids.includes(h.classe)) l.unshift(R.cls[h.classe]);
      return abre('Qual destes é você?', 'A classe é o que o seu herói sabe fazer. Toque em uma para ver como é jogar com ela.') +
        grade('fila', l, h.classe, x => cartao(x.id === h.classe, 'classe', x.id, x.nome, x.faz, artes[x.id] || null, CORES[x.id]), () => {
          const c = r.classe, v = { d6: 1, d8: 2, d10: 3, d12: 4 }[c.dado], a = /Todas/.test(c.armaduras) ? 4 : /médias/.test(c.armaduras) ? 3 : /Leves/.test(c.armaduras) ? 2 : 1;
          const usa = n => R.calc({ ...h, sub: '', nivel: n }).magia, mg = usa(1) ? 4 : [2, 3, 4, 5].some(usa) ? 2 : 0;
          return '<div class="lc-medidas">' + pontos('Aguenta pancada', v, ['', 'Pouco. Fique atrás.', 'O normal.', 'Bastante.', 'Mais que todos.'][v]) + pontos('Veste armadura', a, ['', 'Não usa.', 'Só as leves.', 'Leves, médias e escudo.', 'Qualquer uma, e escudo.'][a]) + pontos('Faz magia', mg, mg === 4 ? 'Desde o começo.' : mg ? 'Mais tarde.' : 'Só se o caminho der.') + pontos('Dificuldade', { Fácil: 1, Média: 2, Difícil: 4 }[c.dif], { Fácil: 'Boa para a primeira vez.', Média: 'Tem alguns detalhes.', Difícil: 'Muita coisa para ler.' }[c.dif]) + '</div>' +
            '<h3>O que você já faz no nível 1</h3>' + poderes('c', c.feitos.filter(f => f.n === 1));
        }) + mais('classe', ids, 'Ver as ' + C.classes.length + ' classes') +
        gaveta('nivel', 'Começar em outro nível', '<p class="lc-dica">Todo mundo começa no nível 1. Só mude se o Mestre pedir.</p><label class="lc-campo curto"><span>Nível</span>' + sel('nivel', h.nivel, Array.from({ length: 25 }, (_, i) => i + 1)) + '</label>') + misturar();
    },
    caminho: () => {
      const c = r.classe; if (!c) return falta('caminho', 'Que caminho você segue?');
      const l = c.subs.slice().sort((a, b) => estrela(c, b) - estrela(c, a)), n = Math.min(...c.subs.map(s => s.poderes[0]?.n || 1));
      return abre('Que tipo de ' + c.nome.toLowerCase() + '?', (n > 1 && r.classes[0].n < n ? 'É o caminho da sua classe. Os poderes dele chegam no nível ' + n + ', então escolha pelo que achar mais legal.' : 'É o caminho da sua classe, e ele já vale desde o começo.') + ' Na dúvida, fique com a da ★.') +
        grade('fila menor', l, h.sub, x => cartao(x.id === h.sub, 'sub', x.id, x.nome + (estrela(c, x) ? ' ★' : ''), x.frase, artes[c.id + '/' + x.id] || null), () => {
          return dizCaminho(r.sub, r.classes[0].n, '');
        }) + outras().map(q => '<h3>E que tipo de ' + q.classe.nome.toLowerCase() + '?</h3>' + (q.n < Math.min(...q.classe.subs.map(s => s.poderes[0]?.n || 1)) ? '<p class="lc-dica">Os poderes deste caminho chegam mais tarde. Você tem ' + q.n + (q.n > 1 ? ' níveis' : ' nível') + ' nesta classe.</p>' : '') +
          grade('fila menor', q.classe.subs.slice().sort((a, b) => estrela(q.classe, b) - estrela(q.classe, a)), q.sub?.id, x => cartao(x.id === q.sub?.id, 'subDe', q.k + ':' + x.id, x.nome + (estrela(q.classe, x) ? ' ★' : ''), x.frase, artes[q.id + '/' + x.id] || null, CORES[q.id]), () => dizCaminho(q.sub, q.n, q.k))).join('');
    },
    povo: () => {
      const q = semAcento(buscaPovo), pr = r.classe && (h.pred || R.predLista(h)[0]);
      const nota = p => (p.mais[pr] || (p.livre.length ? Math.max(...p.livre) - .5 : 0)) + (/^(goblin|humano)$/.test(p.id) ? 1 : 0) - (p.raro ? 5 : 0);
      let l = C.povos.slice(); const tudo = todos.has('povo') || !pr;
      if (!tudo) { l.sort((a, b) => nota(b) - nota(a)); const x = R.povos[h.povo]; l = l.slice(0, 8); if (x && !l.includes(x)) l.unshift(x); }
      return abre('De que povo você é?', tudo ? 'Cada povo tem um corpo e um talento. Escolha pelo que achar mais legal. Na dúvida, Goblin ou Humano.' : 'Estes combinam com ' + r.classe.nome.toLowerCase() + ', mas nenhum está errado. Na dúvida, Goblin ou Humano.') +
        (tudo ? '<label class="lc-campo"><span>Procurar</span><input data-busca="povo" value="' + esc(buscaPovo) + '" placeholder="Nome do povo"></label>' : '') +
        grade('menor" data-lista="povo', l, h.povo, x => cartao(x.id === h.povo, 'povo', x.id, x.nome, maisDe(x), artes['povo/' + x.id] || null).replace('<button', '<button' + (tudo && q && !semAcento(x.nome).includes(q) ? ' hidden' : '')), () => {
          const p = r.povo, um = R.povoPer(h).um;
          let s = (p.cara ? '<p><b>' + esc(p.nome) + '.</b> ' + esc(p.cara.replace(/^./, x => x.toUpperCase()).replace(/\.?$/, '.')) + '</p>' : '') + '<p class="lc-dica">Tamanho ' + esc(p.tam.toLowerCase()) + '. Anda ' + esc(p.desl) + ' por turno. Fala ' + esc(p.idi) + '.</p>';
          s += bonusPovo(p, true);
          if (um) s += '<label class="lc-campo curto"><span>Seu povo ensina uma perícia</span>' + sel('perPovo', h.perPovo, um, 'Escolha') + '</label>';
          if (p.id.startsWith('animal')) s += '<div class="lc-linha"><label class="lc-campo"><span>A sua Marca</span>' + sel('marca', h.marca, C.marca.map(m => [m[0], m[0] + '. ' + m[1].split('.')[0]]), 'Role ou escolha') + '</label><button type="button" class="lc-bt" data-a="dadoMarca">Rolar o dado</button></div>';
          s += '<h3>O que só o seu povo tem</h3>' + poderes('p', p.tracos);
          return s + gaveta('astral', 'Ser um Astral, vindo da antiga Penasia', '<p class="lc-dica">Você atravessou os séculos. Troca um traço do povo pelo da travessia. É opcional: na dúvida, deixe como está.</p>' + chip(h.astral, 'astral', '', h.astral ? 'Sim, sou Astral' : 'Quero ser Astral') +
            (h.astral ? '<div class="lc-linha"><label class="lc-campo"><span>Como atravessou</span>' + sel('astral.como', h.astral.como, C.astral.map(a => [a[0], a[0] + ': ' + a[2]]), 'Escolha') + '</label><label class="lc-campo"><span>Sai o traço</span>' + sel('astral.sai', h.astral.sai, p.tracos.map(t => t.nome), 'Escolha') + '</label></div>' : ''));
        }) + mais('povo', !tudo, 'Ver os ' + C.povos.length + ' povos');
    },
    passado: () => abre('O que você fazia antes?', 'Ninguém nasce herói. O seu trabalho antigo ensinou duas coisas e deixou um pouco de ouro.') +
      '<div class="lc-grade larga">' + C.antecedentes.map(a => '<button type="button" class="lc-cartao" aria-pressed="' + (a.id === h.ante) + '" data-a="ante" data-v="' + a.id + '"><b>' + esc(a.nome) + '</b><small>' + esc(a.quem) + '</small><small class="lc-ganha">Você consegue ' + a.per.map(p => FAZ[p]).join(' e ') + '.</small>' + (a.id === h.ante ? '<small>Ganha ' + esc(a.per.join(' e ')) + ', ' + esc(a.fer[0].toLowerCase() + a.fer.slice(1)) + ', ' + esc(a.item[0].toLowerCase() + a.item.slice(1)) + ' e ' + a.po + ' peças de ouro.</small>' : '') + '</button>').join('') + '</div>',
    talentos: () => {
      if (!r.classe) return falta('talentos', 'No que você é bom?');
      const P = r.per, ch = h.per.filter(x => !P.fixas.has(x)), num = x => P.linhas.find(y => y.nome === x).b;
      const linha = (x, on, a, off, de) => '<button type="button" class="lc-pericia" aria-pressed="' + !!on + '" data-a="' + a + '" data-v="' + esc(x) + '"' + (off ? ' disabled' : '') + '><i></i><span><b>' + esc(x) + '</b><small>' + (de ? de + ' ' : '') + primeira(FAZ[x]) + '.</small></span><em>' + sinal(num(x)) + '</em></button>';
      let s = abre('No que você é bom?', 'São as suas perícias. Já marcamos as que mais ajudam ' + (h.auto.per ? 'a sua classe: pode seguir, ou trocar.' : 'nas aventuras.') + ' O número da direita é o que você soma no dado.');
      if (P.fixas.size) s += '<h3>Você já sabe</h3><div class="lc-pericias">' + [...P.fixas].map(([x, d]) => linha(x, 1, 'per', 1, '<u>' + ({ antecedente: 'Do seu passado', classe: 'Da classe', povo: 'Do seu povo' }[d] || esc(primeira(d))) + '.</u>')).join('') + '</div>';
      s += '<h3>Da classe ' + conta(ch.length, P.q, 'escolhidas') + '</h3>' + (ch.length >= P.q ? '<p class="lc-dica">Quer trocar? Desmarque uma primeiro.</p>' : '') + '<div class="lc-pericias">' + P.lista.filter(x => !P.fixas.has(x) && !h.perLivres.includes(x)).map(x => linha(x, ch.includes(x), 'per', !ch.includes(x) && ch.length >= P.q)).join('') + '</div>';
      if (P.livres) s += '<h3>Qualquer uma ' + conta(h.perLivres.length, P.livres, 'escolhidas') + '</h3><div class="lc-pericias">' + C.pericias.map(x => x.nome).filter(x => !P.fixas.has(x) && !ch.includes(x)).map(x => linha(x, h.perLivres.includes(x), 'perLivres', !h.perLivres.includes(x) && h.perLivres.length >= P.livres)).join('') + '</div>';
      if (P.esp) { const tem = P.linhas.filter(x => x.grau && !P.dobraFixa.includes(x.nome)).map(x => x.nome), n = h.esp.filter(x => tem.includes(x)).length;
        s += '<h3>As melhores ' + conta(n, P.esp, 'escolhidas') + '</h3><p class="lc-dica">Nestas o seu treino conta em dobro.</p><div class="lc-chips">' + tem.map(x => chip(h.esp.includes(x), 'esp', x, x, !h.esp.includes(x) && n >= P.esp)).join('') + '</div>'; }
      return s;
    },
    corpo: () => {
      if (!r.classe) return falta('corpo', 'Corpo e mente');
      const [lc, lp] = r.limites, pl = R.predLista(h), mexer = todos.has('corpo') || r.saldo;
      const prontas = divisoes(R, h);
      const marcada = h.auto.base ? 'equilibrado' : prontas.find(d => d.id === h.divisao &&
        ATR.every(a => h.base[a] === d.heroi.base[a]) && h.pred === d.heroi.pred &&
        ['m1', 'm2'].every(k => h.mais[k] === d.heroi.mais[k]))?.id;
      let s = abre('Corpo e mente', 'O número grande é o que você soma no dado. Pode seguir com a divisão atual.') +
        (prontas.length ? '<div class="lc-divisoes" role="group" aria-label="Divisões prontas de atributos">' +
          prontas.map(d => '<button type="button" aria-pressed="' + (d.id === marcada) + '" data-a="divisao" data-v="' + d.id + '"><b>' + d.nome + (d.id === marcada ? ' <span aria-hidden="true">✓</span>' : '') + '</b><small>' + esc(d.texto) + '</small></button>').join('') + '</div>' : '') +
        (!marcada ? '<p class="lc-dica">Divisão personalizada. Seus pontos só mudam se você tocar em outra divisão ou editar à mão.</p>' : '') + '<div class="lc-atrs' + (mexer ? ' mexe' : '') + '">' +
        ATR.map(a => { const k = r.conta[a], M = r.M[a], L1 = r.teto[a];
          return '<div class="lc-atr' + (r.V[a] > L1 ? ' passou' : '') + '"><em>' + sinal(M) + '</em><b>' + NOME[a] + ' <i>' + (a === h.pred ? 'Seu forte' : M >= 2 ? 'Muito bom' : M === 1 ? 'Bom' : M >= -1 ? 'Comum' : 'Fraco') + '</i></b>' + (mexer ? '<button type="button" data-a="menos" data-v="' + a + '" aria-label="Tirar de ' + NOME[a] + '"' + (h.base[a] <= 3 ? ' disabled' : '') + '>−</button><strong>' + r.V[a] + '</strong><button type="button" data-a="mais" data-v="' + a + '" aria-label="Pôr em ' + NOME[a] + '"' + (r.V[a] >= L1 ? ' disabled' : '') + '>+</button>' : '') + '<small>' + PARA[a] + (mexer && (k.povo || k.evo || k.car || k.poder) ? '<br>' + [k.povo ? '+' + k.povo + ' do povo' : '', k.evo ? '+' + k.evo + ' de evolução' : '', k.car ? '+' + k.car + ' de Característica' : '', k.poder ? '+' + k.poder + ' de poder da classe' : ''].filter(Boolean).join(', ') : '') + '</small></div>'; }).join('') + '</div>';
      if (mexer) {
        s += '<p class="lc-saldo' + (r.saldo ? ' falta' : '') + '">' + (r.saldo > 0 ? 'Sobram ' + r.saldo + ' para pôr em outro atributo.' : r.saldo < 0 ? 'Faltam tirar ' + -r.saldo + ' de algum atributo.' : 'As trocas fecham.') + '</p><p class="lc-dica">Todos começam em 9. Para pôr um ponto em um, tire de outro. Cada um vai até ' + lc + ', e o seu forte até ' + lp + '. A cada 2 pontos acima de 10, você soma mais 1 no dado.</p><div class="lc-linha">';
        if (pl.length) s += '<label class="lc-campo curto"><span>Seu forte (Predileto)</span>' + sel('pred', h.pred, pl.map(a => [a, NOME[a]]), 'Escolha') + '</label>';
        if (h.nivel >= 10) s += '<label class="lc-campo curto"><span>2º Predileto</span>' + sel('pred2', h.pred2, segPred().filter(a => a !== h.pred).map(a => [a, NOME[a]]), 'Escolha') + '</label>';
        if (h.classe === 'avatar') s += '<label class="lc-campo curto"><span>Foco</span>' + sel('foco', h.foco, ['int', 'sab', 'car'].map(a => [a, NOME[a]]), 'Escolha') + '</label>';
        s += '</div>' + bonusPovo(r.povo) + '<div class="lc-linha"><button type="button" class="lc-bt" data-a="sugerir">Arrumar para mim</button><button type="button" class="lc-bt" data-a="zerar">Voltar tudo para 9</button></div>';
      } else s += '<button type="button" class="lc-bt" data-a="todos" data-v="corpo">Quero mexer nos pontos</button>';
      const falt = r.fraquezas.map(f => gaveta('f' + f.nome, esc(f.nome), '<p>' + esc(f.t) + '</p>')).join('');
      if (falt) s += '<h3>O preço</h3><p class="lc-dica">Quem é muito bom em uma coisa é ruim em outra. Atributo baixo dá uma fraqueza, e ela rende boa história.</p>' + falt;
      if (h.classe === 'avatar' || h.classe === 'andarilho-do-vazio' && h.sub === 'receptaculo') { const m = h.classe === 'avatar' ? 2 : 1, v = [].concat(h.resEsc || []); s += '<h3>Resistências ' + conta(v.length, m, 'escolhidas') + '</h3><p class="lc-dica">Onde você escapa melhor do perigo.</p><div class="lc-chips">' + ATR.map(a => chip(v.includes(a), 'resEsc', a, NOME[a], m === 1 && a === 'con' || !v.includes(a) && v.length >= m)).join('') + '</div>'; }
      const ev = R.evolucoes(h);
      if (ev.length) {
        const inter = R.intersDe(h), dp2 = r.misto ? R.duplas(h).filter(d => d.max > d.min) : [];
        s += '<h3>O que você ganhou ao subir de nível</h3><p class="lc-dica">A cada nível par, +1 em um atributo ou uma Característica, que é um poder à parte.' + (ev.some(e => R.grauEm(h, e)) ? ' Também dá para gastar a escolha em um Grau do <b>Domínio Pessoal</b>, no fim da lista. É para quem já conhece o jogo.' : '') + (inter.length ? ' As suas classes juntas abrem ' + (inter.length > 1 ? 'as Interclasses ' : 'a Interclasse ') + inter.map(x => '<b>' + esc(x.nome) + '</b>').join(', ') + ', que ' + (inter.length > 1 ? 'estão' : 'está') + ' na lista.' : '') + '</p>' +
          dp2.map(d => '<label class="lc-campo"><span>Em que nível do herói você chegou ao ' + d.k + 'º de ' + esc(R.cls[d.c].nome) + '? Nele, você ganha +1 e uma Característica.</span>' + sel('quando.' + d.c + d.k, d.n, Array.from({ length: d.max - d.min + 1 }, (_, i) => d.min + i)) + '</label>').join('') + ev.map(e => { const x = h.evol[e.id] || {};
          const at = '<optgroup label="Atributo">' + ATR.filter(a => !(h.classe === 'avatar' && /^[3478]$/.test(e.n)) || !ev.some(o => o.n === e.n && o.id !== e.id && h.evol[o.id]?.t === 'atr' && h.evol[o.id].v === a)).map(a => '<option value="atr:' + a + '"' + (x.t === 'atr' && x.v === a ? ' selected' : '') + '>+1 ' + NOME[a] + '</option>').join('') + '</optgroup>';
          const g = (rot, l) => '<optgroup label="' + rot + '">' + l.map(c => '<option value="car:' + esc(c.nome) + '"' + (x.t === 'car' && x.v === c.nome ? ' selected' : '') + '>' + esc(c.nome) + '</option>').join('') + '</optgroup>';
          const sem = r.povo ? semAcento(r.povo.nome.split(' ')[0]).slice(0, 5) : '~', dp = [...C.dosPovos, ...C.mutacoes].filter(c => semAcento(c.pre).includes(sem) || !c.pre);
          const c = x.t === 'car' && R.carac[x.v], g1 = R.ganhos(h).find(y => y.id === e.id), op1 = g1 && (g1.mais || g1.nome === 'Resiliente') ? R.sobe(h, x.v, h.quando?.pred2 === 10 ? e.n : h.nivel) : [];
          const onde = !op1.length ? '' : op1.length === 1 ? '<p class="lc-dica">+1 em ' + NOME[op1[0]] + ', já somado.</p>' : '<label class="lc-campo"><span>' + (x.v === 'Resiliente' ? g1.mais ? '+1 e resistência em' : 'Resistência em' : '+1 em') + '</span>' + sel('evol.' + e.id + '.a', g1.a, op1.map(a => [a, NOME[a]]), 'Escolha') + '</label>', gr = R.grauEm(h, e) || (x.t === 'grau' ? 1 : 0);
          return '<label class="lc-campo"><span>Nível ' + e.n + '</span><select data-ev="' + e.id + '"><option value="">Escolha</option>' + (e.tipo !== 'car' ? at : '') + (e.tipo !== 'atr' ? (inter.length || c?.req ? g('Interclasses', c?.req && !inter.includes(c) ? [c, ...inter] : inter) : '') + g('Características', C.caracteristicas) + (dp.length ? g('Do seu povo', dp) : '') : '') + (gr ? '<optgroup label="Domínio Pessoal"><option value="grau:1"' + (x.t === 'grau' ? ' selected' : '') + '>Domínio Pessoal, Grau ' + gr + '</option></optgroup>' : '') + '</select></label>' + (x.t === 'grau' ? '<p class="lc-dica">A âncora, a frase e os poderes ficam na tela Escolhas.</p>' : '') + onde + (c ? gaveta('e' + e.id, 'Ler ' + esc(c.nome) + (c.pre && c.pre !== 'Nenhum.' ? '<small> Pede: ' + esc(c.pre) + '</small>' : ''), c.h) : ''); }).join('');
        if (R.vistas(h).some(v => v.classe === 'andarilho-do-vazio' && v.nivel >= 21 && R.sub(v)?.ancora === 'con')) s += '<label class="lc-campo"><span>Ascensão Épica: +4 em Constituição e em</span>' + sel('ascensao', h.ascensao, ATR.filter(a => a !== 'con').map(a => [a, NOME[a]]), 'Escolha') + '</label>';
      }
      return s;
    },
    equip: () => {
      if (!r.classe) return falta('equip', 'O que você carrega?');
      const F = raiz.LunFolha, ouro = h.ouro ?? (r.ante?.po || 0) + (h.ouroDado || 0), dom = r.ataques.filter(a => h.armas.some(w => w.nome === a.nome));
      const vest = [h.armadura, h.escudo && 'escudo'].filter(Boolean).join(' e ');
      let s = abre('O que você carrega?', h.auto.kit ? 'Este é o equipamento de quem começa como ' + r.classe.nome.toLowerCase() + '. Já está tudo na mochila: pode seguir.' : 'Confira as suas coisas antes de sair.') + '<div class="lc-coisas">' +
        dom.map(a => linhaIc(F.armaDe(a.nome), esc(a.nome) + (a.q > 1 ? ' ×' + a.q : ''), 'Role 1d20' + (a.ataque ? ' ' + sinal(a.ataque) : '') + ' para acertar. Se acertar, ' + esc(a.dano) + ' de dano.')).join('') +
        linhaIc('s/escudo', vest ? esc(primeira(vest)) : 'Sem armadura', 'CA ' + r.ca + '. O inimigo precisa tirar ' + r.ca + ' ou mais para acertar você.') +
        h.itens.map(x => linhaIc('s/mochila', esc(x.nome) + (x.q > 1 ? ' ×' + x.q : ''), x.tem ? esc(x.tem) + '.' : x.de === 'ante' ? 'Lembrança do seu passado.' : 'Na mochila.')).join('') + linhaIc('s/lacre', ouro + ' peças de ouro', 'O dinheiro da sua bolsa. No livro, a sigla é po.') + '</div>';
      for (const q of r.classes) { const nE = L.ESTILO_NIVEL[q.id]; if (nE && q.n >= nE) s += '<h3>Seu jeito de lutar' + (r.misto ? ', de ' + q.classe.nome : '') + '</h3><div class="lc-grade larga">' + L.ESTILOS.map(e => cartao(q.estilo === e, 'estilo', (q.k ?? '') + ':' + e, e, estilos[e])).join('') + '</div>'; }
      const od = h.sub === 'bruxa-da-ganancia' ? '2d10' : L.OURO[h.classe] || '1d6';
      return gaveta('trocar', 'Trocar armas, armadura e itens', '<p class="lc-dica">A sua classe começa com: ' + esc(r.classe.equipamento) + '.</p><button type="button" class="lc-bt" data-a="kit">Voltar ao equipamento da classe</button><h3>Armas</h3>' + h.armas.map((a, i) => { const w = R.armas[a.nome]; return '<div class="lc-item"><span><b>' + esc(a.nome) + '</b><small>' + (w ? esc(w.dano + (w.prop !== 'Nenhuma' ? ' · ' + w.prop : '')) + (R.dominaArma(h, w) || a.dom ? '' : ' · <button type="button" class="lc-link" data-a="domina" data-v="' + i + '">sua classe não domina. Domina por outro motivo?</button>') : '') + '</small></span>' + qtd('armas', i, a.q) + '</div>'; }).join('') +
        '<label class="lc-campo"><span>Pôr uma arma</span><select data-add="arma"><option value="">Escolha</option>' + ['Armas simples', 'Armas marciais'].map((g, m) => '<optgroup label="' + g + '">' + C.armas.filter(a => a.marcial === !!m).map(a => '<option value="' + esc(a.nome) + '">' + esc(a.nome + ' · ' + a.dano + ' · ' + a.preco) + '</option>').join('') + '</optgroup>').join('') + '</select></label>' +
        '<h3>Armadura</h3><div class="lc-linha"><label class="lc-campo"><span>Vestida</span>' + sel('armadura', h.armadura, C.armaduras.filter(a => a.cat !== 'escudo').map(a => [a.nome, a.nome + ' · ' + { leve: 'leve', media: 'média', pesada: 'pesada' }[a.cat] + ' · base ' + a.base + ' · ' + a.preco]), 'Nenhuma') + '</label>' + chip(h.escudo, 'escudo', '', 'Escudo') + '</div>' +
        '<h3>Mochila</h3><p class="lc-saldo' + (r.carga > r.cargaMax ? ' falta' : '') + '">Carga: ' + numero(r.carga) + ' de ' + r.cargaMax + ' slots</p>' + h.itens.map((x, i) => '<div class="lc-item"><span><b>' + esc(x.nome) + '</b><small>' + (x.tem ? esc(x.tem) + ' · ' : '') + numero(+x.s || 0) + ' slot</small></span>' + qtd('itens', i, x.q) + '</div>').join('') +
        '<label class="lc-campo"><span>Pôr na mochila</span><select data-add="item"><option value="">Escolha</option><optgroup label="Pacotes">' + C.pacotes.map(p => '<option value="p:' + esc(p.nome) + '">Pacote: ' + esc(p.nome + ' · ' + p.preco) + '</option>').join('') + '</optgroup><optgroup label="Ferramentas">' + C.ferramentas.map(p => '<option value="f:' + esc(p.nome) + '">' + esc(p.nome + ' · ' + p.preco) + '</option>').join('') + '</optgroup><optgroup label="Itens">' + C.itens.map(p => '<option value="i:' + esc(p.nome) + '">' + esc(p.nome + ' · ' + p.preco) + '</option>').join('') + '</optgroup></select></label>' +
        '<div class="lc-linha"><label class="lc-campo"><span>Outra coisa</span><input class="lc-outro" placeholder="Nome do item"></label><label class="lc-campo curto"><span>Slots</span><select class="lc-outroS"><option>0</option><option value="0.5">1/2</option><option selected>1</option><option>2</option><option>3</option></select></label><button type="button" class="lc-bt" data-a="outro">Pôr</button></div>' +
        '<h3>Ouro</h3><p class="lc-dica">' + (r.ante ? r.ante.po + ' po do passado' : 'O passado dá um pouco') + ', mais ' + od + ' da classe. No nível 1, até 35 po.</p><div class="lc-linha"><button type="button" class="lc-bt" data-a="ouro" data-v="' + od + '">Rolar ' + od + '</button><label class="lc-campo curto"><span>Ouro na bolsa</span><input type="number" min="0" data-n="ouro" value="' + ouro + '"></label></div>') + s;
    },
    magias: () => {
      const pri = primeiras(), ms = conjuros(), todas = ms.flatMap(minhasDe), m = r.magia;
      let s = abre('Que magias você sabe?', pri && h.auto.magia ? 'Estas são as primeiras que o livro indica. Toque no nome para ler, e siga se gostar.' : h.auto.magia && todas.length ? 'Já separamos algumas que ajudam. Toque no nome para ler, e siga se gostar.' : todas.length ? 'Toque no nome para ler o que cada uma faz.' : 'Escolha as suas na lista. Os nomes abrem a explicação.');
      if (m.varias) s += '<p class="lc-dica">Cada classe tem as magias dela, pelo nível dela. ' + (m.pm ? 'Os PM são um só monte: você tem ' + m.pm + (m.paga > Math.max(...ms.map(q => q.circ)) ? ', e pode pagar até o ' + m.paga + 'º círculo para deixar mais fortes as magias que já sabe' : '') + '.' : '') + (m.pacto && m.pm ? ' Os Espaços de Pacto ficam à parte. PM pagam magia de Bruxo, e um Espaço paga magia de outra classe.' : '') + '</p>';
      return s + ms.map(q => (m.varias ? '<h3 class="lc-daclasse">' + esc(q.nome) + '</h3>' : '') + umaClasse(q)).join('');
    },
    escolhas: () => abre('O que só você sabe fazer?', r.opcoes.length ? 'A sua classe deixa escolher. Já marcamos as que ajudam em qualquer mesa. Troque se outra parecer mais legal.' : 'Você pode seguir com o caminho que já escolheu.') +
      telaDuasSub() + r.opcoes.map(e => (e.k === 'dominio' ? telaDominio() : '') + '<h3>' + esc(e.nome) + ' ' + conta(e.tem.length, e.q, '') + '</h3><p class="lc-dica">' + esc(e.dica) + '</p><div class="lc-opcoes">' + e.ops.map(o => { const on = e.tem.includes(o.nome); return '<button type="button" class="lc-opcao" aria-pressed="' + on + '" data-a="opcao" data-v="' + esc(e.k + ':' + o.nome) + '"><i aria-hidden="true"></i><span><b>' + esc(o.nome) + (o.custo ? ' <u>' + esc(String(o.custo)) + '</u>' : '') + '</b><small>' + esc(String(o.t || '').replace(/<[^>]+>/g, '')) + '</small></span></button>'; }).join('') + '</div>').join(''),
    nome: () => {
return abre('Como chamam você?', 'Só o nome já basta. O resto pode ficar em branco e ser escrito depois, na ficha.') + campo('nome', 'Nome', h.nome, 'Um nome fácil de gritar no meio da luta') + campo('frase', 'Quem é você, em uma frase', h.frase, 'Uma coveira que perdeu o barco.') +
        (r.classe?.pergunta ? campo('resposta', esc(r.classe.pergunta), h.resposta, 'Uma linha basta', 2) : '') + campo('aparencia', 'Aparência', h.aparencia, (r.povo?.cara || '').replace(/^./, x => x.toUpperCase()), 2) +
        '<h3>Retrato</h3><p class="lc-dica">Toque em uma arte ou ponha a sua. No fim, na Ficha, dá para acertar o corte e pôr imagem em outros lugares.</p>' + fontes('faixa') +
        gaveta('linguas', 'Idiomas e ferramentas', campo('idiomas', 'Idiomas', h.idiomas, r.povo?.idi || 'Comum') + campo('ferramentas', 'Ferramentas a mais', h.ferramentas, R.povoFer(h) || 'As da classe e do passado já entram')) +
        gaveta('mar', 'Treino de Marinheiro', '<p class="lc-dica">Treinou no mar, entre uma aventura e outra? Diga até onde foi. Não treinou? Deixe como está.</p><label class="lc-campo"><span>Etapas prontas</span>' + sel('mar.etapa', h.mar.etapa, L.MAR.map((x, i) => [i + 1, (i + 1) + 'ª · ' + x[2].split(/[:,]/)[0]]).filter((x, i) => L.MAR[i][1] <= h.nivel || +h.mar.etapa > i), 'Nenhuma') + '</label>' + (h.mar.etapa > 1 ? '<label class="lc-campo"><span>O seu posto na batalha</span>' + sel('mar.posto', h.mar.posto, L.POSTOS, 'Escolha') + '</label>' : '') + (h.mar.etapa > 3 ? '<label class="lc-campo"><span>+1 em</span>' + sel('mar.a', h.mar.a, [['des', 'Destreza'], ['sab', 'Sabedoria']], 'Escolha') + '</label>' : '')) +
        gaveta('raros', 'Golpes raros do grupo', '<p class="lc-dica">São prêmio de aventura, para bater em dupla. Marque só os que o Mestre já deu ao grupo.</p><div class="lc-chips">' + C.golpes.raros.map(g => chip(h.raros.includes(g.nome), 'raros', g.nome, esc(g.nome))).join('') + '</div>');
    },
    divida: () => abre('A quem você deve?', 'Em Lunária, todo mundo deve a alguém. É daí que saem as aventuras. Sem ideia? Role o dado.') + '<button type="button" class="lc-bt" data-a="divida">Rolar uma ideia</button>' + (aviso ? '<p class="lc-ideia">' + esc(aviso) + '</p>' : '') +
      campo('divida.quem', 'Devo a', h.divida.quem, 'Anselmo, meu cunhado') + campo('divida.quita', 'O que quita', h.divida.quita, 'Um barco de pesca', 2) + campo('divida.nunca', 'Se eu nunca pagar', h.divida.nunca, 'Ele conta no porto. Ninguém mais embarca comigo', 2) + campo('notas', 'Outras notas', h.notas, 'Pode ficar em branco', 3),
    ficha: () => {
      const abas = [['paginas', 'Páginas'], ['imagens', 'Imagens'], ['papel', 'Papel e cor'], ['ajustes', 'Ajustes']];
      const faltas = pendencias();
      return '<h2>' + esc(h.nome.trim() || 'Sua ficha') + '</h2><p class="lc-dica">' + (op.levar ? 'Leve para a mesa da oficina ou monte aqui do seu jeito.' : 'Baixe agora ou monte do seu jeito. No PDF dá para escrever e marcar.') + '</p>' + (op.levar ? '<div class="lc-linha"><button type="button" class="lc-bt forte" data-a="levar">Levar para a oficina</button></div>' : '<div class="lc-linha"><button type="button" class="lc-bt forte" data-a="pdf">Baixar o PDF</button><button type="button" class="lc-bt" data-a="imprimir">Imprimir</button></div>') +
        '<div class="lc-subir lc-linha">' + (h.nivel >= 25 ? '<p>O nível 25 é o topo.</p>' : h.classe ? '<button type="button" class="lc-bt forte" data-a="subirNivel">Subir de nível</button>' : '') +
        (h.classe ? '<button type="button" class="lc-bt forte" data-a="jogar">Jogar</button>' : '') +
        (ultimoNivel ? '<button type="button" class="lc-link" data-a="desfazerNivel">Desfazer o último nível</button>' : '') + '</div>' +
        (faltas.length ? '<section class="lc-faltam" aria-labelledby="lc-pendencias"><h3 id="lc-pendencias">Antes de jogar</h3><ul>' +
          faltas.map(({ texto }, i) => '<li><button type="button" class="lc-link" data-a="pendencia" data-v="' + i + '">' + esc(texto) + '</button></li>').join('') + '</ul></section>' : '') +
        '<div class="lc-monta"><div class="lc-ver"><div class="lc-vira"><button type="button" class="lc-bt" data-a="folhear" data-v="-1" aria-label="Folha anterior">‹</button><span class="lc-qual" role="status"></span><button type="button" class="lc-bt" data-a="folhear" data-v="1" aria-label="Próxima folha">›</button></div>' +
        '<button type="button" class="lc-bt lc-zoom" data-a="zoom" aria-expanded="' + zoom + '" aria-controls="lc-leitura">' + (zoom ? 'Ver a folha inteira' : 'Ampliar folha para ler') + '</button>' +
        (zoom ? '<p class="lc-dica">Deslize para os lados ou use as setas na folha ampliada.</p>' : '') +
        '<div id="lc-leitura" class="lc-previa' + (zoom ? ' zoom" tabindex="0' : '') + '" role="region" aria-label="' + (zoom ? 'Folha ampliada' : 'Prévia da folha') + '"><div class="lc-papel lunPaginas"></div></div></div>' +
        '<div class="lc-mexe"><div class="lc-abas" role="group" aria-label="Montar a ficha">' + abas.map(([k, n]) => '<button type="button" data-a="aba" data-v="' + k + '" aria-pressed="' + (aba === k) + '">' + n + '</button>').join('') + '</div>' + ABAS[aba]() + '</div></div>' +
        '<h3>Nunca jogou? Comece por aqui</h3>' + [...F.guia(h, r), ...F.golpesEmDupla(r).folha.map(x => x.solto ? x : ({ ...x, t: 'Golpe em dupla: ' + x.t.toLowerCase().replace('golpe do par', 'Golpe do Par') }))].map(x => gaveta('guia' + x.t, x.t, x.h)).join('');
    },
  };
  /* ---------- montar a ficha: páginas, imagens, papel e ajustes ---------- */
  const ONDE = { faixa: '.lunPage:first-child .lunFaixa .lunImg', outras: '.lunPage:not(:first-child) .lunFaixa .lunImg', espelho: '.lunNoEspelho', inteira: '.lunCartaz', recorte: '.lunRecorte' };
  const LUGARES = { faixa: ['Topo da Mesa', 'A faixa pintada atrás do nome.'], outras: ['Topo das outras', 'A faixa de Poderes, História e Como jogar.'], espelho: ['Espelho', 'A moldura da folha de História. Vazia, serve para desenhar à mão.'], inteira: ['Folha inteira', 'Um retrato que ocupa a folha toda.'], recorte: ['Recorte', 'O herói sem fundo, solto no canto da Mesa.'] };
  const PAGS = { recursos: () => [r.recursos.principal[0]?.nome || 'Recursos', 'O que a sua classe gasta e marca.'], poderes: () => ['Poderes', 'O texto do que você sabe fazer.'], magias: () => ['Magias', 'Cada magia, com custo e efeito.'], historia: () => ['História', 'Dívida, retrato, aparência e notas.'], guia: () => ['Como jogar', 'O básico das regras, para quem está começando.'], dupla: () => ['Golpes em Dupla', 'Os golpes que você faz com um amigo.'], imagem: () => ['Retrato', 'A sua imagem na folha inteira.'], notas: () => ['Anotações', 'Folha pautada para a campanha.'] };
  const PARTES = { frase: 'Frase do herói', sabe: 'O que sabe', anotacoes: 'Anotações da sessão', fraquezas: 'Fraquezas', divida: 'Dívida', retrato: 'Espelho', pergunta: 'Pergunta da classe', aparencia: 'Aparência', campanha: 'Notas da campanha' };
  const ordem = () => [...new Set([...h.ordem.filter(k => F.FOLHAS.includes(k)), ...F.FOLHAS])].filter(k => (k !== 'magias' || r.magia) && (k !== 'recursos' || r.recursos.vale));
  const junto = k => k === 'recursos' && h.pag.recursos !== 'propria' && F.temFolha(h, 'poderes');
  const muda = o => { Object.assign(h.im[lugar] ||= {}, o); const i = F.imagem(h, lugar, artes), x = $('.lc-corte img'); if (i && x) { x.style.objectPosition = x.style.transformOrigin = i.p; x.style.transform = 'scale(' + i.z + ')'; } alvo.querySelectorAll('[data-im]').forEach(e => { if (h.im[lugar][e.dataset.im] != null) e.value = h.im[lugar][e.dataset.im]; }); };
  function fontes(k) {
    const u = h.im[k]?.u || '', fab = k === 'faixa' || k === 'outras' || k === 'inteira', ops = [];
    const viu = new Set(), arte = (c, n) => { if (artes[c] && !viu.has(artes[c].u)) { viu.add(artes[c].u); ops.push([c, n, artes[c]]); } };
    if (fab) ops.push(['', 'Automática', F.imagem({ ...h, im: { ...h.im, [k]: {} } }, k, artes)]);
    if (ops[0]?.[2]) viu.add(ops[0][2].u);
    if (k !== 'faixa') ops.push(['igual', 'Igual ao topo', F.imagem(h, 'faixa', artes)]);
    for (const q of r.classes) { if (q.sub) arte(q.id + '/' + q.sub.id, r.misto ? q.sub.nome : 'Subclasse'); arte(q.id, r.misto ? q.classe.nome : 'Classe'); } arte('povo/' + h.povo, 'Povo');
    Object.entries(h.fotos).forEach(([c, f], i) => ops.push(['minha:' + c, 'Minha ' + (i + 1), { u: f, p: '50% 25%' }]));
    ops.push(['nenhuma', k === 'espelho' ? 'Vazia, para desenhar' : 'Nenhuma', null]);
    const at = u || (fab ? '' : 'nenhuma');
    return '<div class="lc-fontes">' + ops.map(([v, n, i]) => '<button type="button" data-a="fonte" data-v="' + k + '|' + v + '" aria-pressed="' + (v === at) + '">' + (i ? '<img alt="" src="' + i.u + '" style="object-position:' + i.p + '">' : '<i></i>') + '<span>' + n + '</span></button>').join('') +
      '<button type="button" class="por" data-a="foto" data-v="' + k + '"><i>+</i><span>Pôr a minha</span></button></div>';
  }
  const ABAS = {
    paginas: () => {
      const l = ordem(), modo = (k, v, ops) => '<select data-pg="' + k + '" aria-label="Como entra: ' + esc(PAGS[k]()[0]) + '">' + ops.map(([a, b]) => '<option value="' + a + '"' + (a === String(v) ? ' selected' : '') + '>' + b + '</option>').join('') + '</select>';
      return '<p class="lc-dica">Marque o que entra e mude a ordem. <b class="lc-quantas"></b></p><div class="lc-chips">' + chip(false, 'pronta', 'curta', 'Só o de jogar') + chip(false, 'pronta', 'nova', 'Primeira vez') + chip(false, 'pronta', 'tudo', 'Tudo') + '</div>' +
        '<ul class="lc-pags"><li class="on"><span class="lc-caixinha" aria-hidden="true">✓</span><div><b>Mesa</b><small>Os números do jogo. Vem sempre primeiro.</small></div></li>' + l.map((k, i) => { const [n, t] = PAGS[k](), on = F.temFolha(h, k), jt = junto(k);
          return '<li class="' + (on ? 'on' : '') + '"><button type="button" class="lc-caixinha" data-a="pag" data-v="' + k + '" aria-pressed="' + !!on + '" aria-label="' + esc(n) + '">' + (on ? '✓' : '') + '</button><div><b>' + esc(n) + '</b><small>' + t + '</small></div>' +
            (on && k === 'recursos' && F.temFolha(h, 'poderes') ? modo(k, h.pag.recursos === 'propria' ? 'propria' : 'junto', [['junto', 'No alto dos Poderes'], ['propria', 'Em folha própria']]) : on && k === 'historia' ? modo(k, h.pag.historia === 'propria' ? 'propria' : 'junto', [['junto', 'Junto dos Poderes, se couber'], ['propria', 'Em folha própria']]) : on && k === 'notas' ? modo(k, Math.min(4, +h.pag.notas || 1), [['1', '1 folha'], ['2', '2 folhas'], ['3', '3 folhas'], ['4', '4 folhas']]) : '') +
            (on && !jt ? '<span class="lc-setas"><button type="button" data-a="move" data-v="' + k + ':-1" aria-label="Subir ' + esc(n) + '"' + (i ? '' : ' disabled') + '>↑</button><button type="button" data-a="move" data-v="' + k + ':1" aria-label="Descer ' + esc(n) + '"' + (i < l.length - 1 ? '' : ' disabled') + '>↓</button></span>' : '') + '</li>'; }).join('') + '</ul>' +
        '<h3>Partes de dentro</h3><div class="lc-chips">' + Object.entries(PARTES).map(([k, n]) => chip(F.parte(h, k), 'parte', k, n)).join('') + '</div>';
    },
    imagens: () => {
      const i = F.imagem(h, lugar, artes), q = h.im[lugar] || {}, [x, y] = (i?.p || '50% 50%').split(' ').map(parseFloat), u = q.u || '';
      const reg = (k, n, v, a, b, s) => '<label class="lc-regua"><span>' + n + '</span><input type="range" data-im="' + k + '" min="' + a + '" max="' + b + '" step="' + s + '" value="' + v + '"></label>';
      return '<p class="lc-dica">São cinco lugares, cada um com a sua imagem.</p><div class="lc-chips">' + Object.entries(LUGARES).map(([k, v]) => chip(lugar === k, 'lugar', k, v[0])).join('') + '</div><p class="lc-dica">' + LUGARES[lugar][1] + '</p>' +
        fontes(lugar) + '<p class="lc-dica lc-soPc">Também dá para arrastar um arquivo até aqui ou colar com Ctrl+V.</p>' +
        (i ? '<div class="lc-corte" style="aspect-ratio:' + razao[lugar] + '">' + F.quadro(lugar === 'recorte' ? { ...i, cabe: true } : i) + '</div><p class="lc-dica">Arraste a imagem para acertar o corte.</p>' + reg('z', 'Tamanho', i.z, 1, 4, .05) + reg('x', 'De lado', x, 0, 100, 1) + reg('y', 'Altura', y, 0, 100, 1) +
          '<div class="lc-chips">' + chip(!q.tom, 'tom', '', 'Cores dela') + chip(q.tom === 'classe', 'tom', 'classe', 'Cor da ficha') + chip(q.tom === 'pb', 'tom', 'pb', 'Preto e branco') + '</div><div class="lc-chips">' + (lugar !== 'recorte' ? chip(q.cabe, 'cabe', '', 'Mostrar inteira, sem cortar') : '') + (u.startsWith('minha:') ? '<button type="button" class="lc-bt" data-a="semFundo">Apagar o fundo liso</button><button type="button" class="lc-bt" data-a="tiraFoto">Jogar fora esta imagem</button>' : '') + (Object.keys(q).some(k => k !== 'u') ? '<button type="button" class="lc-bt" data-a="corteNovo">Desfazer o corte</button>' : '') + '</div>' : '');
    },
    papel: () => '<div class="lc-opcoes">' + [['arte', 'Com arte', 'A faixa pintada e as cores da classe.'], ['economico', 'Pouca tinta', 'Papel branco, com os desenhos em linha fina.'], ['pb', 'Preto e branco', 'Tudo em cinza, com a arte. Para impressora sem cor.']].map(([k, n, t]) => '<button type="button" class="lc-opcao" aria-pressed="' + ((h.papel || 'arte') === k) + '" data-a="papel" data-v="' + k + '"><i aria-hidden="true"></i><span><b>' + n + '</b><small>' + t + '</small></span></button>').join('') + '</div>' +
      '<div class="lc-linha"><label class="lc-campo curto"><span>Cor da ficha</span><input type="color" data-t="cor" value="' + (h.cor || CORES[F.rosto(h).classe] || '#7a4a2a') + '"></label>' + (h.cor ? '<button type="button" class="lc-bt" data-a="corClasse">Voltar à cor da classe</button>' : '') + '</div>' +
      '<div class="lc-chips">' + chip(h.moldura !== false, 'moldura', '', 'Moldura na folha') + chip(h.textos !== 'nomes', 'textos', '', 'Texto completo dos poderes') + '</div><p class="lc-dica">Para imprimir: papel A4, tamanho 100%, sem margem. Se a impressora cortar a borda, use “Ajustar à página”.</p>',
    ajustes: () => {
            const lista = [...r.poderes.filter(p => !/^(car|meu)$/.test(p.grupo)), ...h.fora.map(x => { const [grupo, nome] = x.split('|'); return { grupo, nome }; })];
      const b = (rot, v, de, k) => '<div class="lc-num"><span>' + rot + '<small>' + de + '</small></span><strong>' + v + '</strong>' + (k ? '<label>Ajuste<input type="number" data-n="extra.' + k + '" value="' + (h.extra[k] || 0) + '"></label>' : '') + '</div>';
      return gaveta('contar', 'Contar uma coisa minha', '<p class="lc-dica">Cargas de um item mágico, flechas especiais, favores de um deus: vira uma linha de bolinhas para marcar.</p>' + h.contadores.map((p, i) => '<div class="lc-meu lc-contar">' + campo('contadores.' + i + '.nome', 'O que é', p.nome, 'Varinha do velho') + '<label class="lc-campo curto"><span>Quantas</span><input type="number" min="1" max="99" data-n="contadores.' + i + '.q" value="' + (p.q || 1) + '"></label><label class="lc-campo"><span>Volta</span>' + sel('contadores.' + i + '.volta', p.volta, ['descanso curto', 'descanso longo', 'por semana'], 'Não volta') + '</label><button type="button" class="lc-link" data-a="tiraContador" data-v="' + i + '">Tirar</button></div>').join('') + '<button type="button" class="lc-bt" data-a="maisContador">Pôr mais um</button>') +
        gaveta('meus', 'Escrever um poder meu', '<p class="lc-dica">Item mágico, bênção do Mestre, combinado da mesa: escreva aqui e entra na ficha.</p>' + h.poderes.map((p, i) => '<div class="lc-meu">' + campo('poderes.' + i + '.nome', 'Nome', p.nome) + campo('poderes.' + i + '.t', 'O que faz', p.t, '', 2) + '<button type="button" class="lc-link" data-a="tiraPoder" data-v="' + i + '">Tirar</button></div>').join('') + '<button type="button" class="lc-bt" data-a="maisPoder">Pôr mais um</button>') +
        gaveta('fora', 'Escolher os poderes que aparecem', '<div class="lc-chips">' + lista.map(p => chip(!h.fora.includes(p.grupo + '|' + p.nome), 'fora', p.grupo + '|' + p.nome, esc(p.nome))).join('') + '</div>') +
        gaveta('contas', 'Conferir e ajustar as contas', '<p class="lc-dica">Já estão feitas. Use o ajuste só se um item mágico, um poder ou o Mestre mudar o número.</p><div class="lc-nums">' +
          b('PV', r.pv ?? '?', r.misto ? r.classe.dado + ' cheio, depois a média do dado de cada classe, com Constituição ' + sinal(r.M.con) : r.classe ? r.classe.dado + ' cheio' + (h.nivel > 1 ? ', depois ' + (r.dado / 2 + 1) + ' por nível' : '') + ', com Constituição ' + sinal(r.M.con) : 'escolha a classe', 'pv') +
          b('CA', r.ca, esc(r.caDe), 'ca') + b('Iniciativa', sinal(r.ini), 'Destreza ' + sinal(r.M.des), 'ini') + b('Deslocamento', r.desl, r.desl2 || 'do povo', 'desl') +
          b('Percepção passiva', r.passiva, '10 e o bônus de Percepção') + b('Bônus de Proficiência', '+' + r.pb, 'nível ' + h.nivel) +
          (r.magia ? (r.magia.varias || [r.magia]).map((m, i) => b('CD de magia' + (r.magia.varias ? ', ' + m.nome : ''), m.cd, '8, PB e ' + NOME[m.atr], i ? '' : 'cd')).join('') + (r.magia.pm ? b('PM', r.magia.pm, r.magia.efetivo ? 'nível de conjurador ' + r.magia.efetivo : 'pela tabela', 'pm') : '') : '') + b('Ataques', r.ataques.map(a => sinal(a.ataque))[0], esc(r.ataques[0]?.nome || ''), 'ataque') + '</div>' +
          '<p class="lc-dica">Ganhou proficiência em outra resistência, por um item ou um acordo com o Mestre? Marque aqui. A de Resiliente já entra sozinha.</p><div class="lc-chips">' + ATR.map(a => chip(h.resExtra.includes(a) || r.res[a].tem, 'resExtra', a, NOME[a] + ' ' + sinal(r.res[a].b), r.res[a].tem && !h.resExtra.includes(a))).join('') + '</div>');
    },
  };
  const dizCaminho = (s, n, k) => { const p = s.poderes, cedo = p.filter(x => x.n <= Math.max(3, n)), tarde = p.filter(x => !cedo.includes(x));
    return '<h3>O que este caminho dá</h3>' + poderes('s' + k, cedo) + (tarde.length ? gaveta('tarde' + k, '<small>Mais tarde, do nível ' + tarde[0].n + ' em diante</small>', poderes('t' + k, tarde)) : ''); };
  const falta = (k, t) => abre(t, 'Escolha primeiro a sua classe.') + '<button type="button" class="lc-bt forte" data-a="passo" data-v="classe">Escolher a classe</button>';
  /* o segundo Predileto sai da lista das suas classes */
  const segPred = () => segundos(R, h);
  const estrela = (c, s) => semAcento(s.nome).endsWith(semAcento(c.estrela)) ? 1 : 0;
  const livres = p => '<div class="lc-linha">' + p.livre.map(n => '<label class="lc-campo curto"><span>+' + n + ' do povo em</span>' + sel('mais.m' + n, h.mais['m' + n], ATR.filter(a => !p.mais[a] && !p.livre.some(o => o !== n && h.mais['m' + o] === a)).map(a => [a, NOME[a]]), 'Escolha') + '</label>').join('') + '</div>';
  function bonusPovo(p, sugerir = false) {
    if (!p?.livre.length) return '';
    let modo = '';
    if (p.id === 'humano') {
      modo = '<label class="lc-campo"><span>Bônus de atributos do Humano</span>' +
        sel('mais.modo', h.mais.modo || 'distribuir', [
          ['distribuir', '+2 em um atributo e +1 em outro'],
          ['todos', '+1 nos seis atributos']
        ]) + '</label>';
      if (h.mais.modo === 'todos') return modo;
    }
    if (sugerir && h.auto.base) {
      const nomes = p.livre.map(n => NOME[h.mais['m' + n]]).filter(Boolean);
      if (nomes.length) return modo + '<p class="lc-dica">Os pontos à escolha já foram para ' + nomes.join(' e ') + '. Dá para trocar em Corpo e mente.</p>';
    }
    return modo + livres(p);
  }
  const maisDe = p => p.id === 'humano' ? '+2 e +1 à escolha ou +1 nos seis' : [...ATR.filter(a => p.mais[a]).sort((a, b) => p.mais[b] - p.mais[a]).map(a => '+' + p.mais[a] + ' ' + NOME[a]), ...p.livre.map(n => '+' + n + ' à escolha')].join(', ');
  const qtd = (k, i, q) => '<span class="lc-qtd"><button type="button" data-a="qtd" data-v="' + k + ':' + i + ':-1" aria-label="Menos um">−</button><b>' + (q || 1) + '</b><button type="button" data-a="qtd" data-v="' + k + ':' + i + ':1" aria-label="Mais um">+</button></span>';

  /* a conjuração de cada classe, com o lugar onde as magias dela ficam guardadas */
  const conjuros = () => conjurosDe(r).map(m => ({ ...m, H: casaDe(m.k), pre: m.k == null ? '' : m.k + '@' }));
  const minhasDe = m => [...m.H.truques, ...m.sempre, ...m.H.magias, ...m.H.grimorio].filter((x, i, l) => R.magias[x] && l.indexOf(x) === i);
  function umaClasse(m) {
    const F = raiz.LunFolha, h = m.H, minhas = minhasDe(m);
    const ler = x => { const M = R.magias[x]; return '<div class="lc-feitico">' + icone(F.magiaDe(M)) + gaveta('g' + m.pre + x, esc(x) + (h.grimorio.includes(x) && !h.magias.includes(x) ? ' <small>só no grimório</small>' : m.sempre.includes(x) ? ' <small>sempre pronta</small>' : ''), '<p class="lc-dica">' + esc(M.cab) + '</p>' + M.h) + '</div>'; };
    const t = minhas.filter(x => !R.magias[x].c), g = minhas.filter(x => R.magias[x].c), pm = r.magia.pm || m.pm; let s = '';
    if (t.length) s += '<h3>Truques</h3><p class="lc-dica">São de graça. Use quantas vezes quiser.</p>' + t.map(ler).join('');
    if (g.length) s += '<h3>Magias</h3><p class="lc-dica">' + (m.espacos && !m.pm ? 'Cada uma gasta um espaço. Você tem ' + m.espacos + '.' : pm ? 'Cada uma gasta PM, os Pontos de Magia. Você tem ' + pm + ' e eles voltam no descanso longo.' : 'Leia no seu poder como usar.') + '</p>' + g.map(ler).join('');
    return s + (minhas.length ? gaveta('trocaMagia' + m.pre, 'Trocar magias', listaMagias(m)) : '<h3>Escolha as suas</h3>' + listaMagias(m));
  }
  function listaMagias(m) {
    const h = m.H, q = semAcento(buscaMagia);
    let s = '<p class="lc-dica">Você conjura com ' + NOME[m.atr] + '. Marque as que quiser. Toque no nome para ler.</p>';
    const pri = primeiras(); if (pri) s += '<button type="button" class="lc-bt" data-a="primeiras">Voltar às que o livro indica</button>';
    s += '<p>' + (m.truques == null ? 'Truques: ' + h.truques.length : m.truques ? 'Truques ' + conta(h.truques.length, m.truques, '') : '') + ' · ' + (m.magias == null ? 'Magias: ' + h.magias.length + ' (veja quantas no texto da subclasse)' : 'Magias ' + m.rot + ' ' + conta(h.magias.filter(x => !m.sempre.includes(x)).length, m.magias, '')) + (m.grim ? ' · Grimório ' + conta(new Set([...h.magias, ...h.grimorio]).size, m.grim, '') : '') + '</p>';
    if (m.sempre.length) s += '<p class="lc-dica">Sempre preparadas pelo Domínio: ' + esc(m.sempre.join(', ')) + '.</p>';
    if (m.grim) s += '<p class="lc-dica">A primeira marca prepara a magia. A segunda deixa só no grimório. A terceira tira.</p>';
    if (m.circ > 1) s += '<label class="lc-campo"><span>Procurar magia</span><input data-busca="magia" value="' + esc(buscaMagia) + '"></label>';
    for (let k = 0; k <= m.circ; k++) {
      if (!k && !m.truques && m.truques !== null) continue;
      const l = R.opcoesMagia(m, k), chosen = l.filter(x => h.truques.includes(x) || h.magias.includes(x) || h.grimorio.includes(x)); if (!l.length) continue;
      const key = 'm' + m.pre + k; 
      s += '<details class="lc-gaveta lc-circ" data-d="' + key + '"' + (abertos.has(key) ? ' open' : '') + '><summary>' + (k ? k + 'º círculo <small>' + (m.pm ? m.custo[k] + ' PM cada' : '') + '</small>' : 'Truques') + (chosen.length ? ' <small>' + chosen.length + ' escolhidas</small>' : '') + '</summary><div data-lista="magia">' + l.map(x => { const M = R.magias[x], on = k ? h.magias.includes(x) : h.truques.includes(x), g = !on && h.grimorio.includes(x);
        return '<div class="lc-magia"' + (q && !semAcento(x).includes(q) ? ' hidden' : '') + '><button type="button" class="lc-marca' + (g ? ' g' : '') + '" aria-pressed="' + (on || g) + '" data-a="magia" data-v="' + m.pre + k + ':' + esc(x) + '"' + (m.sempre.includes(x) ? ' disabled' : '') + ' aria-label="' + esc(x) + '"></button>' + gaveta('l' + m.pre + x, esc(x) + (g ? ' <small>só no grimório</small>' : ''), '<p class="lc-dica">' + esc(M.cab) + '</p>' + M.h) + '</div>'; }).join('') + '</div></details>';
    }
    return s;
  }
  const primeiras = () => h.nivel === 1 && !h.outras.length ? C.primeiras[r.classe?.nome] || (h.sub === 'soberano-do-nada' ? C.primeiras['Andarilho do Carisma'] : null) : null;

  function pendencias() {
    const lista = [];
    const por = (texto, passo, alvo = '') => {
      if (!lista.some(p => p.passo === passo && p.alvo === alvo)) lista.push({ texto, passo, alvo });
    };
    if (!h.classe) por('Escolher a classe', 'classe');
    if (!h.povo) por('Escolher o povo', 'povo');
    if (!h.ante) por('Escolher o passado', 'passado');
    if (!h.nome.trim()) por('Dar um nome ao herói', 'nome', '[data-t="nome"]');
    if (r.dominio && !h.dominio?.ancora?.trim()) por('Definir a âncora do Domínio', 'escolhas', '[data-t="dominio.ancora"]');
    for (const v of R.vistas(h)) if (v.duasSub?.sub && v.nivel >= 7 && !R.caminho(v).desvio && R.caminho(v).niveis.some(n => n <= v.nivel)) por('Dizer em que nível desviou', 'escolhas', '[data-d="duasSub-' + v.classe + '"]');
    for (const q of r.classes.filter(q => q.duasSub?.pendente)) {
      por('Escolher o próximo poder de ' + q.classe.nome, 'escolhas', '[data-d="duasSub-' + q.id + '"]');
    }
    for (const e of r.opcoes.filter(e => e.tem.length < e.q && e.ops.length)) {
      por('Completar ' + e.nome, 'escolhas', '[data-a="opcao"][data-v^="' + CSS.escape(e.k + ':') + '"][aria-pressed=false]');
    }
    for (const m of conjuros()) {
      const faltaTruque = m.H.truques.length < m.truques;
      if (faltaTruque || m.H.magias.filter(x => !m.sempre.includes(x)).length < m.magias ||
          new Set([...m.H.magias, ...m.H.grimorio]).size < m.grim) {
        por('Completar magias de ' + R.cls[m.H.classe || h.classe].nome, 'magias', '[data-d="m' + m.pre + (faltaTruque ? 0 : 1) + '"]');
      }
    }
    if (r.per && h.classe && (h.per.length < r.per.q || h.perLivres.length < r.per.livres)) {
      por('Completar as perícias', 'talentos', '[data-a="per"]:not(:disabled),[data-a="perLivres"]:not(:disabled)');
    }
    const evolucao = R.evolucoes(h).find(e => !h.evol[e.id]);
    if (evolucao) por('Escolher o ganho do nível ' + evolucao.n, 'corpo', '[data-ev="' + CSS.escape(evolucao.id) + '"]');
    if (r.saldo) por('Fechar as trocas de atributos', 'corpo', '.lc-atrs button:not(:disabled)');
    for (const alerta of r.avisos) {
      if (/armadura|escudo|Carga acima|anda 3 m|Fúria/.test(alerta)) por(alerta, 'equip', '[data-d="trocar"] summary');
      else if (/passou do limite|Para juntar classes,/.test(alerta)) {
        por(alerta, 'corpo', '.lc-atrs button:not(:disabled)');
      }
    }
    return lista.slice(0, 3);
  }

  function refazNivel() {
    const n = nivelando;
    n.rascunho = subirNivel(R, h, n.classe, n.pedidos, n.antes);
  }
  const faltaAncora = () => nivelando.rascunho.escolhas.some(e => e.id === 'ancora' && !e.valor.trim());
  function telaNivel(foco) {
    const { classe, rascunho } = nivelando, { heroi, escolhas, antes, depois } = rascunho;
    const classes = R.vistas(h), ganhos = ganhosNivel(antes, depois);
    const ler = poderes('nivel-', ganhos.poderes);
    const seletor = (id, nome, v, ops) => '<label class="lc-campo"><span>' + esc(nome) + '</span>' + sel(id, v, ops) + '</label>';
    caixa.innerHTML = '<h2>Nível ' + heroi.nivel + '</h2><div class="lc-novidades">' +
      (classes.length > 1 ? seletor('nivel-classe', 'Qual classe sobe?', classe, classes.map(v =>
        [v.classe, R.cls[v.classe].nome + ' · nível ' + v.nivel + (v.classe === classe ? ', vai ao ' + (v.nivel + 1) : '')])) : '') +
      '<h3>O que você ganhou</h3>' +
      (ganhos.frases.length ? '<ul class="lc-ganhos">' + ganhos.frases.map(f => '<li>' + esc(f) + '</li>').join('') + '</ul>' : '') + ler +
      (escolhas.length ? '<h3>Escolha agora</h3><p>Você pode trocar as sugestões abaixo.</p>' + escolhas.map(e => {
        if (!e.opcoes) return '<label class="lc-campo"><span>' + esc(e.nome) + '</span><input data-nivel-texto="' + esc(e.id) + '" value="' + esc(e.valor) + '"' + (e.id === 'ancora' ? ' required' : '') + '></label>' + (e.dica ? '<p>' + esc(e.dica) + '</p>' : '');
        const atual = e.opcoes.find(o => o.valor === e.valor);
        return '<div class="lc-escolha-nivel">' + seletor('nivel-' + e.id, e.nome, e.valor, e.opcoes.map(o => [o.valor, o.nome])) +
          (e.dica ? '<p>' + esc(e.dica) + '</p>' : '') +
          (atual.html ? gaveta('nivel-ler-' + e.id, 'Ler ' + esc(atual.nome), atual.html) : '') + '</div>';
      }).join('') : '') + '</div>';
    faixa(retrato(h) || artes.capa, h.nome.trim() || R.cls[classe].nome);
    $('.lc-passos').innerHTML = '';
    $('.lc-resumo').innerHTML = '';
    $('.lc-pe').innerHTML = '<button type="button" class="lc-bt" data-a="nivelDesistir">Desistir</button><button type="button" class="lc-bt forte" data-a="nivelPronto"' + (faltaAncora() ? ' disabled' : '') + '>Pronto</button>';
    if (foco) [...caixa.querySelectorAll('select')].find(e => e.dataset.k === foco[0])?.focus({ preventScroll: true });
  }

  /* ---------- a ficha em jogo ---------- */
  const bm = (acao, rotulo, v = '', op = {}) => '<button type="button" class="lc-mesa-bt' +
    (op.classe ? ' ' + op.classe : '') + '" data-m="' + acao + '" data-v="' + esc(v) + '"' +
    (op.nome ? ' aria-label="' + esc(op.nome) + '"' : '') +
    (op.marca != null ? ' aria-pressed="' + op.marca + '"' : '') +
    (op.bloq ? ' aria-disabled="true"' : '') + '>' + rotulo + '</button>';
  const numeroMesa = (nome, rotulo, valor, max) => '<input type="number" inputmode="numeric" min="0" step="1"' +
    (max != null ? ' max="' + max + '"' : '') + ' name="' + esc(nome) + '" aria-label="' +
    esc(rotulo) + '" value="' + esc(valor ?? '') + '">';

  function contadorMesa(o, s) {
    const { chave, q, nome } = o, resto = restoMesa(o, s);
    const peca = o.tipo === 'copo' ? 's/copo' : 'r/' + (o.d || 'dado');
    const titulo = (o.d ? icone(peca) : '') + '<span><b>' + esc(nome) + '</b>' +
      (o.de ? ' <small>· ' + esc(o.de) + '</small>' : '') +
      (o.extra ? ' <small>· ' + esc(o.extra.join(' ')) + '</small>' : '') +
      (o.emUso ? ' <small>· ' + esc(o.emUso) + '</small>' : '') + '</span>';
    const efeito = [o.como, o.t, o.tipo === 'copo' && 'Seguro até ' + o.seguro,
      o.cd && 'CD ' + o.cd].filter(Boolean).map(t => '<p>' + esc(t) + '</p>').join('') +
      (o.gasta || []).map(g => '<p><b>' + esc(g.sub || [g.custo, g.nome].filter(Boolean).join(' · ')) +
        '</b> ' + esc(g.t || '') + '</p>').join('') +
      (o.opcoes || []).map(([n, t]) => '<p>' + bm('marcacao', esc(n), JSON.stringify([chave, n]), {
        marca: s.marcacoes[chave] === n
      }) + ' ' + esc(t) + '</p>').join('');
    const botoes = q ? '<div class="lc-mesa-marcas" role="group" aria-label="' + esc(nome) + '">' +
      (q <= 5 && o.tipo !== 'numero' && !o.num ? Array.from({ length: q }, (_, i) => {
        const marcado = i < (o.ganha ? resto : q - resto), devolve = o.ganha ? !marcado : marcado;
        return bm('usoMarca', icone(peca) + '<span aria-hidden="true">' + (marcado ? '✓' : '·') + '</span>',
          JSON.stringify([chave, i]), { marca: marcado, nome: nome + ', marca ' + (i + 1) + ', ' + (devolve ? o.ganha ? 'ganhar' : 'devolver' : 'gastar') + ' 1' });
      }).join('') : (q > 12 ? numeroMesa('uso:' + chave, 'Quantidade de ' + nome, 1, q) : '') +
        bm('usar', o.ganha && o.tipo === 'copo' ? 'Tirar' : 'Gastar', chave, { nome: 'Diminuir ' + nome, bloq: !resto }) +
        bm('devolver', o.ganha ? o.tipo === 'copo' ? 'Encher' : 'Ganhar' : 'Devolver', chave,
          { nome: 'Aumentar ' + nome, bloq: resto === q })) +
      (o.retorno.manual ? bm('voltou', 'Voltou', chave, { nome: nome + ' voltou', bloq: resto === (o.ganha ? 0 : q) }) : '') +
      (o.retorno.depoisDaLuta ? bm('depoisDaLuta', 'Passaram 10 min', chave, { bloq: !resto }) : '') + '</div>' : '';
    return '<div class="lc-mesa-recurso"><div class="lc-mesa-rotulo">' + titulo +
      (q ? '<strong>' + resto + ' <small>/ ' + q + '</small></strong>' : '<strong>' + esc(o.valor || '') + '</strong>') +
      '</div>' + (o.volta || (q && o.retorno.manual) ? '<small class="lc-mesa-nota">' + esc(o.volta || 'Volta à mão') + '</small>' : '') +
      botoes + (efeito ? gaveta('mesa-recurso:' + chave, 'Ler ' + esc(nome), efeito) : '') + '</div>';
  }

  function telaMesa(foco) {
    const l = limitesAtuais, s = mesaAtiva.estado, pv = pvMesa(l, s), pm = pmMesa(l, s);
    const m = r.magia, magias = m?.varias || (m ? [m] : []);
    const lista = [...l.recursos.values()], condicoes = C.condicoes.lista;
    const ativas = condicoes.filter(c => s.condicoes.includes(c.nome));
    const morte = morteMesa(l, s), curto = bm('curto', 'Descanso curto'), longo = bm('longo', 'Descanso longo');
    const vida = (tipo, nome, peca) => '<div class="lc-mesa-linha"><b>' + nome + '</b><div class="lc-mesa-marcas">' +
      [1, 2, 3].map(i => bm(tipo, icone('s/' + peca) + '<span aria-hidden="true">' + (i <= s[tipo] ? '✓' : '·') + '</span>', i,
        { marca: i <= s[tipo], nome: nome + ' · ' + i, bloq: s.sonoPilha })).join('') + '</div></div>';
    const stat = (rotulo, v) => '<div><dt>' + esc(rotulo) + '</dt><dd>' + esc(v) + '</dd></div>';
    const feitiços = [...new Set(magias.flatMap(x => [...x.h.truques, ...x.sempre, ...x.h.magias, ...x.h.grimorio]))]
      .map(x => [x, R.magias[x]]).filter(([, x]) => x)
      .sort((a, b) => a[1].c - b[1].c || a[0].localeCompare(b[0], 'pt'));
    const recursos = grupo => lista.filter(o => (o.grupo === 'principal') === grupo).map(o => contadorMesa(o, s)).join('');
    const principal = recursos(true), outros = recursos(false);
    const detalhesAbertos = new Set([...caixa.querySelectorAll('details[open]')].map(e => e.dataset.d));
    const entradas = foco ? new Map([...caixa.querySelectorAll('input')].map(e => [e.name, e.value])) : null;
    const anterior = foco?.getBoundingClientRect().top;
    caixa.innerHTML = '<header class="lc-mesa-cab">' + bm('sair', '‹ Ficha', '', { nome: 'Voltar para a ficha' }) +
      '<h2 tabindex="-1">Mesa <small>' + esc(h.nome.trim() || r.titulo) + '</small></h2></header>' +
      '<div class="lc-mesa-vitais"><div>' + icone('s/coracao') + '<span>PV <strong>' + pv +
      '</strong> / ' + maxPVMesa(l, s) + '</span></div>' +
      (l.pm ? '<div><span>PM <strong>' + pm + '</strong> / ' + l.pm + '</span></div>' : '') +
      bm('desfazer', 'Desfazer', '', { bloq: !mesaAtiva.podeDesfazer }) + '</div>' +
      (ativas.length || s.exaustao ? '<aside class="lc-mesa-ativas" aria-label="Condições ativas">' +
        ativas.map(c => '<p><b>' + esc(c.nome) + '</b> · ' + esc(c.t) + '</p>').join('') +
        (s.exaustao ? '<p><b>Exaustão ' + s.exaustao + '</b></p><ul>' +
          C.condicoes.exaustao.slice(0, s.exaustao).map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '') + '</aside>' : '') +
      '<div class="lc-mesa-pv"><div class="lc-mesa-linha">' + numeroMesa('pv', 'Quantidade de PV para dano, cura ou temporários', 1) +
      bm('dano', 'Dano') + bm('cura', 'Cura') + bm('temporarios', 'Temporários') + '</div>' +
      '<div class="lc-mesa-linha lc-mesa-rapidos" role="group" aria-label="Escolher quantidade de PV">' +
      [1, 5, 10, 20].map(q => bm('valor', q, q)).join('') +
      '<span><b>' + s.temporarios + '</b> PV temporários</span></div></div>' +
      (pv === 0 ? '<section class="lc-mesa-zero"><h3>A 0 PV</h3>' +
        vida('sucessos', 'Sucessos', 'coracao') + vida('falhas', 'Falhas', 'caveira') +
        (morte ? '<p><b>' + morte + '</b></p>' : '') +
        (s.sonoPilha ? bm('acordar', 'Acordar após 1 hora') : '') + '</section>' :
        s.falhas ? '<p class="lc-mesa-nota">Falhas de Morte: ' + s.falhas + ' / 3</p>' : '') +
      (principal ? '<section><h3>Recursos principais</h3>' + principal + '</section>' : '') +
      (l.pm ? '<section><h3>Gastar PM por círculo</h3><div class="lc-mesa-marcas">' + l.custos.map((c, i) =>
        bm('pm', (i + 1) + 'º · ' + c + ' PM', c, { nome: (i + 1) + 'º círculo, ' + c + ' PM', bloq: c > pm })).join('') + '</div>' +
        gaveta('mesa-pm', 'Devolver PM', '<div class="lc-mesa-linha">' + numeroMesa('pm', 'PM recuperados', 1, l.pm) +
          bm('pmVolta', 'Recuperar PM', '', { bloq: pm === l.pm }) + '</div>') + '</section>' : '') +
      (outros ? '<section><h3>Outros usos</h3>' + outros + '</section>' : '') +
      '<section><h3>Dados de Vida</h3>' + Object.entries(l.dados).map(([d, q]) =>
        '<div class="lc-mesa-linha"><b>d' + d + ' · ' + (q - s.dadosGastos[d]) + ' / ' + q + '</b>' +
        bm('dado', 'Gastar', d, { nome: 'Gastar um d' + d, bloq: s.dadosGastos[d] === q }) +
        bm('dadoVolta', 'Devolver', d, { nome: 'Devolver um d' + d, bloq: !s.dadosGastos[d] }) + '</div>').join('') + '</section>' +
      '<section><h3>Condições</h3><div class="lc-mesa-marcas">' + condicoes.map(c =>
        bm('condicao', (s.condicoes.includes(c.nome) ? '✓ ' : '') + esc(c.nome), c.nome, { marca: s.condicoes.includes(c.nome) })).join('') +
      '</div><h4>Exaustão</h4><div class="lc-mesa-marcas">' + Array.from({ length: C.condicoes.exaustao.length + 1 }, (_, n) =>
        bm('exaustao', (s.exaustao === n ? '✓ ' : '') + n, n, { marca: s.exaustao === n, nome: 'Exaustão ' + n })).join('') + '</div></section>' +
      '<section><h3>Números de olhar</h3><dl class="lc-mesa-numeros">' +
      stat('CA', r.ca) + stat('Iniciativa', sinal(r.ini)) + stat('Deslocamento', r.desl) + stat('Percepção passiva', r.passiva) +
      magias.map(x => stat('CD de magia · ' + x.nome, x.cd) + stat('Ataque mágico · ' + x.nome, sinal(x.ataque))).join('') + '</dl>' +
      '<h3>Ataques</h3><ul class="lc-mesa-ataques">' + r.ataques.map(a => '<li>' + icone(F.armaDe(a.nome)) + '<span><b>' +
        esc(a.nome) + '</b> · ' + sinal(a.ataque) + ' no ataque · ' + esc(a.dano) + ' ' + esc(a.tipo) +
        (a.emUso || a.prop ? '<br><small>' + esc([a.emUso, a.prop].filter(Boolean).join(' · ')) + '</small>' : '') + '</span></li>').join('') + '</ul></section>' +
      '<section><h3>Poderes</h3>' + poderes('mesa-poder-', r.poderes) + '</section>' +
      (feitiços.length ? '<section><h3>Magias</h3>' + feitiços.map(([n, x]) =>
        gaveta('mesa-magia-' + n, esc(n) + ' <small>· ' + (x.c ? x.c + 'º círculo' : 'Truque') + '</small>',
          '<p>' + esc(x.cab) + '</p>' + x.h)).join('') + '</section>' : '');
    $('.lc-pe').innerHTML = curto + longo + bm('luta', 'Fim da luta');
    for (const d of caixa.querySelectorAll('details')) if (detalhesAbertos.has(d.dataset.d)) d.open = true;
    if (entradas) for (const e of caixa.querySelectorAll('input')) if (entradas.has(e.name)) e.value = entradas.get(e.name);
    if (foco) {
      const alvoFoco = [...alvo.querySelectorAll('[data-m]')].find(e => e.dataset.m === foco.dataset.m && e.dataset.v === foco.dataset.v);
      if (alvoFoco) {
        alvoFoco.focus({ preventScroll: true });
        const delta = alvoFoco.getBoundingClientRect().top - anterior;
        if (op.rola) op.rola.scrollTop += delta;
        else if (Math.abs(delta) > 1) raiz.scrollBy(0, delta);
      } else $('.lc-mesa-vitais button').focus({ preventScroll: true });
    }
  }

  function iniciarMesa() {
    r = R.calc(h);
    limitesAtuais = limitesMesa(r);
    mesaAtiva = mesaDe(limitesAtuais, mesas.ler(h.id));
    tela();
    alvo.scrollIntoView({ block: 'start' });
    if (op.rola) op.rola.scrollTop = 0; else raiz.scrollTo(0, 0);
    caixa.querySelector('h2').focus({ preventScroll: true });
  }

  function sairMesa() {
    if (dialogoMesa.open) dialogoMesa.close();
    mesaAtiva = limitesAtuais = null;
    avisoMesa.textContent = '';
    tela(['jogar', '']);
    $('[data-a="jogar"]')?.scrollIntoView({ block: 'center' });
  }

  function abrirDescanso(longo) {
    const s = mesaAtiva.estado;
    dialogoMesa.innerHTML = '<form><h2 id="lc-mesa-descanso">' + (longo ? 'Descanso longo' : 'Descanso curto') + '</h2>' +
      (longo ? '<fieldset><legend>Teve comida, água e lugar para deitar?</legend>' +
        ['Comida', 'Água', 'Lugar para deitar'].map(n => '<label><input type="checkbox" name="abrigo"> ' + n + '</label>').join('') +
        '</fieldset><p class="lc-mesa-previsao" role="status"></p>' : '') +
      '<fieldset class="lc-mesa-repouso"><legend>O que você recuperou?</legend>' +
      '<p>Cada Dado de Vida cura o dado mais Constituição (' + sinal(r.M.con) + '). Você rola os dados.</p>' +
      Object.entries(limitesAtuais.dados).map(([d, q]) => '<label>' + numeroMesa('dv:' + d, 'Dados d' + d + ' gastos', 0, q - s.dadosGastos[d]) +
        ' d' + d + ' gastos · ' + (q - s.dadosGastos[d]) + ' disponíveis</label>').join('') +
      '<label>' + numeroMesa('cura', 'PV recuperados', 0) + ' PV recuperados</label></fieldset>' +
      '<div class="lc-mesa-linha">' + bm('cancelarDescanso', 'Cancelar') +
      '<button class="lc-mesa-bt lc-mesa-ensino" type="submit">Descansar</button></div></form>';
    const atualizar = () => {
      const q = dialogoMesa.querySelectorAll('[name="abrigo"]:checked').length;
      const repouso = dialogoMesa.querySelector('.lc-mesa-repouso');
      repouso.hidden = repouso.disabled = q >= 2;
      dialogoMesa.querySelector('.lc-mesa-previsao').textContent =
        q === 3 ? 'Descanso completo.' : q === 2 ? 'Noite Ruim.' : 'Vale como descanso curto.';
    };
    if (longo) {
      atualizar();
      dialogoMesa.querySelector('form').addEventListener('change', atualizar);
    }
    dialogoMesa.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const dados = new FormData(e.currentTarget), abrigo = dados.getAll('abrigo').length;
      dialogoMesa.close();
      registraMesa({ tipo: longo ? 'longo' : 'curto', abrigo,
        dados: Object.fromEntries(Object.keys(limitesAtuais.dados).map(d => [d, dados.get('dv:' + d)])), cura: dados.get('cura') },
      $('[data-m="' + (longo ? 'longo' : 'curto') + '"]'));
    });
    dialogoMesa.showModal();
  }

  function registraMesa(a, foco) {
    const mudou = a.tipo === 'desfazer' ? mesaAtiva.desfazer() : mesaAtiva.agir(a);
    if (!mudou) {
      avisoMesa.textContent = 'Os valores ficaram iguais.';
      return;
    }
    mesas.gravar(h.id, mesaAtiva.registro());
    telaMesa(foco);
    const s = mesaAtiva.estado, l = limitesAtuais, o = l.recursos.get(a.chave);
    avisoMesa.textContent = [a.tipo === 'desfazer' && 'Última ação desfeita.',
      pvMesa(l, s) + ' de ' + maxPVMesa(l, s) + ' PV. ' + s.temporarios + ' PV temporários.',
      l.pm && pmMesa(l, s) + ' de ' + l.pm + ' PM.', morteMesa(l, s),
      o?.q && o.nome + ': ' + restoMesa(o, s) + ' de ' + o.q + '.',
      a.tipo === 'dado' && (l.dados[a.chave] - s.dadosGastos[a.chave]) + ' dados d' + a.chave + ' disponíveis.'
    ].filter(Boolean).join(' ');
  }

  function tocarMesa(b) {
    const a = b.dataset.m, v = b.dataset.v;
    if (b.getAttribute('aria-disabled') === 'true') return;
    const valor = k => [...caixa.querySelectorAll('input')].find(e => e.name === k)?.value;
    if (a === 'sair') {
      if (history.state?.lcMesa === h.id) history.back();
      else sairMesa();
      return;
    }
    if (a === 'curto' || a === 'longo') { abrirDescanso(a === 'longo'); return; }
    if (a === 'cancelarDescanso') { dialogoMesa.close(); return; }
    if (a === 'valor') {
      const campo = caixa.querySelector('[name="pv"]');
      campo.value = v;
      avisoMesa.textContent = v + ' PV selecionados.';
      return;
    }
    let acao = { tipo: a, chave: v, nome: v, q: v };
    if (['cura', 'dano', 'temporarios'].includes(a)) acao.q = valor('pv');
    if (a === 'pmVolta') acao = { tipo: 'pm', q: valor('pm'), devolve: true };
    if (a === 'usar' || a === 'devolver') acao = { tipo: 'uso', chave: v, q: valor('uso:' + v) ?? 1, devolve: a === 'devolver' };
    if (a === 'usoMarca') {
      const [chave] = JSON.parse(v);
      const marcado = b.getAttribute('aria-pressed') === 'true';
      acao = { tipo: 'uso', chave, q: 1, devolve: limitesAtuais.recursos.get(chave).ganha ? !marcado : marcado };
    }
    if (a === 'marcacao') {
      const [chave, nome] = JSON.parse(v);
      acao = { tipo: a, chave, nome };
    }
    if (a === 'dado' || a === 'dadoVolta') acao = { tipo: 'dado', chave: v, q: 1, devolve: a === 'dadoVolta' };
    registraMesa(acao, b);
  }

  /* ---------- redesenho ---------- */
  function tela(foco) {
    alvo.classList.toggle('lc-mesa', !!mesaAtiva);
    if (mesaAtiva) {
      telaMesa();
      return;
    }
    if (!nivelando) confereDesfazer();
    const lista = loja.lista.filter(x => x.id !== h?.id);
    $('.lc-herois').innerHTML = (h && !nivelando ? '<button type="button" class="lc-bt" data-a="lista">Meus heróis</button><button type="button" class="lc-bt" data-a="salvar">Salvar<span>&nbsp;arquivo</span></button>' : '') + (op.fechar ? '<button type="button" class="lc-bt" data-a="fechar">Voltar à oficina</button>' : '') + (op.site && !h ? '<a class="lc-bt" href="' + op.site + '">Ler o livro</a>' : '');
    alvo.classList.toggle('lc-inicio', !h); alvo.classList.toggle('lc-folha', !!h && passo === 'ficha'); alvo.classList.toggle('lc-sem', !!h && !h.classe);
    alvo.classList.toggle('lc-subindo', !!nivelando);
    alvo.style.setProperty('--cor', h && (h.cor || CORES[nivelando?.classe || F.rosto(h).classe]) || '#8a3b12');
    if (nivelando) {
      alvo.classList.add('lc-compacta');
      telaNivel(foco);
      marcar();
      return;
    }
    if (!h) {
      alvo.classList.remove('lc-compacta');
      $('.lc-passos').innerHTML = ''; $('.lc-resumo').innerHTML = ''; $('.lc-pe').innerHTML = '';
      caixa.innerHTML = '<h2>Crie o seu herói sem ler o livro.</h2><p class="lc-dica">Uma pergunta por vez, tudo explicado. As contas saem sozinhas e, no fim, você baixa a ficha pronta para jogar.</p><div class="lc-linha"><button type="button" class="lc-bt forte" data-a="novo">Criar um herói</button><button type="button" class="lc-bt" data-a="sorte">Sortear um</button><button type="button" class="lc-bt" data-a="nara">Ver um pronto</button><button type="button" class="lc-bt" data-a="abrirArq">Abrir arquivo</button></div>' +
        (loja.lista.length ? '<h3>Meus heróis</h3><p class="lc-dica">Ficam guardados só neste navegador. Para levar a outro aparelho, use Salvar arquivo.</p><div class="lc-lista">' + loja.lista.map(x => '<div class="lc-item lc-meuheroi" style="--cor:' + (x.cor || CORES[F.rosto(x).classe] || '#8a3b12') + '"><button type="button" class="lc-heroi" data-a="abrir" data-v="' + x.id + '">' + (retrato(x) ? '<img alt="" src="' + retrato(x).u + '" style="object-position:' + retrato(x).p + '">' : LUA) + '<span><b>' + esc(x.nome || 'Sem nome') + '</b><small>' + esc([R.cls[x.classe]?.nome, R.povos[x.povo]?.nome, 'nível ' + x.nivel].filter(Boolean).join(' · ')) + '</small></span></button><button type="button" class="lc-link" data-a="copiar" data-v="' + x.id + '">Copiar</button><button type="button" class="lc-link" data-a="apagar" data-v="' + x.id + '">' + (apagar === x.id ? 'Apagar mesmo?' : 'Apagar') + '</button></div>').join('') + '</div>' : '') +
        '<h3>Nunca jogou RPG?</h3><div class="lc-coisas">' + [['s/mesa', 'É uma história contada em grupo', 'Uma pessoa é o Mestre: descreve o mundo e os inimigos. Cada um dos outros é um herói.'], ['s/coracao', 'Você diz o que o seu herói faz', 'Pular o muro, mentir para o guarda, acertar o monstro. Não existe lista: vale o que você imaginar.'], ['s/estrela', 'Quando pode dar errado, o dado decide', 'Role o dado de 20 lados e some o número da ficha. Tirou bastante? Deu certo.'], ['s/contrato', 'A ficha lembra quem você é', 'O que você sabe, o que carrega e quanto aguenta. É ela que vamos fazer agora.']].map(x => linhaIc(...x)).join('') + '</div>';
      faixa(artes.capa, 'Criar ficha'); marcar();
      return;
    }
    r = R.calc(h);
    const l = passos(); if (!l.some(p => p[0] === passo)) passo = 'nome';
    marcar();
    alvo.classList.toggle('lc-compacta', !['jeito', 'classe', 'caminho', 'ficha'].includes(passo));
    const k = l.findIndex(p => p[0] === passo), fim = k === l.length - 1;
    const feito = { jeito: h.jeito || h.classe, classe: h.classe, caminho: h.sub, povo: h.povo, passado: h.ante, talentos: h.classe && r.per.lista.length && h.per.length >= r.per.q, corpo: h.classe && !r.saldo && h.pred, equip: h.armas.length || h.itens.length, escolhas: r.opcoes.every(e => e.tem.length >= e.q) && !r.classes.some(q => q.duasSub?.pendente), magias: conjuros().some(q => q.H.truques.length || q.H.magias.length), nome: h.nome, divida: h.divida.quem };
    $('.lc-passos').innerHTML = '<button type="button" class="lc-marco" data-a="mapa" aria-expanded="' + mapa + '"><b>' + (fim ? 'Ficha pronta' : k + 1 + ' de ' + (l.length - 1) + ' · ' + l[k][1]) + '</b><span>' + (mapa ? 'Fechar' : 'Ver todas') + '</span><i style="width:' + Math.round((k + 1) / l.length * 100) + '%"></i></button><div class="lc-rol' + (mapa ? ' aberto' : '') + '">' + l.map((p, i) => '<button type="button" data-a="passo" data-v="' + p[0] + '"' + (i === k ? ' aria-current="step"' : '') + ' class="' + (feito[p[0]] ? 'feito' : '') + '"><i>' + (i < l.length - 1 ? i + 1 : '✦') + '</i><span>' + p[1] + '</span></button>').join('') + '</div>';
    const antigo = fim && $('.lc-papel'), alt = antigo && antigo.parentElement.style.height;
    caixa.innerHTML = TELAS[passo]();
    if (antigo) { $('.lc-papel').replaceWith(antigo); antigo.parentElement.style.height = alt; }
    faixa(retrato(h) || artes.capa, fim ? [r.titulo, r.subNome, 'Nível ' + h.nivel].filter(Boolean).join('　·　') : [r.titulo, r.povo?.nome].filter(Boolean).join('　·　') || 'Criar ficha');
    ligar(caixa); ligar($('.lc-faixa'));
    resumo();
    const pede = { jeito: !h.jeito && !h.classe && 'Escolha um jeito', classe: !h.classe && 'Escolha a classe', povo: !h.povo && 'Escolha o povo', passado: !h.ante && 'Escolha o passado' }[passo];
    $('.lc-pe').innerHTML = (retorno ? '' : '<button type="button" class="lc-bt" data-a="volta"' + (k ? '' : ' disabled') + '>Voltar</button><span class="lc-mini">' + (pede ? '' : miniaturas()) + '</span>') + (fim ? '<button type="button" class="lc-bt forte" data-a="' + (op.levar ? 'levar' : 'pdf') + '">' + (op.levar ? 'Levar' : 'Baixar PDF') + '</button>' : '<button type="button" class="lc-bt forte" data-a="segue"' + (pede ? ' disabled' : '') + '>' + (pede || (retorno ? 'Voltar à ficha' : k === l.length - 2 ? 'Ver a ficha' : 'Continuar')) + '</button>');
    if (foco) { const x = [...alvo.querySelectorAll('[data-a],[data-k]')].find(e => (e.dataset.a || e.dataset.k) === foco[0] && (e.dataset.v ?? '') === foco[1]); x?.focus({ preventScroll: true }); }
    const ativo = $('.lc-rol [aria-current]'); if (ativo) ativo.parentElement.scrollLeft = ativo.offsetLeft - ativo.parentElement.clientWidth / 2 + ativo.offsetWidth / 2;
    if (fim) desenhar();
  }
  /* sublinha a primeira vez que cada palavra do livro aparece em um texto */
  const reTermo = new RegExp('(?<![\\p{L}\\d])(?:' + [...TERMOS].sort((a, b) => b[3].length - a[3].length).map(t => '(?<t' + TERMOS.indexOf(t) + '>' + t[3] + ')').join('|') + ')(?![\\p{L}\\d])', 'gu');
  function ligar(onde) {
    for (const x of onde.querySelectorAll('.lc-dica,.lc-explica>p,.lc-gaveta[open]>.lc-texto,.lc-coisa small')) {
      if (x.dataset.lido) continue; x.dataset.lido = 1;
      const vistos = new Set(), w = document.createTreeWalker(x, 4), nos = []; while (w.nextNode()) if (!w.currentNode.parentElement.closest('button,a,summary,label,select,.lc-gaveta .lc-gaveta:not([open])')) nos.push(w.currentNode);
      for (const n of nos) { let u = 0; const f = document.createDocumentFragment();
        for (const m of n.data.matchAll(reTermo)) { const i = +Object.entries(m.groups).find(g => g[1])[0].slice(1); if (vistos.has(i)) continue; vistos.add(i);
          const b = document.createElement('button'); b.type = 'button'; b.className = 'lc-palavra'; b.dataset.a = 'termo'; b.dataset.v = i; b.textContent = m[0]; f.append(n.data.slice(u, m.index), b); u = m.index + m[0].length; }
        if (u) { f.append(n.data.slice(u)); n.replaceWith(f); } }
    }
  }
  $('.lc-termo').addEventListener('click', e => { if (e.target === e.currentTarget) e.target.close(); });
  function termo(v) {
    const d = $('.lc-termo'), t = TERMOS[v === '' ? -1 : +v], bt = '<div class="lc-linha">' + (t ? '<button type="button" class="lc-link" data-a="termo" data-v="">Ver todas as palavras</button>' : '') + '<button type="button" class="lc-bt" data-a="fechaTermo">Entendi</button></div>';
    d.firstElementChild.innerHTML = t ? '<h3>' + t[1] + (t[0] !== t[1] && t[0].length < 3 ? ' (' + t[0] + ')' : '') + '</h3><p>' + t[2] + '</p>' + bt : '<h3>As palavras da ficha</h3><dl>' + TERMOS.map(x => '<dt>' + (x[0].length < 3 && x[0] !== 'po' ? x[0] + ', ' : '') + x[1] + '</dt><dd>' + x[2] + '</dd>').join('') + '</dl>' + bt;
    if (!d.open) d.showModal(); d.scrollTop = 0;
  }
  /* o mesmo herói num nível mais baixo */
  function noNivel(n) {
    const x = { ...h, nivel: n, outras: h.outras.map(o => ({ ...o })) };
    for (let i = x.outras.length - 1, s = x.outras.reduce((q, o) => q + o.nivel, 1) - n; i >= 0 && s > 0; i--) { const tira = Math.min(s, x.outras[i].nivel); x.outras[i].nivel -= tira; s -= tira; }
    x.outras = x.outras.filter(o => o.nivel > 0); return x;
  }
  /* fica o que já estava e ainda vale; o que falta vem da sugestão */
  const soma = (tem, vale, nova, q) => [...new Set([...tem.filter(x => vale.includes(x)), ...nova])].slice(0, q);
  /* Na Oficina, só a prévia do nível precisa de uma entrada própria no histórico. */
  let onde = null, voltando = false;
  function marcar() {
    if (!op.site && passo !== 'nivel' && onde?.lc !== 'nivel') return;
    const eu = { lc: h ? passo : 'inicio', id: h?.id || '' }, igual = (a, b) => a && b && a.lc === b.lc && a.id === b.id;
    if (!op.site && onde?.lc !== 'nivel' && nivelando) {
      onde = { lc: 'ficha', id: h.id };
      try { history.replaceState({ ...history.state, ...onde }, ''); } catch {}
    }
    if (igual(onde, eu)) return;
    try {
      if (!onde || voltando) history.replaceState(eu, '');
      else if (igual(history.state?.de, eu)) { onde = eu; history.back(); return; }
      else history.pushState({ ...eu, de: onde }, '');
    } catch {}
    onde = eu;
  }
  raiz.addEventListener('popstate', e => {
    let q = e.state;
    if (mesaAtiva) {
      sairMesa();
      return;
    }
    if (q?.lcMesa) {
      if (h?.id === q.lcMesa && passo === 'ficha') iniciarMesa();
      return;
    }
    if (!op.site && !nivelando && q?.lc !== 'nivel') return;
    const desistiu = nivelando && q?.lc !== 'nivel';
    if (desistiu) {
      nivelando = null;
      passo = 'ficha';
      if (!q?.lc) q = { lc: 'ficha', id: h.id };
    }
    if (q?.lc === 'nivel' && !nivelando) {
      q = { ...q, lc: 'ficha' };
      try { history.replaceState(q, ''); } catch {}
    }
    if (!q?.lc || onde && q.lc === onde.lc && q.id === onde.id) return;
    const d = $('.lc-termo'); if (d.open) d.close();
    onde = { lc: q.lc, id: q.id }; retorno = destino = ''; mapa = false;
    const x = q.id && (h?.id === q.id ? h : loja.lista.find(x => x.id === q.id));
    if (h && x !== h) ACOES.lista();
    if (x && x !== h) { h = normal(x); parada = !!h.classe; folhas = null; }
    if (x) { passo = q.lc; gravar(); } else onde = { lc: 'inicio', id: '' };
    voltando = true; tela(); voltando = false; raiz.scrollTo(0, 0);
    if (desistiu) caixa.querySelector('[data-a="subirNivel"]')?.focus({ preventScroll: true });
  });
  raiz.addEventListener('pagehide', () => {
    voltarNivelAoReabrir = !!(nivelando || ultimoNivel);
    if (nivelando) passo = 'ficha';
    nivelando = ultimoNivel = null;
  });
  raiz.addEventListener('pageshow', e => {
    if (!e.persisted || !voltarNivelAoReabrir) return;
    voltarNivelAoReabrir = false;
    tela();
  });
  /* Preenche sozinho tudo o que a pessoa ainda não mexeu. */
  function completar() {
    const c = h && R.cls[h.classe], A = h?.auto; if (parada || !c || !Object.keys(A).length) return;
    if (A.sub && !h.sub) {
      h.sub = (c.subs.find(s => estrela(c, s)) || c.subs[0]).id;
      if (A.base === 0 && !R.predLista(h).includes(h.pred)) h.pred = R.predLista(h)[0] || '';
    }
    if (A.sub) for (const x of h.outras) if (!x.sub) { const q = R.cls[x.classe]; x.sub = (q.subs.find(s => estrela(q, s)) || q.subs[0]).id; }
    if (A.base) { sugerir(); if (h.nivel >= 10 && !h.pred2) h.pred2 = segPred().find(a => a !== h.pred) || ''; }
    if (h.classe === 'avatar' && !h.resEsc?.length) h.resEsc = ['con', 'sab']; if (h.classe === 'andarilho-do-vazio' && h.sub === 'receptaculo' && !h.resEsc?.length) h.resEsc = ['sab'];
    if (A.evol && h.classe === 'andarilho-do-vazio' && R.sub(h)?.ancora === 'con') h.ascensao ||= 'des';
    /* cada ponto entra como entraria naquele nível: assim, subir de nível só soma */
    if (A.evol) for (const e of R.evolucoes(h)) if (!h.evol[e.id] && e.tipo !== 'car') {
      const usados = h.classe === 'avatar' && /^[3478]$/.test(e.n) ? R.evolucoes(h).filter(o => o.n === e.n).map(o => h.evol[o.id]?.v) : [], x = R.calc(noNivel(e.n)), agora = R.calc(h);
      const ordem = [h.classe === 'avatar' && h.foco, h.pred, e.n >= 10 && h.pred2, ...(h.classe === 'avatar' ? ['for'] : []), 'con', 'des', 'sab', 'for', 'car', 'int'].filter(a => a && !usados.includes(a));
      const a = ordem.find(a => x.V[a] < x.teto[a] && agora.V[a] < agora.teto[a]); if (a) h.evol[e.id] = { t: 'atr', v: a };
    }
    if (h.povo?.startsWith('animal') && !h.marca && A.base) h.marca = String(dado(12));
    if (A.per) {
      const M = R.calc(h).M, val = x => (R.calc0 ||= Object.fromEntries(C.pericias.map(p => [p.nome, p.atr]))) && UTEIS.indexOf(x) - 4 * M[R.calc0[x]], ord = l => l.slice().sort((a, b) => val(a) - val(b));
      const tinha = { per: h.per, livres: h.perLivres, esp: h.esp }; h.per = []; h.perLivres = []; h.esp = [];
      for (const v of R.vistas(h).slice(1)) { const x = h.outras[v.k], t = R.treino(h, v), P0 = R.calc(h).per; if (!t.direto && !x.per) x.per = ord(t.lista.filter(y => !P0.fixas.has(y)))[0]; }
      const u = R.povoPer(h).um; if (u && !u.includes(h.perPovo)) h.perPovo = ord(u)[0];
      let P = R.calc(h).per; { const l = ord(P.lista.filter(x => !P.fixas.has(x))); h.per = soma(tinha.per, l, l, P.q); }
      P = R.calc(h).per; { const l = ord(P.linhas.filter(x => !x.grau).map(x => x.nome)); h.perLivres = soma(tinha.livres, l, l, P.livres); }
      P = R.calc(h).per; { const l = ord(P.linhas.filter(x => x.grau && !P.dobraFixa.includes(x.nome)).map(x => x.nome)), m = P.margem?.length ? l.find(x => P.margem.includes(x)) : ''; h.esp = soma(tinha.esp.some(x => P.margem?.includes(x)) || !m ? tinha.esp : [m, ...tinha.esp], l, l, P.esp); }
    }
    const nE = L.ESTILO_NIVEL[h.classe]; if (A.kit) { kit(); for (let x; h.armas.length > 1 && (x = R.calc(h)).carga > x.cargaMax;) h.armas.pop(); const x = R.calc(h); if (x.carga > x.cargaMax && h.escudo) h.escudo = false; } if (nE && !h.estilo && R.vistas(h)[0].nivel >= nE) h.estilo = h.classe === 'patrulheiro' ? 'Arqueria' : 'Defesa';
    for (const x of h.outras) if (!x.estilo && x.nivel >= (L.ESTILO_NIVEL[x.classe] || 99)) x.estilo = ['Defesa', 'Duelo', 'Proteção'].find(e => h.estilo !== e && !h.outras.some(o => o.estilo === e));
    if (A.ouro && !h.ouroDado) { const [n, f] = (h.sub === 'bruxa-da-ganancia' ? '2d10' : L.OURO[h.classe] || '1d6').split('d').map(Number); h.ouroDado = 0; for (let i = 0; i < n; i++) h.ouroDado += dado(f); }
    if (A.magia) { r = R.calc(h); if (r.magia) pegaPrimeiras(); r = R.calc(h); }
    /* duas voltas: as Invocações dependem da Dádiva */
    if (A.esc) { for (let v = 0; v < 2; v++) for (const e of R.calc(h).opcoes) if (e.tem.length < e.q) { const l = e.ops.map(o => o.nome); const de = x => e.k === 'maos' ? e.ops.find(o => o.nome === x).de : x, ja = new Set(); h.opcoes[e.k] = [...new Set([...e.tem, ...e.boas.filter(x => l.includes(x)), ...l])].filter(x => !ja.has(de(x)) && ja.add(de(x))).slice(0, e.q); } }
  }
  const miniaturas = () => !h.classe || !h.povo ? '' : 'PV&nbsp;<b>' + (r.pv ?? '?') + '</b> CA&nbsp;<b>' + r.ca + '</b>' + (r.magia?.pm ? ' PM&nbsp;<b>' + r.magia.pm + '</b>' : '');
  const retrato = x => F.imagem(x, 'faixa', artes) || artes[x.classe];
  /* título do passo na faixa escura, com a arte do herói se desfazendo nela */
  function faixa(arte, de) {
    const f = $('.lc-faixa'), t = caixa.querySelector(':scope>h2'), p = [t]; t.tabIndex = -1; let n = t.nextElementSibling;
    while (n?.matches('.lc-dica,.lc-linha') && !n.querySelector('select,input') && p.length < 3) { p.push(n); n = n.nextElementSibling; }
    const im = f.querySelector('img');
    if (!im || im.dataset.u !== arte?.u) f.innerHTML = '<div class="lc-tinta">' + (arte ? '<img alt="" data-u="' + arte.u + '" src="' + arte.u + '" style="object-position:' + arte.p + '">' : '') + '</div><div class="lc-tit"></div>';
    const d = f.querySelector('.lc-tit'); d.innerHTML = '<p class="lc-de">' + esc(de) + '</p>'; d.append(...p);
    t.insertAdjacentHTML('afterend', '<div class="lc-fio" aria-hidden="true"></div>');
  }
  function resumo() {
    const foto = retrato(h);
    $('.lc-resumo').innerHTML = (foto ? '<img alt="" src="' + foto.u + '" style="object-position:' + foto.p + '">' : '') + '<h3>' + esc(h.nome || 'Seu herói') + '</h3><p>' + esc([r.titulo, r.subNome, r.povo?.nome, r.ante?.nome].filter(Boolean).join(' · ') || 'Comece pela classe.') + '</p><dl><div><dt>PV</dt><dd>' + (r.pv ?? '?') + '</dd></div><div><dt>CA</dt><dd>' + r.ca + '</dd></div><div><dt>Inic.</dt><dd>' + sinal(r.ini) + '</dd></div><div><dt>Anda</dt><dd>' + r.desl + '</dd></div>' + (r.magia ? '<div><dt>CD</dt><dd>' + r.magia.cd + '</dd></div>' : '') + (r.magia?.pm ? '<div><dt>PM</dt><dd>' + r.magia.pm + '</dd></div>' : '') + '</dl><div class="lc-seis">' + ATR.map(a => '<span><small>' + a.toUpperCase() + '</small><b>' + sinal(r.M[a]) + '</b><small>' + r.V[a] + '</small></span>').join('') + '</div>' + (r.avisos.length ? '<ul class="lc-avisos">' + r.avisos.map(a => '<li>' + esc(a) + '</li>').join('') + '</ul>' : '');
    const mi = $('.lc-mini'); if (mi) mi.innerHTML = miniaturas();
  }
  async function desenhar() {
    const papel = $('.lc-papel'); if (!papel) return;
    await op.fontes?.(); if (!papel.isConnected) return;
    papel.replaceChildren();
    folhas = raiz.LunFolha.desenhar(R, h, papel, { artes, textos: h.textos, papel: h.papel }).folhas;
    papel.querySelectorAll('[contenteditable]').forEach(x => x.removeAttribute('contenteditable'));
    for (const [k, q] of Object.entries(ONDE)) { const x = papel.querySelector(q); if (x?.offsetHeight) razao[k] = x.offsetWidth / x.offsetHeight; }
    if (vaiPara) { pagN = acha(vaiPara); vaiPara = ''; }
    const cx = $('.lc-corte'); if (cx) cx.style.aspectRatio = razao[lugar];
    const q = $('.lc-quantas'); if (q) q.textContent = folhas.length + (folhas.length > 1 ? ' folhas' : ' folha') + (folhas.length > 1 ? ', ou ' + Math.ceil(folhas.length / 2) + ' de papel em frente e verso.' : '.');
    escala();
  }
  /* mostra uma folha por vez; todas continuam ali para o PDF e a impressora */
  function escala() {
    const papel = $('.lc-papel'), n = papel?.children.length; if (!n) return;
    pagN = Math.max(0, Math.min(n - 1, pagN));
    const cx = papel.parentElement, f = papel.children[pagN], e = zoom ? 1 : Math.min(1, cx.clientWidth / f.offsetWidth);
    [...papel.children].forEach((p, i) => { p.inert = i !== pagN; });
    papel.style.transform = 'scale(' + e + ') translateY(' + -f.offsetTop + 'px)'; cx.style.height = f.offsetHeight * e + 'px';
    $('.lc-qual').innerHTML = '<b>' + esc(f.dataset.nome) + '</b> folha ' + (pagN + 1) + ' de ' + n;
    const [a, d] = alvo.querySelectorAll('.lc-vira [data-a=folhear]'); a.disabled = !pagN; d.disabled = pagN === n - 1;
  }
  new ResizeObserver(escala).observe(caixa);

  /* ---------- ações ---------- */
  const alterna = (l, v, max = 99) => { const i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else if (l.length < max) l.push(v); };
  const slot = n => R.slotItem[n] ?? (/^(Ferramenta|Foco|Grim|Instr|Rede|Caderno|Pá$|Corda)/i.test(n) ? 1 : 0);
  function itemAnte() { h.itens = h.itens.filter(i => i.de !== 'ante'); const a = R.antes[h.ante]; if (a) h.itens.push({ nome: a.item[0].toUpperCase() + a.item.slice(1).replace(/^m /, 'm '), s: slotAnte(a.item), q: 1, de: 'ante' }); }
  const slotAnte = t => { const k = C.itens.find(i => (' ' + semAcento(t) + ' ').includes(' ' + semAcento(i.nome.replace(/\s*\(.*/, '')) + ' ')); return k ? L.slotsDe(k.slots) : /rede|lança|martelo|pá\b/i.test(t) ? 1 : 0; };
  function kit() {
    const k = KIT[h.classe]; if (!k) return;
    h.itens = h.itens.filter(i => i.de !== 'kit'); h.armas = (k.w || []).map(w => Array.isArray(w) ? { nome: w[0], q: w[1] } : { nome: w, q: 1 });
    const tortuga = h.povo === 'tortuga'; h.armadura = tortuga ? '' : k.a || ''; h.escudo = !!k.e;
    /* o Monge luta sem armadura, a Fúria não aceita a pesada, e o Druida nunca usa metal */
    if (h.outras.some(x => x.classe === 'monge')) { h.armadura = ''; h.escudo = false; }
    else if (h.outras.some(x => x.classe === 'druida') && h.armadura && !/Couro|peles/.test(h.armadura)) h.armadura = 'Gibão de peles';
    else if (h.outras.some(x => x.classe === 'barbaro') && h.armadura === 'Cota de malha') h.armadura = 'Brunea';
    for (const i of k.i || []) { const [n, s] = Array.isArray(i) ? i : [i, slot(i)]; h.itens.push({ nome: n, s, q: 1, de: 'kit' }); }
    const p = C.pacotes.find(x => x.nome === k.p); h.itens.push({ nome: 'Pacote de ' + p.nome.toLowerCase(), tem: p.tem, s: 2, q: 1, de: 'kit' });
  }
  /* sugere onde entra o +1 da Característica: o Predileto, se couber; em Resiliente, uma resistência que falta */
  function melhor(id, n) {
    const l = R.sobe(h, n.v); if (n.t !== 'car' || l.length < 2) return;
    const x = R.calc(h), cabe = a => x.V[a] < x.teto[a];
    const ordem = [...(n.v === 'Resiliente' ? [] : [h.pred, h.pred2]), 'con', 'sab', 'des', 'for', 'car', 'int'].filter(a => l.includes(a) && !(n.v === 'Resiliente' && x.res[a].tem));
    n.a = ordem.find(cabe) || ordem[0] || l[0];
  }
  const sugerir = () => distribuir(R, h);
  /* sem lista no livro, pega as que servem em qualquer aventura e completa pela ordem */
  function pegaBoas(m) {
    const h = m.H, peso = x => { const i = BOAS.indexOf(x); return i < 0 ? 99 : i; }, de = k => R.opcoesMagia(m, k).filter(x => !m.sempre.includes(x)).sort((a, b) => peso(a) - peso(b));
    const vale = l => l.filter(x => R.magias[x] && !m.sempre.includes(x)), l = Array.from({ length: m.circ }, (_, i) => de(i + 1)), todas = l.flat();
    if (m.truques != null) h.truques = m.truques ? soma(vale(h.truques), de(0), de(0), m.truques) : [];
    /* do círculo mais alto para o mais baixo, uma de cada vez, sem tirar nenhuma das que já sabe */
    const enche = (tem, q, fora = []) => { const f = l.map(c => c.filter(x => !tem.includes(x) && !fora.includes(x))); for (let v = 0; tem.length < q && f.some(x => x.length); v++) { const x = f[f.length - 1 - v % f.length]; if (x.length) tem.push(x.shift()); } return tem; };
    const livro = m.grim ? soma([...h.magias, ...h.grimorio], todas, [], m.grim) : [];
    h.magias = m.magias ? enche(soma(h.magias, todas, [], m.magias), 0) : [];
    if (m.grim) { /* o grimório cresce primeiro; dele saem as preparadas */
      enche(livro, m.grim); for (const x of livro) if (h.magias.length < m.magias && !h.magias.includes(x)) h.magias.push(x);
      h.grimorio = livro.filter(x => !h.magias.includes(x));
    } else { h.grimorio = []; if (m.magias) enche(h.magias, m.magias); }
  }
  function pegaPrimeiras() { const x = primeiras(); if (!x) return conjuros().forEach(pegaBoas); h.truques = x[0].slice(); const m = r.magia; h.magias = x[1].filter(y => !m.sempre.includes(y)).slice(0, m.magias); h.grimorio = m.grim ? x[1].filter(y => !h.magias.includes(y)) : []; }
  function sortear() {
    const um = l => l[Math.floor(Math.random() * l.length)];
    h = normal({ id: id() }); const c = um(C.classes); h.classe = c.id; h.sub = um(c.subs).id; h.povo = um(C.povos.filter(p => !p.raro)).id; h.ante = um(C.antecedentes).id; itemAnte();
    h.auto = TUDO();
    const d = C.dividas[dado(20) - 1]; h.divida.quem = d;
    abrir(h, 'nome', true);
  }
  const NARA = { classe: 'guerreiro', sub: 'guardiao-tita', povo: 'humano', mais: { m2: 'for', m1: 'con' }, ante: 'coveiro', base: { for: 14, des: 9, con: 9, int: 6, sab: 9, car: 7 }, pred: 'for', estilo: 'Defesa', per: ['Atletismo', 'Percepção'], perLivres: ['Sobrevivência'], armadura: 'Cota de malha', escudo: true, armas: [{ nome: 'Picareta de guerra', q: 1 }], itens: [{ nome: 'Pacote de explorador', tem: 'Mochila, saco de dormir, 4 tochas, pederneira, 3 rações, cantil, corda', s: 2, q: 1, de: 'kit' }, { nome: 'Pá', s: 1, q: 1, de: 'ante' }], ouroDado: 6, nome: 'Nara', frase: 'Uma coveira que perdeu o barco.', idiomas: 'Comum e Aquático', ferramentas: 'Navegador', resposta: 'O nome de quem eu enterrei.', divida: { quem: 'Anselmo, meu cunhado', quita: 'Um barco de pesca. Custa 150 po. Para Nara, 180.', nunca: 'Ele conta no porto. Ninguém mais embarca comigo.' } };
  const baixa = (blob, nome) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); setTimeout(() => a.remove(), 1000); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
  const arquivo = () => (h.nome || 'heroi').replace(/[\\/:*?"<>|]+/g, ' ').trim();

  const vai = d => { const l = passos(), i = l.findIndex(p => p[0] === passo); passo = l[Math.max(0, Math.min(l.length - 1, i + d))][0]; mapa = false; diz(''); return 'topo'; };
  /* mexeu à mão? Daqui em diante essa parte é da pessoa */
  const voltarFicha = () => { passo = retorno; retorno = ''; mapa = false; destino = '.lc-faltam button'; return 'topo'; };
  const DONO = { sub: 'sub', per: 'per', perLivres: 'per', esp: 'per', menos: 'base', mais: 'base', zerar: 'base', qtd: 'kit', escudo: 'kit', outro: 'kit', ouro: 'ouro', magia: 'magia', opcao: 'esc' }, VOLTA = { sugerir: 'base', kit: 'kit', primeiras: 'magia' };
  const meu = k => { if (k && h?.auto) h.auto[k] = 0; if (k === 'base') delete h.divisao; };
  const ACOES = {
    passo: v => { retorno = ''; passo = v; mapa = false; return 'topo'; },
    pendencia: v => {
      const p = pendencias()[+v];
      if (!p) return 'nada';
      retorno = 'ficha'; destino = p.alvo; passo = p.passo; mapa = false;
      if (p.passo === 'corpo') todos.add('corpo');
      if (p.passo === 'magias') buscaMagia = '';
      return 'topo';
    },
    volta: () => vai(-1),
    segue: () => retorno ? voltarFicha() : vai(1), mapa: () => { mapa = !mapa; }, zoom: () => { zoom = !zoom; }, todos: v => { todos.add(v); },
    termo: v => { termo(v); return 'nada'; }, fechaTermo: () => { $('.lc-termo').close(); return 'nada'; },
    jeito: v => { h.jeito = v; todos.delete('classe'); const j = JEITOS.find(x => x.id === v); if (h.classe && j.c && !j.c.includes(h.classe)) { h.classe = h.sub = ''; h.duasSub = null; h.outras = []; } return vai(1); },
    estilo: v => { const [k, e] = v.split(':'); casaDe(k === '' ? null : +k).estilo = e; }, textos: () => { h.textos = h.textos === 'nomes' ? 'completo' : 'nomes'; }, papel: v => { h.papel = v; },
    cicatriz: v => { const tem = r.dominio.cicatrizes.map(a => a[0]); alterna(tem, v, 3); h.dominio.cicatrizes = tem; },
    opcao: v => { const i = v.indexOf(':'), k = v.slice(0, i), n = v.slice(i + 1), e = r.opcoes.find(x => x.k === k);
      /* Mãos Emprestadas: outro poder da mesma classe entra no lugar */
      if (k === 'maos' && !e.tem.includes(n)) { const d = e.ops.find(o => o.nome === n).de; e.tem = e.tem.filter(x => e.ops.find(o => o.nome === x).de !== d); }
       if (e.q === 1) h.opcoes[k] = [n]; else if (!e.tem.includes(n) && e.tem.length >= e.q) { diz('Você já tem ' + e.q + '. Tire uma para pôr esta.'); return 'nada'; } else { h.opcoes[k] = e.tem.slice(); alterna(h.opcoes[k], n, e.q); } },
    aba: v => { aba = v; if (v === 'imagens') vaiPara = lugar; }, folhear: v => { pagN += +v; escala(); return 'nada'; },
    pag: v => { const on = !F.temFolha(h, v); h.pag[v] = on && v === 'notas' ? 1 : on; if (on && v === 'imagem') h.im.inteira?.u === 'nenhuma' && delete h.im.inteira; },
    move: v => { const [k, d] = v.split(':'), l = ordem().filter(x => !junto(x)), i = l.indexOf(k), j = i + +d; if (j >= 0 && j < l.length) { [l[i], l[j]] = [l[j], l[i]]; h.ordem = l; } },
    pronta: v => { const t = v === 'tudo'; h.pag = { recursos: true, poderes: true, magias: true, historia: v !== 'curta', guia: v !== 'curta', dupla: t, imagem: t, notas: t ? 1 : false }; pagN = 0; },
    parte: v => { h.partes[v] = !F.parte(h, v); }, moldura: () => { h.moldura = h.moldura === false; }, corClasse: () => { h.cor = ''; },
    lugar: v => { lugar = v; vaiPara = v; }, tom: v => { muda({ tom: v }); }, cabe: () => { muda({ cabe: !h.im[lugar]?.cabe }); }, corteNovo: () => { h.im[lugar] = { u: h.im[lugar].u }; },
    fonte: v => { const [k, u] = v.split('|'); usa(k, u); },
    tiraFoto: () => { const u = h.im[lugar].u; delete h.fotos[u.slice(6)]; for (const k in h.im) if (h.im[k].u === u) delete h.im[k]; },
    semFundo: () => { semFundo(h.im[lugar].u.slice(6)); return 'nada'; },
    maisContador: () => { h.contadores.push({ nome: '', q: 3, volta: 'descanso longo' }); }, tiraContador: v => { h.contadores.splice(+v, 1); },

    classe: v => { if (h.classe !== v) { const manual = h.auto.base === 0 || !!h.divisao; h.classe = v; h.sub = ''; h.duasSub = null; h.per = []; h.esp = []; h.pred = ''; h.pred2 = ''; h.estilo = ''; h.truques = []; h.magias = []; h.grimorio = []; h.resEsc = ''; h.evol = {}; h.opcoes = {}; h.fora = []; h.ouroDado = null; if (h.auto.ouro) h.ouro = null; Object.assign(h.auto, { sub: 1, base: manual ? 0 : 1, per: 1, magia: 1, evol: 1, esc: 1, sug: 2 }); delete h.divisao; ajeita(); } return 'escolha'; },
    sub: v => { if (h.sub !== v) h.duasSub = null; h.sub = v; const p = R.predLista(h); if (p.length === 1) h.pred = p[0]; if (h.auto.magia) { h.truques = []; h.magias = []; h.grimorio = []; } return 'escolha'; },
    subDe: v => { const [k, s] = v.split(':'), x = h.outras[+k]; if (x.sub !== s) x.duasSub = null; x.sub = s; if (h.auto.magia) Object.assign(x, { truques: [], magias: [], grimorio: [] }); },
    tiraClasse: v => { h.outras.splice(+v, 1); ajeita(); },
    povo: v => { if (h.povo !== v) { h.povo = v; h.mais = {}; h.perPovo = ''; h.perLivres = []; h.marca = ''; h.astral = null; if (h.auto.per === undefined) h.auto.per = 0; } return 'escolha'; },
    astral: () => { h.astral = h.astral ? null : { como: '', sai: '' }; },
    dadoMarca: () => { h.marca = String(dado(12)); },
    ante: v => { h.ante = v; h.per = h.per.filter(x => !R.antes[v].per.includes(x)); h.perLivres = h.perLivres.filter(x => !R.antes[v].per.includes(x)); itemAnte(); },
    per: v => alterna(h.per, v), perLivres: v => alterna(h.perLivres, v), esp: v => alterna(h.esp, v),
    resEsc: v => { const l = [].concat(h.resEsc || []); alterna(l, v, 2); h.resEsc = l; }, resExtra: v => alterna(h.resExtra, v), raros: v => alterna(h.raros, v),
    divisao: v => {
      const d = divisoes(R, h).find(x => x.id === v);
      if (!d) return 'nada';
      const { base, pred, mais, foco } = d.heroi;
      Object.assign(h, { base, pred, mais, foco, divisao: v });
      h.auto.base = 0;
    },
    menos: v => { h.base[v]--; }, mais: v => { h.base[v]++; }, zerar: () => { for (const a of ATR) h.base[a] = 9; }, sugerir: () => { h.auto.sug = 2; sugerir(); },
    kit, escudo: () => { h.escudo = !h.escudo; }, domina: v => { h.armas[+v].dom = true; },
    qtd: v => { const [k, i, d] = v.split(':'), x = h[k][+i]; x.q = (x.q || 1) + +d; if (x.q < 1) h[k].splice(+i, 1); },
    outro: () => { const n = $('.lc-outro').value.trim(); if (n) h.itens.push({ nome: n, s: +$('.lc-outroS').value, q: 1 }); },
    ouro: v => { const [n, f] = v.split('d').map(Number); let t = 0; for (let i = 0; i < n; i++) t += dado(f); h.ouroDado = t; h.ouro = h.nivel === 1 ? Math.min(35, (r.ante?.po || 0) + t) : (r.ante?.po || 0) + t; diz('Saiu ' + t + ' em ' + v + '.'); },
    primeiras: pegaPrimeiras,
    magia: v => { const a = v.match(/^(\d+)@/), i = v.indexOf(':'), k = +v.slice(a ? a[0].length : 0, i), n = v.slice(i + 1), m = conjuros().find(q => q.pre === (a?.[0] || '')), h = m.H; if (!k) { alterna(h.truques, n); if (m.truques != null && h.truques.length > m.truques) diz('São ' + m.truques + ' truques neste nível.'); }
      else if (m.grim && h.magias.includes(n)) { alterna(h.magias, n); if (!h.grimorio.includes(n)) h.grimorio.push(n); } else if (h.grimorio.includes(n)) alterna(h.grimorio, n); else alterna(h.magias, n); },
    divida: () => { const n = dado(20); aviso = n + '. ' + C.dividas[n - 1]; },
    foto: v => { if (v) lugar = v; $('.lc-img').click(); return 'nada'; }, fora: v => alterna(h.fora, v),
    maisPoder: () => { h.poderes.push({ nome: '', t: '' }); }, tiraPoder: v => { h.poderes.splice(+v, 1); },
    lista: () => { const i = loja.lista.findIndex(x => x.id === h.id); if (i < 0) loja.lista.unshift({ ...copia(h), passoSalvo: passo }); else loja.lista[i] = { ...copia(h), passoSalvo: passo }; gravar(); h = null; return 'topo'; },
    novo: () => { abrir({ auto: TUDO() }, 'jeito'); return 'nada'; }, sorte: () => { sortear(); return 'nada'; }, nara: () => { abrir(copia(NARA), 'ficha'); return 'nada'; },
    abrir: v => { const x = loja.lista.find(x => x.id === v); abrir(x, x.passoSalvo || (x.povo && x.ante && x.nome ? 'ficha' : x.povo ? 'passado' : x.classe ? 'povo' : 'jeito')); return 'nada'; },
    copiar: v => { const x = copia(loja.lista.find(y => y.id === v)); x.id = id(); x.nome = (x.nome || 'Sem nome') + ' (cópia)'; loja.lista.unshift(x); localStorage.setItem(CHAVE, JSON.stringify(loja)); },
    apagar: v => { if (apagar === v) { loja.lista = loja.lista.filter(x => x.id !== v); apagar = false; localStorage.setItem(CHAVE, JSON.stringify(loja)); mesas.gravar(v, null); } else apagar = v; },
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

  function topoNivel(acao) {
    tela();
    alvo.scrollIntoView({ block: 'start' });
    if (op.rola) op.rola.scrollTop = 0; else raiz.scrollTo(0, 0);
    (acao && caixa.querySelector('[data-a="' + acao + '"]') || $('.lc-tit h2'))?.focus({ preventScroll: true });
  }
  alvo.addEventListener('click', e => {
    if (mesaAtiva) {
      const b = e.target.closest('[data-m]');
      if (b && alvo.contains(b)) tocarMesa(b);
      return;
    }
    const b = e.target.closest('[data-a]'); if (!b || !alvo.contains(b) || b.disabled) return;
    const a = b.dataset.a, v = b.dataset.v ?? ''; if (a !== 'apagar') apagar = false;
    if (a === 'jogar' && passo === 'ficha' && h.classe) {
      try { history.pushState({ ...history.state, lcMesa: h.id }, ''); } catch {}
      iniciarMesa();
      return;
    }
    if (a === 'subirNivel' && passo === 'ficha' && h.classe && h.nivel < 25) {
      gravarAgora();
      const pedidos = Object.create(null);
      nivelando = { classe: h.classe, pedidos, porClasse: new Map([[h.classe, pedidos]]), antes: R.calc(h) };
      passo = 'nivel';
      refazNivel();
      topoNivel();
      return;
    }
    if (nivelando && ['nivelPronto', 'nivelDesistir', 'fechar'].includes(a)) {
      const pronto = a === 'nivelPronto';
      if (pronto) {
        refazNivel();
        if (faltaAncora()) return;
        const n = nivelando.rascunho;
        h = n.heroi;
        ultimoNivel = { anterior: n.desistir(), salvo: JSON.stringify(h) };
        parada = true;
      }
      nivelando = null;
      passo = 'ficha';
      const guardou = pronto && gravarAgora();
      topoNivel(pronto ? '' : 'subirNivel');
      if (a === 'fechar') { ultimoNivel = null; op.fechar(); }
      if (guardou) diz('Nível ' + h.nivel + ' guardado.');
      return;
    }
    if (nivelando && !['termo', 'fechaTermo'].includes(a)) return;
    if (a === 'desfazerNivel') {
      confereDesfazer();
      if (!ultimoNivel) return;
      h = ultimoNivel.anterior;
      ultimoNivel = null;
      const guardou = gravarAgora();
      topoNivel('subirNivel');
      if (guardou) diz('Sua ficha voltou ao nível ' + h.nivel + '.');
      return;
    }
    if (['fechar', 'levar'].includes(a)) {
      ultimoNivel = null;
      $('[data-a="desfazerNivel"]')?.remove();
    }
    const f = ACOES[a](v); if (f === 'nada') return;
    if (/^(classe|sub|subDe|tiraClasse|povo|ante|sugerir|kit|primeiras)$/.test(a)) parada = false;
    meu(DONO[a]); if (VOLTA[a]) h.auto[VOLTA[a]] = 1;
    if (h) { completar(); gravar(); } tela([a, v]);
    if (f === 'topo') {
      alvo.scrollIntoView({ block: 'start' }); if (op.rola) op.rola.scrollTop = 0; else raiz.scrollTo(0, 0);
      let campo = destino && caixa.querySelector(destino);
      destino = '';
      if (campo) {
        for (let d = campo.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
        if (campo.matches('details')) campo = campo.querySelector('summary');
        campo.focus();
        campo.scrollIntoView({ block: 'center' });
      } else $('.lc-tit h2')?.focus({ preventScroll: true });
    }
    else if (f) caixa.querySelector('.placa[aria-pressed=true]')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  alvo.addEventListener('change', e => {
    if (mesaAtiva) return;
    const t = e.target, nivelAntes = h?.nivel;
    if (nivelando) {
      if (t.dataset.k === 'nivel-classe') {
        nivelando.classe = t.value;
        if (!nivelando.porClasse.has(t.value)) nivelando.porClasse.set(t.value, Object.create(null));
        nivelando.pedidos = nivelando.porClasse.get(t.value);
      } else if (t.dataset.k?.startsWith('nivel-')) nivelando.pedidos[t.dataset.k.slice(6)] = t.value;
      else return;
      refazNivel();
      tela([t.dataset.k, '']);
      return;
    }
    if (t.matches('.lc-arq')) { const a = t.files[0]; t.value = ''; if (a) a.text().then(x => { if (nivelando || mesaAtiva) return; const o = JSON.parse(x); if (o.lunaria !== 'ficha') throw 0; delete o.id; abrir(o, 'ficha'); }).catch(() => diz('Esse arquivo não é de uma ficha de Lunária.')); return; }
    if (t.matches('.lc-img')) { const a = t.files[0]; t.value = ''; if (a) entra(a); return; }
    if (t.dataset.pg) { const k = t.dataset.pg; h.pag[k] = { junto: true, fora: false }[t.value] ?? (k === 'notas' ? +t.value : t.value); gravar(); tela(); return; }
    if (t.dataset.im) { gravar(); desenhar(); return; }
    if (t.dataset.ev) { if (t.value) { const i = t.value.indexOf(':'); const n = h.evol[t.dataset.ev] = { t: t.value.slice(0, i), v: t.value.slice(i + 1) }; melhor(t.dataset.ev, n); } else delete h.evol[t.dataset.ev]; }
    else if (t.dataset.add === 'classe') { if (!t.value) return; abertos.add('misturar'); juntar(t.value); }
    else if (t.dataset.add === 'arma') h.armas.push({ nome: t.value, q: 1 });
    else if (t.dataset.add === 'item') { const g = t.value[0], n = t.value.slice(2); const p = g === 'p' && C.pacotes.find(x => x.nome === n); h.itens.push(p ? { nome: 'Pacote de ' + n.toLowerCase(), tem: p.tem, s: 2, q: 1 } : { nome: g === 'f' && !/^(Instr|Jogo)/.test(n) ? 'Ferramentas: ' + n.toLowerCase() : n, s: R.slotItem[n] ?? 1, q: 1 }); }
    else if (/(^|\.)duasSub\./.test(t.dataset.k || '')) {
      const [onde, chave] = t.dataset.k.split('duasSub.'), x = onde ? h.outras[+onde.split('.')[1]] : h;
      if (chave === 'sub') x.duasSub = t.value ? { sub: t.value, nivel: '', escolhas: {}, historia: x.duasSub?.historia || '' } : null;
      else if (chave === 'nivel') { x.duasSub.nivel = +t.value; x.duasSub.escolhas = {}; }
      else { const n = +chave.split('.')[1]; x.duasSub.escolhas = Object.fromEntries(Object.entries(x.duasSub.escolhas || {}).filter(([k]) => +k < n)); x.duasSub.escolhas[n] = t.value; }
    }
    else if (t.dataset.k) troca(t.dataset.k, /nivel$|^quando/.test(t.dataset.k) ? +t.value : t.value);
    else if (t.dataset.n) troca(t.dataset.n, t.value === '' ? (t.dataset.n === 'ouro' ? null : 0) : +t.value);
    else return;
    if (t.dataset.k === 'mais.modo') delete h.divisao;
    else meu(t.dataset.ev ? 'evol' : t.dataset.add === 'classe' ? '' : t.dataset.add || t.dataset.k === 'armadura' ? 'kit' : /^(evol|ascensao)/.test(t.dataset.k || '') ? 'evol' : /^(pred|pred2|foco|mais)/.test(t.dataset.k || '') ? 'base' : t.dataset.k === 'perPovo' ? 'per' : t.dataset.n === 'ouro' ? 'ouro' : '');
    if (t.dataset.add === 'classe' || /nivel$|^quando|duasSub|^(pred|foco|mais|ascensao)/.test(t.dataset.k || '')) parada = false;
    if (/^(?:outras\.\d+\.)?nivel$/.test(t.dataset.k || '')) { ajeita(t.dataset.k === 'nivel' && h.nivel >= nivelAntes); } else if (/^quando/.test(t.dataset.k || '') && h.auto.evol) h.evol = {};
    completar(); gravar(); tela([t.dataset.k, '']);
  });
  alvo.addEventListener('input', e => {
    if (mesaAtiva) return;
    const t = e.target;
    if (nivelando) {
      if (t.dataset.nivelTexto) {
        nivelando.pedidos[t.dataset.nivelTexto] = t.value;
        if (t.dataset.nivelTexto === 'ancora') $('[data-a="nivelPronto"]').disabled = !t.value.trim();
      }
      return;
    }
    if (t.dataset.im) { muda({ [t.dataset.im]: +t.value }); return; }
    if (t.dataset.t) { troca(t.dataset.t, t.value); gravar(); resumo(); if (passo === 'ficha') { clearTimeout(alvo._d); alvo._d = setTimeout(() => { r = R.calc(h); desenhar(); }, 700); } }
    if (t.dataset.busca) { const q = semAcento(t.value); if (t.dataset.busca === 'povo') buscaPovo = t.value; else buscaMagia = t.value;
      alvo.querySelectorAll('[data-lista="' + t.dataset.busca + '"]>*').forEach(x => { x.hidden = !semAcento((x.querySelector('b,summary')?.textContent || '')).includes(q); });
      if (t.dataset.busca === 'magia' && q) alvo.querySelectorAll('.lc-circ').forEach(d => { d.open = !!d.querySelector('.lc-magia:not([hidden])'); }); }
  });
  alvo.addEventListener('toggle', e => { const d = e.target.dataset?.d; if (d) { e.target.open ? abertos.add(d) : abertos.delete(d); if (e.target.open) ligar(e.target.parentElement); } }, true);
  /* ---------- imagens da pessoa: arquivo, colar ou arrastar ---------- */
  const acha = k => Math.max(0, (folhas || []).findIndex((f, i) => ({ faixa: !i, recorte: !i, outras: i && f.querySelector('.lunFaixa .lunImg'), espelho: f.querySelector('.lunEspelho'), inteira: f.matches('.lunInteira') })[k]));
  function usa(k, u) { h.im[k] = { u }; vaiPara = k; if (k === 'inteira') h.pag.imagem = u !== 'nenhuma'; if (k === 'espelho' && u !== 'nenhuma') { h.pag.historia ||= true; h.partes.retrato = true; } }
  async function entra(f) {
    const ficha = h;
    try {
      const c = await reduz(f), k = 'f' + id();
      if (nivelando || mesaAtiva || h !== ficha) return;
      h.fotos[k] = c; usa(lugar, 'minha:' + k); gravar(); tela();
    } catch { diz('Não consegui abrir essa imagem.'); }
  }
  const temVazio = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 40) if (d[i] < 250) return true; return false; };
  /* com transparência vira WebP (ou PNG, no Safari); sem, JPEG */
  const guarda = c => { if (!temVazio(c)) return c.toDataURL('image/jpeg', .85); const w = c.toDataURL('image/webp', .88); return w.startsWith('data:image/webp') ? w : c.toDataURL('image/png'); };
  async function tinta(u, lado) { const i = new Image(); i.src = u; await i.decode(); const e = Math.min(1, lado / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * e)); c.height = Math.max(1, Math.round(i.naturalHeight * e)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c; }
  async function reduz(f) { const u = URL.createObjectURL(f); try { const c = await tinta(u, 1300); return guarda(temVazio(c) ? await tinta(u, 900) : c); } finally { URL.revokeObjectURL(u); } }
  /* apaga o que for da cor da borda e estiver ligado a ela */
  async function semFundo(k) {
    const ficha = h;
    const c = await tinta(h.fotos[k], 900), g = c.getContext('2d'), W = c.width, H = c.height, im = g.getImageData(0, 0, W, H), d = im.data, visto = new Uint8Array(W * H), fila = [];
    if (nivelando || mesaAtiva || h !== ficha) return;
    const cantos = [0, W - 1, W * (H - 1), W * H - 1, W >> 1], perto = (p, q) => Math.abs(d[p * 4] - d[q * 4]) + Math.abs(d[p * 4 + 1] - d[q * 4 + 1]) + Math.abs(d[p * 4 + 2] - d[q * 4 + 2]);
    const cor = cantos.map(q => [d[q * 4], d[q * 4 + 1], d[q * 4 + 2]]), fundo = p => d[p * 4 + 3] < 20 || cor.some(q => Math.abs(d[p * 4] - q[0]) + Math.abs(d[p * 4 + 1] - q[1]) + Math.abs(d[p * 4 + 2] - q[2]) < 54);
    if (Math.max(...cantos.slice(1, 4).map(q => perto(0, q))) > 120) { diz('O fundo desta imagem não é liso. Use uma com fundo de uma cor só, ou já recortada.'); return; }
    const poe = p => { if (!visto[p] && fundo(p)) { visto[p] = 1; fila.push(p); } };
    for (let x = 0; x < W; x++) { poe(x); poe(W * (H - 1) + x); } for (let y = 0; y < H; y++) { poe(W * y); poe(W * y + W - 1); }
    while (fila.length) { const p = fila.pop(), x = p % W; if (x) poe(p - 1); if (x < W - 1) poe(p + 1); if (p >= W) poe(p - W); if (p < W * (H - 1)) poe(p + W); }
    for (let p = 0; p < W * H; p++) if (visto[p]) d[p * 4 + 3] = 0; else { const v = visto[p - 1] + visto[p + 1] + (visto[p - W] || 0) + (visto[p + W] || 0); if (v) d[p * 4 + 3] = 255 - v * 50; }
    g.putImageData(im, 0, 0); const n = 'f' + id(); h.fotos[n] = guarda(c); h.im[lugar].u = 'minha:' + n; gravar(); tela(); diz('Fundo apagado. A imagem original continua na lista.');
  }
  const aceita = () => h && !mesaAtiva && (passo === 'nome' || passo === 'ficha' && aba === 'imagens'), daqui = l => [...l || []].find(f => f.type.startsWith('image/'));
  const recebe = f => { if (passo === 'nome') lugar = 'faixa'; entra(f); };
  document.addEventListener('paste', e => { const f = aceita() && alvo.getClientRects().length && daqui(e.clipboardData?.files); if (f) { e.preventDefault(); recebe(f); } });
  alvo.addEventListener('dragover', e => { if (aceita() && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  alvo.addEventListener('drop', e => { const f = aceita() && daqui(e.dataTransfer.files); if (f) { e.preventDefault(); recebe(f); } });
  alvo.addEventListener('pointerdown', e => {
    const cx = e.target.closest('.lc-corte'); if (!cx) return; e.preventDefault(); cx.setPointerCapture(e.pointerId);
    const i = F.imagem(h, lugar, artes), [x, y] = i.p.split(' ').map(parseFloat), g = cx.querySelector('img'), f = (i.cabe || lugar === 'recorte' ? Math.min : Math.max)(cx.clientWidth / g.naturalWidth, cx.clientHeight / g.naturalHeight) * i.z;
    const sobra = [g.naturalWidth * f - cx.clientWidth, g.naturalHeight * f - cx.clientHeight], um = (v, d, s) => Math.abs(s) < 2 ? v : Math.round(Math.max(0, Math.min(100, v - d / s * 100)));
    const anda = m => muda({ x: um(x, m.clientX - e.clientX, sobra[0]), y: um(y, m.clientY - e.clientY, sobra[1]) });
    const fim = () => { cx.removeEventListener('pointermove', anda); gravar(); desenhar(); };
    cx.addEventListener('pointermove', anda); cx.addEventListener('pointerup', fim, { once: true }); cx.addEventListener('pointercancel', fim, { once: true });
  });
  if (h && !op.direto) { h = null; }
  tela();
  return { R, abrir, atual: () => h };
}
raiz.LunCriador = { montar, distribuir, divisoes, subirNivel, ganhosNivel,
  mesa: { limites: limitesMesa, criar: mesaDe, guardar: guardarMesas, maxPV: maxPVMesa, pv: pvMesa, pm: pmMesa, morte: morteMesa, volta: voltaMesa } };
})(typeof window === 'undefined' ? globalThis : window);
