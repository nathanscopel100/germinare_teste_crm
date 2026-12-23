"use strict";
/* ===========================================================
   CRM Germinare — protótipo de layout
   Abas: Visão geral · Ação · Histórico · Leads enviados
   =========================================================== */

/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const NORM = s => (s ?? "").toString().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const esc = s => (s ?? "").toString().replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const dISO = d => iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
const pISO = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const fmtD = s => s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "";
const HOJE = () => dISO(new Date());
const somaDias = (s, n) => { const d = pISO(s); d.setDate(d.getDate() + n); return dISO(d); };
const segundaDe = s => { const d = pISO(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dISO(d); };
const num = n => (n || 0).toLocaleString("pt-BR");
const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const MES3 = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

const store = {
  get(k, d) { try { const v = localStorage.getItem("crmGerminare." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("crmGerminare." + k, JSON.stringify(v)); } catch { } }
};

/* ---------- listas (iguais às da planilha) ---------- */
const LISTAS = {
  equipe: ["Nathan", "Arthur", "Conrado"],
  canal: ["Ligação", "WhatsApp", "E-mail", "LinkedIn", "Reunião online", "Visita presencial", "Evento / feira", "Indicação"],
  tipo: ["Primeiro contato", "Follow-up", "Qualificação (volume e compras)", "Apresentação Germinare", "Reunião", "Envio de proposta", "Negociação", "Pós-reunião", "Reativação"],
  cargo: ["Proprietário / sócio", "Diretor", "Gerente de compras / suprimentos", "Comprador", "Gerente industrial / de fábrica", "Nutricionista / zootecnista", "Financeiro", "Recepção / administrativo", "Outro", "Não identificado"],
  papel: ["Decisor", "Influenciador", "Contato operacional", "Não identificado"],
  resultado: ["Não atendeu", "Caixa postal / recado", "Número inválido", "Falou com recepção", "Falou com o decisor", "Falou com influenciador", "Pediu retorno", "Pediu material por e-mail", "Reunião agendada", "Reunião realizada", "Proposta enviada", "Sem interesse", "Já tem fornecedor / consultoria", "Negócio fechado"],
  situacao: ["Prospect", "Lead", "Qualificado", "Enviado para consultoria", "Enviado para corretagem", "Cliente (fechado)", "Sem interesse", "Encerrado"],
  temperatura: ["Quente", "Morno", "Frio"],
  interesse: ["Milho", "Farelo de soja", "Milho + farelo", "Sorgo", "DDG / DDGS", "Trigo / farelo de trigo", "Consultoria de mercado", "Gestão de risco / hedge", "Logística / frete", "Ainda não identificado"],
  objecao: ["Sem objeção", "Sem interesse no momento", "Já tem fornecedor / consultoria", "Preço / custo", "Volume pequeno", "Compra centralizada em outra unidade", "Não é o decisor", "Não consome grão", "Contato errado", "Outro"],
  acao: ["Ligar novamente", "Enviar WhatsApp", "Enviar e-mail / material", "Agendar reunião", "Realizar reunião", "Enviar proposta", "Follow-up da proposta", "Visitar", "Encaminhar para Conrado", "Nenhuma (encerrar)"]
};

/* mapeia a "Situação do lead" antiga da planilha para o estágio do funil novo */
const MAPA_SITUACAO = {
  "nao iniciado": "Prospect", "tentando contato": "Prospect",
  "em conversa": "Lead", "reuniao agendada": "Lead",
  "proposta enviada": "Qualificado", "negociacao": "Qualificado",
  "cliente (fechado)": "Cliente (fechado)",
  "sem interesse": "Sem interesse", "encerrado": "Encerrado"
};
const ESTAGIOS = ["Prospect", "Lead", "Oportunidade", "Cliente"];
const FORA_FUNIL = ["Sem interesse", "Encerrado"];

/* ---------- estado ---------- */
const S = {
  emp: new Map(),
  aba: "geral",
  resp: store.get("resp", ""),
  ativ: "semana", periodo: "mes", oport: "mes",
  dataRef: HOJE(),
  fila: "follow",
  mapaFiltro: "contatadas",
  vista: store.get("vista", "mes"), ref: HOJE(), diaSel: HOJE(), feitos: false,
  travado: true, buscaHist: "",
  metas: store.get("metas", { anual: 120, mensal: 12, contatosMes: 60 }),
  agenda: store.get("agenda", [
    { nm: "E-mails enviados", meta: 50, feito: 0 },
    { nm: "Ligações feitas", meta: 5, feito: 0 },
    { nm: "Follow-ups", meta: 10, feito: 0 },
    { nm: "Novos contatos abertos", meta: 8, feito: 0 }
  ]),
  pessoas: store.get("pessoas", { corretagem: ["Thaís", "Daiane"], consultoria: ["Conrado"] }),
  envios: store.get("envios", []),      // {cnpj,nome,mun,uf,destino,pessoa,enviadoEm,retornoEm,status,motivo,obs}
  lancamentos: store.get("lancamentos", []) // registros feitos na aba Histórico
};
const salvar = () => {
  store.set("metas", S.metas); store.set("agenda", S.agenda); store.set("pessoas", S.pessoas);
  store.set("envios", S.envios); store.set("lancamentos", S.lancamentos); store.set("resp", S.resp);
};

/* ---------- montagem dos dados ---------- */
function montar(d) {
  const iL = {}; d.leadCols.forEach((c, i) => iL[c] = i);
  const iH = {}; d.histCols.forEach((c, i) => iH[c] = i);
  const emp = new Map();
  for (const r of d.leads) {
    const cnpj = r[iL["CNPJ"]]; if (!cnpj) continue;
    const raiz = String(cnpj).slice(0, 10);
    const principal = NORM(r[iL["Unidade principal?"]]) === "sim";
    let e = emp.get(raiz);
    const base = {
      raiz, cnpj, nome: r[iL["Empresa"]] || cnpj, mun: r[iL["Município"]] || "", uf: r[iL["UF"]] || "",
      resp: r[iL["Responsável comercial"]] || "Sem responsável", pot: r[iL["Potencial"]] || "",
      prio: r[iL["Prioridade"]], fab: r[iL["Fabrica"]] || "", tel: r[iL["Telefone"]] || "",
      end: r[iL["Endereço"]] || "", contato: r[iL["Contato principal (nome)"]] || "",
      cargo: r[iL["Contato principal (cargo)"]] || "", telContato: r[iL["Contato principal (telefone)"]] || "",
      unidades: [], hist: []
    };
    if (!e) { e = base; emp.set(raiz, e); }
    else if (principal) Object.assign(e, base, { unidades: e.unidades, hist: e.hist });
    e.unidades.push({ cnpj, mun: base.mun, uf: base.uf });
  }
  const porCnpj = new Map();
  for (const e of emp.values()) for (const u of e.unidades) porCnpj.set(u.cnpj, e.raiz);

  const addHist = (r, origem) => {
    const cnpj = r[iH["CNPJ"]]; if (!cnpj) return;
    const raiz = porCnpj.get(cnpj) || String(cnpj).slice(0, 10);
    let e = emp.get(raiz);
    if (!e) {
      e = { raiz, cnpj, nome: r[iH["Empresa"]] || cnpj, mun: (r[iH["Município / UF"]] || "").split("/")[0] || "", uf: (r[iH["Município / UF"]] || "").split("/")[1] || "", resp: r[iH["Responsável pelo lead"]] || "Sem responsável", unidades: [], hist: [] };
      emp.set(raiz, e);
    }
    e.hist.push({
      data: r[iH["Data do contato"]], reg: r[iH["Registrado por"]] || "", canal: r[iH["Canal"]] || "",
      tipo: r[iH["Tipo de interação"]] || "", falou: r[iH["Falou com (nome)"]] || "", cargo: r[iH["Cargo do interlocutor"]] || "",
      papel: r[iH["Papel na decisão"]] || "", res: r[iH["Resultado do contato"]] || "",
      sit: r[iH["Situação do lead após o contato"]] || "", temp: r[iH["Temperatura"]] || "",
      int: r[iH["Interesse / produto"]] || "", vol: r[iH["Volume informado (t/mês)"]] || "",
      obj: r[iH["Objeção / motivo de perda"]] || "", acao: r[iH["Próxima ação"]] || "",
      ret: r[iH["Data do próximo retorno"]] || "", resumo: r[iH["Resumo da interação"]] || "",
      origem
    });
  };
  for (const r of d.hist) addHist(r, "planilha");
  for (const l of S.lancamentos) addHist(l, "app");

  for (const e of emp.values()) {
    const ord = e.hist.filter(x => x.data).sort((a, b) => a.data.localeCompare(b.data));
    e.histOrd = ord.slice().reverse();
    e.ultimo = ord[ord.length - 1] || null;
    const sitBruta = e.ultimo ? (e.ultimo.sit || ord.filter(x => x.sit).slice(-1)[0]?.sit || "") : "";
    e.sitPlanilha = sitBruta;
    e.sit = LISTAS.situacao.includes(sitBruta) ? sitBruta : (MAPA_SITUACAO[NORM(sitBruta)] || (ord.length ? "Prospect" : ""));
    e.temp = e.ultimo ? (e.ultimo.temp || ord.filter(x => x.temp).slice(-1)[0]?.temp || "") : "";
    e.contatada = ord.length > 0;
  }
  return emp;
}

/* estado da empresa na data de referência (para o seletor "Posição em") */
let _cacheData = null, _cache = new Map();
function estadoNaData(e) {
  if (S.dataRef >= HOJE()) return { contatada: e.contatada, sit: e.sit, temp: e.temp, ultimo: e.ultimo };
  if (_cacheData !== S.dataRef) { _cache = new Map(); _cacheData = S.dataRef; }
  let st = _cache.get(e.raiz);
  if (st) return st;
  const ord = e.hist.filter(h => h.data && h.data <= S.dataRef).sort((a, b) => a.data.localeCompare(b.data));
  const ultimo = ord[ord.length - 1] || null;
  const bruta = ultimo ? (ultimo.sit || ord.filter(x => x.sit).slice(-1)[0]?.sit || "") : "";
  st = {
    contatada: ord.length > 0,
    sit: LISTAS.situacao.includes(bruta) ? bruta : (MAPA_SITUACAO[NORM(bruta)] || (ord.length ? "Prospect" : "")),
    temp: ultimo ? (ultimo.temp || ord.filter(x => x.temp).slice(-1)[0]?.temp || "") : "",
    ultimo
  };
  _cache.set(e.raiz, st);
  return st;
}

/* estágio atual no funil (exclusivo) */
function estagio(e) {
  const st = estadoNaData(e);
  if (!st.contatada) return null;
  const env = S.envios.find(x => x.raiz === e.raiz && x.enviadoEm <= S.dataRef);
  if (env) return env.status === "Fechado" ? "Cliente" : "Oportunidade";
  const s = st.sit;
  if (s === "Cliente (fechado)") return "Cliente";
  if (FORA_FUNIL.includes(s)) return "fora";
  if (s === "Enviado para consultoria" || s === "Enviado para corretagem" || s === "Qualificado") return "Oportunidade";
  if (s === "Lead") return "Lead";
  return "Prospect";
}

/* ---------- filtros globais ---------- */
function empresas() {
  return [...S.emp.values()].filter(e => !S.resp || e.resp === S.resp);
}
function inicioPeriodo(p) {
  const r = pISO(S.dataRef);
  if (p === "mes") return iso(r.getFullYear(), r.getMonth() + 1, 1);
  if (p === "ano") return iso(r.getFullYear(), 1, 1);
  return "0000-01-01";
}
function registros() {
  const out = [];
  for (const e of empresas()) for (const h of e.hist) if (h.data && h.data <= S.dataRef) out.push({ ...h, e });
  return out;
}

/* ===========================================================
   ABA 1 — VISÃO GERAL
   =========================================================== */
function renderGeral() {
  const regs = registros();
  const semana = segundaDe(S.dataRef), fimSemana = somaDias(semana, 6);
  const ini = inicioPeriodo(S.periodo);
  const lista = empresas();
  const contatadas = lista.filter(e => estadoNaData(e).contatada);

  const noPeriodo = new Set(regs.filter(r => r.data >= ini).map(r => r.e.raiz));
  const atividades = S.ativ === "semana"
    ? regs.filter(r => r.data >= semana && r.data <= fimSemana).length
    : regs.length;

  const grupos = { Prospect: [], Lead: [], Oportunidade: [], Cliente: [], fora: [] };
  for (const e of contatadas) { const g = estagio(e); if (g) grupos[g].push(e); }

  const pend = eventosPendentes(lista);
  const atrasados = pend.filter(x => x.data < S.dataRef);

  $("#kpisGeral").innerHTML = [
    { v: atividades, l: S.ativ === "semana" ? "Atividades da semana" : "Atividades registradas (total)", c: "destaque" },
    { v: noPeriodo.size, l: `Empresas contatadas · ${{ mes: "no mês", ano: "no ano", total: "total" }[S.periodo]}` },
    { v: grupos.Lead.length + grupos.Oportunidade.length, l: "Leads e oportunidades vivos" },
    { v: contatadas.filter(e => NORM(estadoNaData(e).temp) === "quente" && estagio(e) !== "fora").length, l: "Leads quentes" },
    { v: atrasados.length, l: "Retornos atrasados", c: atrasados.length ? "risco" : "" },
    { v: lista.length, l: "Empresas na carteira" }
  ].map(k => `<div class="kpi ${k.c || ""}"><div class="v">${num(k.v)}</div><div class="l">${esc(k.l)}</div></div>`).join("");

  // funil
  const total = contatadas.length;
  const bandas = [
    { nome: "Empresas contatadas", n: total, cor: "#4a4a52", ink: "#f3f2ef", w: 100 },
    { nome: "Prospect", n: grupos.Prospect.length, cor: "#6b5a3a", ink: "#f3f2ef", w: 86 },
    { nome: "Lead", n: grupos.Lead.length, cor: "#b06528", ink: "#140d07", w: 70 },
    { nome: "Oportunidade", n: grupos.Oportunidade.length, cor: "#e8803a", ink: "#140d07", w: 54 },
    { nome: "Cliente", n: grupos.Cliente.length, cor: "#79b843", ink: "#101a08", w: 36 }
  ];
  $("#funil").innerHTML = bandas.map((b, i) => `
    <div class="etapa" style="width:${b.w}%;background:${b.cor};color:${b.ink}" data-etapa="${esc(b.nome)}"
         title="${esc(b.nome)}: ${b.n} empresa(s)">
      <span class="nome">${esc(b.nome)}</span>
      <span class="linha" style="gap:10px"><span class="conv">${i === 0 ? "base" : (total ? (b.n / total * 100).toFixed(1) : 0) + "% da base"}</span><span class="num">${num(b.n)}</span></span>
    </div>`).join("");
  $("#funilSub").textContent = `Posição de cada empresa hoje. As quatro etapas abaixo somam a base, junto com ${grupos.fora.length} encerrada(s) / sem interesse.`;
  $("#funilData").textContent = "Posição em " + fmtD(S.dataRef);

  // oportunidades (retorno da corretagem / consultoria)
  const iniO = inicioPeriodo(S.oport);
  const envs = S.envios.filter(x => (!S.resp || x.resp === S.resp) && x.enviadoEm >= iniO && x.enviadoEm <= S.dataRef);
  const aprov = envs.filter(x => x.status === "Validado" || x.status === "Fechado").length;
  const rec = envs.filter(x => x.status === "Recusado").length;
  const aguard = envs.filter(x => x.status === "Aguardando retorno").length;
  $("#oport").innerHTML = [
    { v: envs.length, l: "Oportunidades levantadas", c: "" },
    { v: aprov, l: "Aprovadas pelo time", c: "ok" },
    { v: aguard, l: "Aguardando retorno", c: "" },
    { v: rec, l: "Recusadas", c: "no" },
    { v: envs.length ? Math.round(aprov / envs.length * 100) + "%" : "—", l: "Taxa de aprovação", c: "tx" }
  ].map(o => `<div class="bx ${o.c}"><div class="v">${typeof o.v === "number" ? num(o.v) : o.v}</div><div class="l">${esc(o.l)}</div></div>`).join("");

  $("#tabOport").innerHTML = envs.length ? `<thead><tr><th>Empresa</th><th>Destino</th><th>Quem recebeu</th><th>Enviado</th><th>Retorno previsto</th><th>Situação</th></tr></thead><tbody>` +
    envs.slice().sort((a, b) => (b.enviadoEm || "").localeCompare(a.enviadoEm || "")).slice(0, 10).map(x => `<tr>
      <td>${esc(x.nome)}</td><td><span class="pill ${x.destino}">${esc(x.destino)}</span></td><td>${esc(x.pessoa)}</td>
      <td>${fmtD(x.enviadoEm)}</td><td>${fmtD(x.retornoEm) || "—"}</td><td>${selo(x.status)}</td></tr>`).join("") + `</tbody>`
    : `<tbody><tr><td class="vazio">Nenhum lead enviado neste período. Os envios são feitos na aba <b>Leads enviados</b>.</td></tr></tbody>`;

  // metas
  const mesIni = inicioPeriodo("mes"), anoIni = inicioPeriodo("ano");
  const envMes = S.envios.filter(x => x.enviadoEm >= mesIni && x.enviadoEm <= S.dataRef).length;
  const envAno = S.envios.filter(x => x.enviadoEm >= anoIni && x.enviadoEm <= S.dataRef).length;
  const contMes = new Set(regs.filter(r => r.data >= mesIni).map(r => r.e.raiz)).size;
  $("#metas").innerHTML = [
    { l: "Meta anual · oportunidades geradas", f: envAno, m: S.metas.anual },
    { l: "Meta mensal · oportunidades geradas", f: envMes, m: S.metas.mensal },
    { l: "Empresas contatadas no mês", f: contMes, m: S.metas.contatosMes }
  ].map(x => {
    const p = x.m ? Math.min(100, x.f / x.m * 100) : 0;
    return `<div class="meta"><div class="tit"><span>${esc(x.l)}</span><span><b>${num(x.f)}</b> / ${num(x.m)}</span></div>
      <div class="trilho"><div class="fill ${p >= 100 ? "cheio" : ""}" style="width:${p}%"></div></div>
      <div class="pct"><span>faltam ${num(Math.max(0, x.m - x.f))}</span><b>${p.toFixed(0)}%</b></div></div>`;
  }).join("");

  // ritmo
  const ref = pISO(S.dataRef), meses = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(ref.getFullYear(), ref.getMonth() - i, 1); meses.push(iso(d.getFullYear(), d.getMonth() + 1, 1)); }
  const cont = meses.map(m0 => {
    const m1 = somaDias(iso(pISO(m0).getFullYear(), pISO(m0).getMonth() + 2, 1), -1);
    return new Set(regs.filter(r => r.data >= m0 && r.data <= m1).map(r => r.e.raiz)).size;
  });
  const mx = Math.max(1, ...cont);
  $("#ritmo").innerHTML = meses.map((m, i) => `<div class="col"><div class="n">${cont[i] || ""}</div>
    <div class="b ${i === meses.length - 1 ? "atual" : ""}" style="height:${cont[i] / mx * 100}%"></div>
    <div class="m">${MES3[pISO(m).getMonth()]}</div></div>`).join("");
}
function selo(st) {
  const c = st === "Validado" || st === "Fechado" ? "cliente" : st === "Recusado" ? "corretagem" : "neutro";
  return `<span class="pill ${c}">${esc(st || "—")}</span>`;
}

/* ===========================================================
   ABA 2 — AÇÃO
   =========================================================== */
function categoria(txt) {
  const a = NORM(txt);
  if (/reuni|visit/.test(a)) return ["reuniao", "Reunião / visita"];
  if (/proposta/.test(a)) return ["prop", "Proposta"];
  if (/ligar|ligac/.test(a)) return ["ligar", "Ligação"];
  if (/whats|mail|material|mensag/.test(a)) return ["msg", "Mensagem"];
  return ["outro", "Ação"];
}
function eventosPendentes(lista) {
  const ev = [];
  for (const e of lista) {
    const u = e.ultimo; if (!u) continue;
    const g = estagio(e); if (g === "fora" || g === "Cliente") continue;
    if (!u.ret) continue;
    const [cat] = categoria(u.acao || u.res);
    ev.push({ data: u.ret, tipo: "pend", cat, acao: u.acao || u.res || "Retorno", e, r: u, atr: u.ret < HOJE() });
  }
  return ev.sort((a, b) => a.data.localeCompare(b.data));
}
function eventosTodos() {
  const lista = empresas();
  const ev = eventosPendentes(lista);
  if (S.feitos) for (const e of lista) for (const h of e.hist) if (h.data)
    ev.push({ data: h.data, tipo: "feito", cat: categoria(h.canal || h.tipo)[0], acao: (h.canal ? h.canal + " – " : "") + (h.res || h.tipo || "contato"), e, r: h });
  return ev.sort((a, b) => a.data.localeCompare(b.data) || (a.tipo === "pend" ? -1 : 1));
}
function cardAtv(x) {
  const r = x.r || {};
  return `<div class="atv cat-${x.cat} ${x.tipo === "feito" ? "feito" : ""}" data-raiz="${esc(x.e.raiz)}">
    <div class="a">${x.atr ? `<span class="etq atr">⚠ atrasado${x.data ? " desde " + fmtD(x.data).slice(0, 5) : ""}</span>` : ""}${esc(x.acao)}</div>
    <div class="e">${esc(x.e.nome)}</div>
    <div class="m">${esc(x.e.mun)}${x.e.uf ? "/" + esc(x.e.uf) : ""} · ${esc(x.e.resp)}${x.e.temp ? ` · <span class="etq ${NORM(x.e.temp) === "quente" ? "hot" : ""}">${esc(x.e.temp)}</span>` : ""}</div>
    ${r.falou ? `<div class="m">Falar com: ${esc(r.falou)}${r.cargo ? " (" + esc(r.cargo) + ")" : ""}</div>` : ""}
    ${r.resumo ? `<div class="r">${esc(r.resumo)}</div>` : ""}</div>`;
}
function renderAcao() {
  const hoje = HOJE();
  const ev = eventosTodos();
  const doDia = ev.filter(x => x.data === hoje);
  $("#selDia").textContent = `${DIAS[pISO(hoje).getDay()]}, ${fmtD(hoje)}`;
  $("#atvDia").innerHTML = doDia.length ? doDia.map(cardAtv).join("") : `<div class="vazio">Nada marcado para hoje.</div>`;

  // fila de trabalho
  const pend = eventosPendentes(empresas());
  const filtro = { follow: /follow|proposta|reuni/i, novos: /^$|contato|whats|mail|material/i, ligar: /ligar|liga/i }[S.fila];
  let fila = pend.filter(x => filtro.test(x.acao || ""));
  if (S.fila === "novos") fila = pend.filter(x => (x.e.hist.length <= 1));
  fila = fila.slice().sort((a, b) => a.data.localeCompare(b.data)).slice(0, 40);
  $("#fila").innerHTML = fila.length ? fila.map(cardAtv).join("") : `<div class="vazio">Nada nesta fila.</div>`;

  // metas da agenda
  $("#metasAgenda").innerHTML = S.agenda.map((a, i) => {
    const p = a.meta ? Math.min(100, a.feito / a.meta * 100) : 0;
    return `<div class="agenda-item">
      <div><div class="nm">${esc(a.nm)}</div><div class="trilho" style="margin-top:4px"><div class="fill ${p >= 100 ? "cheio" : ""}" style="width:${p}%"></div></div></div>
      <div class="ct"><button class="bt sm" data-ag="-" data-i="${i}">−</button><input type="number" value="${a.feito}" data-agv="${i}"><span>/${a.meta}</span><button class="bt sm" data-ag="+" data-i="${i}">+</button></div>
    </div>`;
  }).join("");

  desenharMapa();
  renderCal();
}

/* ---------- mapa ---------- */
let mapa = null, camada = null;
function filtroMapa(e) {
  const g = estagio(e), env = S.envios.find(x => x.raiz === e.raiz);
  switch (S.mapaFiltro) {
    case "todos": return true;
    case "contatadas": return e.contatada;
    case "tentando": return g === "Prospect";
    case "conversa": return g === "Lead" || g === "Oportunidade";
    case "encerradas": return g === "fora";
    case "consultoria": return env && env.destino === "consultoria";
    case "corretagem": return env && env.destino === "corretagem";
  }
  return true;
}
function corTemp(t) {
  return ({ quente: "#e8803a", morno: "#d8a93a", frio: "#5b9bd5" })[NORM(t)] || "#55555c";
}
function desenharMapa() {
  const lista = empresas().filter(filtroMapa);
  if (typeof L === "undefined") { $("#mapa").innerHTML = `<div class="vazio" style="padding:16px">Mapa indisponível (sem internet).</div>`; return; }
  if (!mapa) {
    mapa = L.map("mapa", { scrollWheelZoom: false }).setView([-20.5, -46.5], 6);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", { maxZoom: 18, attribution: "© OpenStreetMap, © CARTO" }).addTo(mapa);
    camada = L.layerGroup().addTo(mapa);
  }
  camada.clearLayers();
  const porCidade = {}, pts = []; let sem = 0;
  for (const e of lista) {
    const k = NORM(e.mun).toUpperCase().replace(/[-']/g, " ").replace(/\s+/g, " ") + "|" + e.uf;
    const c = (window.COORDS || {})[k]; if (!c) { sem++; continue; }
    const n = porCidade[k] = (porCidade[k] || 0) + 1;
    const ang = n * 2.399, rad = n === 1 ? 0 : 0.012 * Math.sqrt(n);
    const ll = [c[0] + rad * Math.sin(ang), c[1] + rad * Math.cos(ang)];
    pts.push(ll);
    const g = estagio(e);
    const m = L.circleMarker(ll, { radius: g === "Oportunidade" || g === "Cliente" ? 8 : 6, color: "#141416", weight: 2, fillColor: corTemp(e.contatada ? e.temp : ""), fillOpacity: .95 });
    m.bindTooltip(`<b>${esc(e.nome)}</b><br>${esc(e.mun)}/${esc(e.uf)} · ${esc(e.sit || "não contatada")}<br>${esc(e.resp)}`);
    m.on("click", () => abrirEmpresa(e));
    m.addTo(camada);
  }
  $("#mapaSub").textContent = `${num(lista.length)} empresa(s)` + (sem ? ` · ${sem} sem cidade reconhecida` : "") + ". Clique no ponto para abrir a ficha.";
  setTimeout(() => {
    mapa.invalidateSize();
    if (pts.length > 1) mapa.fitBounds(L.latLngBounds(pts).pad(.15), { maxZoom: 8, animate: false });
    else if (pts.length === 1) mapa.setView(pts[0], 7, { animate: false });
  }, 60);
}

/* ---------- calendário ---------- */
function renderCal() {
  const ev = eventosTodos();
  const porDia = {}; for (const x of ev) (porDia[x.data] = porDia[x.data] || []).push(x);
  const hoje = HOJE(), ref = pISO(S.ref);
  let h = "";
  if (S.vista === "mes") {
    $("#calTitulo").textContent = MESES[ref.getMonth()] + " de " + ref.getFullYear();
    const ini = segundaDe(iso(ref.getFullYear(), ref.getMonth() + 1, 1));
    h = `<div class="mes">` + ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"].map(d => `<div class="dow">${d}</div>`).join("");
    for (let i = 0; i < 42; i++) {
      const d = somaDias(ini, i), dd = pISO(d);
      if (i === 35 && dd.getMonth() !== ref.getMonth()) break;
      const es = porDia[d] || [];
      h += `<div class="dia ${dd.getMonth() !== ref.getMonth() ? "fora" : ""} ${d === hoje ? "hoje" : ""} ${d === S.diaSel ? "sel" : ""}" data-dia="${d}">
        <div class="num">${dd.getDate()}</div>` +
        es.slice(0, 3).map(x => `<span class="pin cat-${x.cat} ${x.tipo === "feito" ? "feito" : ""} ${x.atr ? "atr" : ""}" data-raiz="${esc(x.e.raiz)}" title="${esc(x.acao + " – " + x.e.nome)}">${x.atr ? "⚠ " : ""}${esc(curto(x.e.nome))}</span>`).join("") +
        (es.length > 3 ? `<div class="mais">+${es.length - 3}</div>` : "") + `</div>`;
    }
    h += "</div>";
  } else if (S.vista === "semana") {
    const ini = segundaDe(S.ref), fim = somaDias(ini, 6);
    $("#calTitulo").textContent = `Semana de ${fmtD(ini).slice(0, 5)} a ${fmtD(fim)}`;
    h = `<div class="semana">`;
    for (let i = 0; i < 7; i++) {
      const d = somaDias(ini, i), es = porDia[d] || [];
      h += `<div class="col-dia ${d === hoje ? "hoje" : ""}" data-dia="${d}"><h4>${DIAS[pISO(d).getDay()]} ${fmtD(d).slice(0, 5)}</h4>${es.map(cardAtv).join("") || `<div class="vazio">—</div>`}</div>`;
    }
    h += "</div>";
  } else {
    const ini = S.ref, fim = somaDias(ini, 29);
    $("#calTitulo").textContent = `Próximos 30 dias a partir de ${fmtD(ini)}`;
    const dias = Object.keys(porDia).filter(d => d >= ini && d <= fim).sort();
    h = `<div class="lista-dia">` + (dias.map(d => `<h4>${DIAS[pISO(d).getDay()]}, ${fmtD(d)}${d === hoje ? " · hoje" : ""}</h4>${porDia[d].map(cardAtv).join("")}`).join("") || `<div class="vazio">Nenhuma atividade neste período.</div>`) + `</div>`;
  }
  $("#cal").innerHTML = h;

  const es = porDia[S.diaSel] || [];
  $("#boxDia").innerHTML = `<h3 class="h3"><span style="text-transform:capitalize">${DIAS[pISO(S.diaSel).getDay()]}, ${fmtD(S.diaSel)}${S.diaSel === hoje ? " · hoje" : ""}</span><span>${es.length || ""}</span></h3>` +
    (es.length ? es.map(cardAtv).join("") : `<div class="vazio">Nenhuma atividade neste dia.</div>`);

  const pend = eventosPendentes(empresas());
  const atr = pend.filter(x => x.atr);
  $("#nAtr").textContent = atr.length || "";
  $("#listaAtr").innerHTML = atr.length ? atr.map(cardAtv).join("") : `<div class="vazio">Nada atrasado.</div>`;
  const sem = empresas().filter(e => { const g = estagio(e); return (g === "Lead" || g === "Oportunidade") && !(e.ultimo && e.ultimo.ret); });
  $("#nSem").textContent = sem.length || "";
  $("#listaSem").innerHTML = sem.length ? sem.map(e => cardAtv({ data: null, tipo: "pend", cat: categoria(e.ultimo?.acao)[0], acao: e.ultimo?.acao || "Definir próximo passo", e, r: e.ultimo || {} })).join("") : `<div class="vazio">Todos com retorno marcado.</div>`;
}
const curto = n => (n || "").replace(/\b(LTDA|S\.?\/?A\.?|EIRELI|ME|EPP|INDUSTRIA E COMERCIO|INDUSTRIA|COMERCIO|DE|DO|DA)\b\.?/gi, " ").replace(/\s+/g, " ").trim() || n;

/* ===========================================================
   ABA 3 — HISTÓRICO (lançamento + tabela)
   =========================================================== */
const CAMPOS = [
  { k: "Data do contato", t: "date" },
  { k: "CNPJ", t: "empresa" },
  { k: "Empresa", t: "text", auto: true },
  { k: "Município / UF", t: "text", auto: true },
  { k: "Responsável pelo lead", t: "sel", op: "equipe" },
  { k: "Registrado por", t: "sel", op: "equipe" },
  { k: "Canal", t: "sel", op: "canal" },
  { k: "Tipo de interação", t: "sel", op: "tipo" },
  { k: "Falou com (nome)", t: "text" },
  { k: "Cargo do interlocutor", t: "sel", op: "cargo" },
  { k: "Papel na decisão", t: "sel", op: "papel" },
  { k: "Resultado do contato", t: "sel", op: "resultado" },
  { k: "Situação do lead após o contato", t: "sel", op: "situacao", rot: "Situação do contato" },
  { k: "Temperatura", t: "sel", op: "temperatura" },
  { k: "Interesse / produto", t: "sel", op: "interesse" },
  { k: "Volume informado (t/mês)", t: "text" },
  { k: "Objeção / motivo de perda", t: "sel", op: "objecao" },
  { k: "Próxima ação", t: "sel", op: "acao" },
  { k: "Data do próximo retorno", t: "date" },
  { k: "Resumo da interação", t: "area", rot: "Descrição", largo: true }
];
function montarForm() {
  $("#formLanc").innerHTML = CAMPOS.map(c => {
    const id = "f_" + NORM(c.k).replace(/[^a-z0-9]+/g, "_");
    const rot = `<label for="${id}">${esc(c.rot || c.k)} <span class="ob">*</span></label>`;
    let ctrl = "";
    if (c.t === "sel") ctrl = `<select id="${id}" data-k="${esc(c.k)}"><option value="">—</option>${LISTAS[c.op].map(o => `<option>${esc(o)}</option>`).join("")}</select>`;
    else if (c.t === "area") ctrl = `<textarea id="${id}" data-k="${esc(c.k)}" rows="2" placeholder="O que aconteceu nesse contato"></textarea>`;
    else if (c.t === "empresa") ctrl = `<input id="${id}" data-k="${esc(c.k)}" list="listaEmp" placeholder="00.000.000/0000-00"><datalist id="listaEmp"></datalist>`;
    else ctrl = `<input type="${c.t}" id="${id}" data-k="${esc(c.k)}">`;
    return `<div class="campo ${c.largo ? "largo" : ""}" data-campo="${esc(c.k)}">${rot}${ctrl}</div>`;
  }).join("");
  $("#listaEmp").innerHTML = [...S.emp.values()].slice(0, 1400).map(e => `<option value="${esc(e.cnpj)}">${esc(e.nome)} — ${esc(e.mun)}/${esc(e.uf)}</option>`).join("");
  $("#f_data_do_contato").value = HOJE();
  $("#formLanc").addEventListener("input", e => {
    if (e.target.dataset.k === "CNPJ") {
      const raiz = e.target.value.slice(0, 10), emp = S.emp.get(raiz);
      if (emp) { $("#f_empresa").value = emp.nome; $("#f_municipio_uf").value = `${emp.mun}/${emp.uf}`; }
    }
    validarForm();
  });
  $("#formLanc").addEventListener("change", validarForm);
  validarForm();
}
function valoresForm() {
  const o = {};
  $$("#formLanc [data-k]").forEach(el => o[el.dataset.k] = el.value.trim());
  return o;
}
function validarForm() {
  const v = valoresForm();
  const faltam = CAMPOS.filter(c => !v[c.k]).map(c => c.rot || c.k);
  $$("#formLanc .campo").forEach(el => el.classList.toggle("falta", !v[el.dataset.campo]));
  $("#btLancar").disabled = faltam.length > 0;
  $("#selFaltam").textContent = faltam.length ? `${faltam.length} campo(s) em aberto` : "pronto para lançar";
  $("#faltando").innerHTML = faltam.length ? `Falta preencher: <b>${faltam.map(esc).join(", ")}</b>` : `Todos os campos preenchidos.`;
  return faltam.length === 0;
}
function lancar() {
  if (!validarForm()) return;
  const v = valoresForm();
  const linha = window.DADOS_CRM.histCols.map(c => v[c] ?? "");
  S.lancamentos.push(linha);
  salvar();
  S.emp = montar(window.DADOS_CRM);
  $$("#formLanc [data-k]").forEach(el => { if (!["Registrado por", "Responsável pelo lead"].includes(el.dataset.k)) el.value = ""; });
  $("#f_data_do_contato").value = HOJE();
  validarForm(); tudo();
}
function renderHist() {
  const q = NORM(S.buscaHist);
  let regs = registros().slice().sort((a, b) => b.data.localeCompare(a.data));
  if (q) regs = regs.filter(r => NORM(r.e.nome + " " + r.e.cnpj + " " + r.e.sit + " " + r.resumo + " " + r.e.mun).includes(q));
  $("#histSub").textContent = `${num(regs.length)} registro(s) · ${S.lancamentos.length} lançado(s) por aqui. ${S.travado ? "Tabela bloqueada para edição." : "Edição liberada — clique na célula para corrigir."}`;
  const cols = ["Data", "Empresa", "Canal", "Tipo", "Falou com", "Resultado", "Situação do contato", "Temp.", "Próxima ação", "Retorno", "Descrição"];
  $("#tabHist").innerHTML = `<thead><tr>${cols.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>` +
    regs.slice(0, 400).map(r => {
      const sit = LISTAS.situacao.includes(r.sit) ? r.sit : (MAPA_SITUACAO[NORM(r.sit)] || "");
      const cls = NORM(sit).replace(/ .*/, "").replace(/[^a-z]/g, "") || "neutro";
      const ed = S.travado ? "" : ` contenteditable="true"`;
      return `<tr data-raiz="${esc(r.e.raiz)}">
        <td${ed}>${fmtD(r.data)}</td><td><b>${esc(curto(r.e.nome))}</b><div class="sub">${esc(r.e.mun)}/${esc(r.e.uf)}</div></td>
        <td${ed}>${esc(r.canal)}</td><td${ed}>${esc(r.tipo)}</td><td${ed}>${esc(r.falou)}</td><td${ed}>${esc(r.res)}</td>
        <td>${sit ? `<span class="pill ${cls}">${esc(sit)}</span>` : "—"}</td>
        <td${ed}>${esc(r.temp)}</td><td${ed}>${esc(r.acao)}</td><td${ed}>${fmtD(r.ret)}</td>
        <td${ed} style="max-width:340px">${esc(r.resumo)}</td></tr>`;
    }).join("") + `</tbody>`;
}

/* ===========================================================
   ABA 4 — LEADS ENVIADOS (arrastar e soltar)
   =========================================================== */
function paraEnviar() {
  const jaEnviados = new Set(S.envios.map(x => x.raiz));
  return empresas().filter(e => {
    if (jaEnviados.has(e.raiz)) return false;
    return ["Qualificado", "Enviado para consultoria", "Enviado para corretagem"].includes(e.sit)
      || (estagio(e) === "Oportunidade");
  });
}
function cardLead(e) {
  return `<div class="card-lead" draggable="true" data-raiz="${esc(e.raiz)}">
    <div class="e">${esc(curto(e.nome))}</div>
    <div class="m">${esc(e.mun)}/${esc(e.uf)} · ${esc(e.resp)}</div>
    <div class="st"><span class="pill ${NORM(e.sit).includes("consultoria") ? "consultoria" : NORM(e.sit).includes("corretagem") ? "corretagem" : "qualificado"}">${esc(e.sit || "Qualificado")}</span>
      ${e.temp ? `<span class="etq ${NORM(e.temp) === "quente" ? "hot" : ""}">${esc(e.temp)}</span>` : ""}</div></div>`;
}
function cardEnviado(x) {
  const atrasado = x.status === "Aguardando retorno" && x.retornoEm && x.retornoEm < HOJE();
  const cls = x.status === "Validado" || x.status === "Fechado" ? "ok" : x.status === "Recusado" ? "no" : atrasado ? "atr" : "";
  return `<div class="card-lead ${cls}" draggable="true" data-raiz="${esc(x.raiz)}" data-env="1">
    <div class="e">${esc(curto(x.nome))}</div>
    <div class="m">enviado ${fmtD(x.enviadoEm)}${x.retornoEm ? ` · retorno ${fmtD(x.retornoEm)}` : ""}</div>
    <div class="st">${selo(x.status)}${atrasado ? `<span class="etq atr">⚠ retorno vencido</span>` : ""}</div></div>`;
}
function renderEnvio() {
  const fila = paraEnviar();
  $("#nFila").textContent = `${fila.length} lead(s)`;
  $("#fila-envio").innerHTML = fila.length ? fila.map(cardLead).join("") : `<div class="vazio">Nenhum lead qualificado na fila. Marque a situação do contato como <b>Qualificado</b> na aba Histórico.</div>`;
  for (const destino of ["corretagem", "consultoria"]) {
    $("#pes-" + destino).innerHTML = S.pessoas[destino].map(p => {
      const cards = S.envios.filter(x => x.destino === destino && x.pessoa === p);
      return `<div class="pessoa">
        <div class="ph"><span class="nm">${esc(p)}</span><span class="qt">${cards.length}</span></div>
        <div class="dropzona" data-destino="${destino}" data-pessoa="${esc(p)}">${cards.map(cardEnviado).join("") || `<div class="vazio" style="font-size:11.5px">Arraste um lead para cá</div>`}</div>
      </div>`;
    }).join("");
  }
  const envs = S.envios.slice().sort((a, b) => (b.enviadoEm || "").localeCompare(a.enviadoEm || ""));
  $("#tabEnvios").innerHTML = envs.length ? `<thead><tr><th>Empresa</th><th>Cidade</th><th>Destino</th><th>Quem recebeu</th><th>Enviado em</th><th>Retorno previsto</th><th>Situação</th><th>Observação</th></tr></thead><tbody>` +
    envs.map(x => `<tr data-env-raiz="${esc(x.raiz)}" style="cursor:pointer">
      <td><b>${esc(curto(x.nome))}</b></td><td>${esc(x.mun)}/${esc(x.uf)}</td>
      <td><span class="pill ${x.destino}">${esc(x.destino)}</span></td><td>${esc(x.pessoa)}</td>
      <td>${fmtD(x.enviadoEm)}</td><td>${fmtD(x.retornoEm) || "—"}</td><td>${selo(x.status)}</td>
      <td>${esc(x.motivo || x.obs || "")}</td></tr>`).join("") + `</tbody>`
    : `<tbody><tr><td class="vazio">Nada enviado ainda.</td></tr></tbody>`;
}
function arrastarSoltar() {
  let atual = null;
  document.addEventListener("dragstart", e => {
    const c = e.target.closest(".card-lead"); if (!c) return;
    atual = c.dataset.raiz; c.classList.add("arrastando");
    e.dataTransfer.effectAllowed = "move";
    try { e.dataTransfer.setData("text/plain", atual); } catch { }
  });
  document.addEventListener("dragend", e => { $$(".card-lead").forEach(c => c.classList.remove("arrastando")); $$(".dropzona").forEach(z => z.classList.remove("sobre")); });
  document.addEventListener("dragover", e => {
    const z = e.target.closest(".dropzona[data-pessoa]"); if (!z) return;
    e.preventDefault(); z.classList.add("sobre");
  });
  document.addEventListener("dragleave", e => { const z = e.target.closest(".dropzona"); if (z) z.classList.remove("sobre"); });
  document.addEventListener("drop", e => {
    const z = e.target.closest(".dropzona[data-pessoa]"); if (!z) return;
    e.preventDefault(); z.classList.remove("sobre");
    const raiz = atual || e.dataTransfer.getData("text/plain"); if (!raiz) return;
    abrirEnvio(raiz, z.dataset.destino, z.dataset.pessoa);
  });
}
function abrirEnvio(raiz, destino, pessoa) {
  const e = S.emp.get(raiz); if (!e) return;
  const atual = S.envios.find(x => x.raiz === raiz) || {};
  $("#envNome").textContent = e.nome;
  $("#envSub").textContent = `${e.mun}/${e.uf} · ${destino} → ${pessoa}`;
  $("#envBd").innerHTML = `
    <div class="form-grid">
      <div class="campo"><label>Enviado em</label><input type="date" id="e_env" value="${atual.enviadoEm || HOJE()}"></div>
      <div class="campo"><label>Retorno combinado</label><input type="date" id="e_ret" value="${atual.retornoEm || somaDias(HOJE(), 7)}"></div>
      <div class="campo"><label>Situação do envio</label><select id="e_st">${["Aguardando retorno", "Validado", "Recusado", "Fechado"].map(s => `<option ${atual.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
      <div class="campo"><label>Motivo / parecer de quem recebeu</label><input type="text" id="e_mot" value="${esc(atual.motivo || "")}" placeholder="ex.: perfil adequado, volume compatível"></div>
      <div class="campo largo"><label>Observação</label><textarea id="e_obs" rows="2">${esc(atual.obs || "")}</textarea></div>
    </div>
    <div class="form-rodape">
      ${atual.raiz ? `<button class="bt" id="e_rem">Devolver para a fila</button>` : `<span class="faltando">O lead sai da fila e passa a contar como oportunidade levantada.</span>`}
      <button class="bt prim" id="e_ok">Confirmar envio</button>
    </div>`;
  $("#dlgEnvio").showModal();
  $("#e_ok").onclick = () => {
    const reg = {
      raiz, cnpj: e.cnpj, nome: e.nome, mun: e.mun, uf: e.uf, resp: e.resp, destino, pessoa,
      enviadoEm: $("#e_env").value || HOJE(), retornoEm: $("#e_ret").value || "",
      status: $("#e_st").value, motivo: $("#e_mot").value.trim(), obs: $("#e_obs").value.trim()
    };
    const i = S.envios.findIndex(x => x.raiz === raiz);
    if (i >= 0) S.envios[i] = reg; else S.envios.push(reg);
    salvar(); $("#dlgEnvio").close(); tudo();
  };
  if ($("#e_rem")) $("#e_rem").onclick = () => { S.envios = S.envios.filter(x => x.raiz !== raiz); salvar(); $("#dlgEnvio").close(); tudo(); };
}

/* ---------- ficha da empresa ---------- */
function abrirEmpresa(e) {
  if (!e) return;
  $("#empNome").textContent = e.nome;
  $("#empSub").textContent = `${e.cnpj} · ${e.mun}/${e.uf}`;
  const u = e.ultimo || {}, env = S.envios.find(x => x.raiz === e.raiz);
  const li = (t, v) => v ? `<dt>${t}</dt><dd>${v}</dd>` : "";
  let h = `<dl class="info">` +
    li("Estágio no funil", `<span class="pill ${NORM(estagio(e) || "").replace(/[^a-z]/g, "") || "neutro"}">${esc(estagio(e) === "fora" ? "Fora do funil" : estagio(e) || "Não contatada")}</span>`) +
    li("Situação do contato", esc(e.sit)) + li("Responsável", esc(e.resp)) + li("Temperatura", esc(e.temp)) +
    li("Produtos (MAPA)", esc(e.fab)) + li("Potencial / prioridade", esc([e.pot, e.prio].filter(Boolean).join(" · "))) +
    li("Próxima ação", esc(u.acao) + (u.ret ? ` em <b>${fmtD(u.ret)}</b>${u.ret < HOJE() ? ` <span class="etq atr">⚠ atrasado</span>` : ""}` : "")) +
    li("Contato principal", esc([e.contato, e.cargo].filter(Boolean).join(" – ")) || (u.falou ? esc(u.falou) : "")) +
    li("Telefone", esc(e.telContato || e.tel)) + li("Endereço", esc(e.end)) +
    li("Envio", env ? `${esc(env.destino)} → ${esc(env.pessoa)} · ${selo(env.status)}` : "") +
    li("Unidades", e.unidades.length > 1 ? esc(e.unidades.map(x => x.mun + "/" + x.uf).join(", ")) : "") + `</dl>`;
  h += `<h3 style="margin-bottom:8px">Histórico (${e.hist.length})</h3>`;
  h += e.hist.length ? `<div class="tl">` + (e.histOrd || []).map(r => `<div class="it">
      <div class="d">${r.data ? fmtD(r.data) : "<b>sem data</b>"} · ${esc([r.canal, r.tipo, r.reg && "por " + r.reg].filter(Boolean).join(" · "))}</div>
      <div><b>${esc(r.res || r.sit || "Registro")}</b>${r.falou ? " – falou com " + esc(r.falou) : ""}</div>
      ${r.resumo ? `<div>${esc(r.resumo)}</div>` : ""}
      ${r.acao || r.ret ? `<div class="sub">Próximo: ${esc(r.acao)}${r.ret ? " em " + fmtD(r.ret) : ""}</div>` : ""}</div>`).join("") + `</div>`
    : `<div class="vazio">Nenhuma interação registrada.</div>`;
  $("#empBd").innerHTML = h;
  $("#dlgEmp").showModal();
}

/* ===========================================================
   CONTROLES E INICIALIZAÇÃO
   =========================================================== */
function seg(sel, chave, extra) {
  const el = $(sel); if (!el) return;
  const marca = () => el.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === S[chave]));
  marca();
  el.addEventListener("click", ev => {
    const b = ev.target.closest("button"); if (!b) return;
    S[chave] = b.dataset.v; marca(); extra && extra(); tudo();
  });
}
function tudo() {
  if (S.aba === "geral") renderGeral();
  if (S.aba === "acao") renderAcao();
  if (S.aba === "hist") renderHist();
  if (S.aba === "envio") renderEnvio();
}
function trocarAba(a) {
  S.aba = a;
  $$("#abas button").forEach(b => b.classList.toggle("on", b.dataset.aba === a));
  $$(".pg").forEach(p => p.classList.toggle("oculto", p.id !== "pg-" + a));
  tudo();
  if (a === "acao" && mapa) setTimeout(() => mapa.invalidateSize(), 80);
}

function ligarControles() {
  $("#abas").addEventListener("click", e => { const b = e.target.closest("button"); if (b) trocarAba(b.dataset.aba); });
  seg("#fAtiv", "ativ"); seg("#fPeriodo", "periodo"); seg("#fOport", "oport");
  seg("#fResp", "resp", () => salvar());
  seg("#fFila", "fila");
  seg("#fVista", "vista", () => store.set("vista", S.vista));
  $("#dataRef").value = S.dataRef;
  $("#dataRef").addEventListener("change", e => { S.dataRef = e.target.value || HOJE(); _cacheData = null; tudo(); });

  $("#fMapa").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    S.mapaFiltro = b.dataset.v;
    $$("#fMapa button").forEach(x => x.classList.toggle("on", x === b));
    desenharMapa();
  });
  $("#fFeitos").addEventListener("change", e => { S.feitos = e.target.checked; renderCal(); });
  const mover = n => {
    const d = pISO(S.ref);
    if (S.vista === "mes") { d.setDate(1); d.setMonth(d.getMonth() + n); }
    else d.setDate(d.getDate() + (S.vista === "semana" ? 7 : 30) * n);
    S.ref = dISO(d); renderCal();
  };
  $("#calPrev").onclick = () => mover(-1);
  $("#calNext").onclick = () => mover(1);
  $("#calHoje").onclick = () => { S.ref = HOJE(); S.diaSel = HOJE(); renderCal(); };

  $("#btEditarMetas").onclick = () => {
    const a = prompt("Meta ANUAL de oportunidades geradas:", S.metas.anual); if (a === null) return;
    const m = prompt("Meta MENSAL de oportunidades geradas:", S.metas.mensal); if (m === null) return;
    const c = prompt("Meta mensal de empresas contatadas:", S.metas.contatosMes); if (c === null) return;
    S.metas = { anual: +a || 0, mensal: +m || 0, contatosMes: +c || 0 }; salvar(); renderGeral();
  };
  $("#btEditarAgenda").onclick = () => {
    S.agenda = S.agenda.map(a => { const v = prompt(`Meta diária — ${a.nm}:`, a.meta); return { ...a, meta: v === null ? a.meta : (+v || 0) }; });
    salvar(); renderAcao();
  };
  $("#metasAgenda").addEventListener("click", e => {
    const b = e.target.closest("[data-ag]"); if (!b) return;
    const i = +b.dataset.i; S.agenda[i].feito = Math.max(0, S.agenda[i].feito + (b.dataset.ag === "+" ? 1 : -1));
    salvar(); renderAcao();
  });
  $("#metasAgenda").addEventListener("change", e => {
    const el = e.target.closest("[data-agv]"); if (!el) return;
    S.agenda[+el.dataset.agv].feito = Math.max(0, +el.value || 0); salvar(); renderAcao();
  });

  $("#btLancar").onclick = lancar;
  $("#btTrava").onclick = () => {
    S.travado = !S.travado;
    $("#btTrava").setAttribute("aria-pressed", String(!S.travado));
    $("#btTrava").textContent = S.travado ? "🔒 Histórico bloqueado" : "✏️ Histórico editável";
    renderHist();
  };
  let tb; $("#buscaHist").addEventListener("input", e => { clearTimeout(tb); tb = setTimeout(() => { S.buscaHist = e.target.value; renderHist(); }, 200); });

  document.addEventListener("click", e => {
    if (e.target.closest("[data-add]")) {
      const d = e.target.closest("[data-add]").dataset.add;
      const nome = prompt(`Nome da pessoa em ${d}:`); if (!nome) return;
      S.pessoas[d].push(nome.trim()); salvar(); renderEnvio(); return;
    }
    const f = e.target.closest("[data-fecha]"); if (f) { f.closest("dialog").close(); return; }
    const te = e.target.closest("[data-env-raiz]");
    if (te) { const x = S.envios.find(v => v.raiz === te.dataset.envRaiz); if (x) abrirEnvio(x.raiz, x.destino, x.pessoa); return; }
    const ce = e.target.closest(".card-lead[data-env]");
    if (ce) { const x = S.envios.find(v => v.raiz === ce.dataset.raiz); if (x) abrirEnvio(x.raiz, x.destino, x.pessoa); return; }
    const c = e.target.closest("[data-raiz]");
    if (c && !c.closest("#pg-envio")) { const d = c.closest("dialog"); if (d) d.close(); abrirEmpresa(S.emp.get(c.dataset.raiz)); return; }
    const dia = e.target.closest("[data-dia]");
    if (dia) { S.diaSel = dia.dataset.dia; renderCal(); }
  });
  $$("dialog").forEach(d => d.addEventListener("click", e => { if (e.target === d) d.close(); }));

  $("#btPlanilha").onclick = () => $("#arquivo").click();
  $("#btReiniciar").onclick = () => {
    if (!confirm("Apagar tudo o que foi criado nesta demonstração (envios, metas e lançamentos) e voltar ao estado inicial?")) return;
    ["envios", "lancamentos", "metas", "agenda", "pessoas", "semeado", "resp", "vista"].forEach(k => localStorage.removeItem("crmGerminare." + k));
    location.reload();
  };
  $("#arquivo").addEventListener("change", async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const wb = XLSX.read(await f.arrayBuffer(), { type: "array" });
      window.DADOS_CRM = daPlanilha(wb);
      S.emp = montar(window.DADOS_CRM);
      $("#fonteTxt").textContent = `${f.name} · ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
      montarForm(); tudo();
    } catch (err) { alert("Não consegui ler a planilha: " + err.message); }
    e.target.value = "";
  });
  document.addEventListener("dragover", e => { if (!e.target.closest(".dropzona")) e.preventDefault(); });
  document.addEventListener("drop", async e => {
    if (e.target.closest(".dropzona")) return;
    e.preventDefault();
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (f && /\.xlsx?|\.xlsm$/i.test(f.name)) { $("#arquivo").files = e.dataTransfer.files; $("#arquivo").dispatchEvent(new Event("change")); }
  });
  arrastarSoltar();
}

/* lê uma planilha nova no mesmo formato do CRM atual */
function daPlanilha(wb) {
  const acha = t => wb.SheetNames.find(n => NORM(n).includes(t));
  const aL = acha("leads"), aH = acha("histor");
  if (!aL || !aH) throw new Error("preciso das abas 'Leads prospecção' e 'Histórico'.");
  const tabela = n => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: "", blankrows: false });
  const L = tabela(aL), H = tabela(aH);
  const dt = v => { const m = String(v || "").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`; const i = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return i ? i[0] : ""; };
  const leadCols = window.DADOS_CRM.leadCols, histCols = window.DADOS_CRM.histCols;
  const map = (rows, cols) => {
    const idx = {}; rows[0].forEach((c, i) => idx[String(c).trim()] = i);
    return rows.slice(1).map(r => cols.map(c => {
      const v = idx[c] != null ? r[idx[c]] : "";
      return /Data|contato$|retorno/i.test(c) && String(v).match(/\d/) ? (dt(v) || v) : v;
    }));
  };
  return { leadCols, leads: map(L, leadCols), histCols, hist: map(H, histCols) };
}


/* semeia a demonstração: alguns leads já enviados, para os blocos não abrirem zerados */
function semearDemo() {
  if (store.get("semeado", false) || S.envios.length) return;
  const cand = [...S.emp.values()].filter(e => e.contatada && estagio(e) === "Lead").slice(0, 3);
  const modelos = [
    { destino: "corretagem", pessoa: "Thaís", dias: -12, status: "Validado", motivo: "Perfil adequado, volume compatível." },
    { destino: "consultoria", pessoa: "Conrado", dias: -6, status: "Aguardando retorno", motivo: "" },
    { destino: "corretagem", pessoa: "Daiane", dias: -20, status: "Recusado", motivo: "Compra centralizada em outra unidade." }
  ];
  cand.forEach((e, i) => {
    const m = modelos[i]; if (!m) return;
    S.envios.push({
      raiz: e.raiz, cnpj: e.cnpj, nome: e.nome, mun: e.mun, uf: e.uf, resp: e.resp,
      destino: m.destino, pessoa: m.pessoa, enviadoEm: somaDias(HOJE(), m.dias),
      retornoEm: somaDias(HOJE(), m.dias + 10), status: m.status, motivo: m.motivo, obs: ""
    });
  });
  store.set("semeado", true); salvar();
}

/* ---------- start ---------- */
(function start() {
  S.emp = montar(window.DADOS_CRM);
  $("#fonteTxt").textContent = `Demonstração · dados fictícios · ${num(S.emp.size)} empresas`;
  semearDemo();
  ligarControles();
  montarForm();
  trocarAba("geral");
})();
