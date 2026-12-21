"use strict";
const el = id => document.getElementById(id);
let captures = [null, null];
const versions = [0, 0];
const pending = [false, false];
const groups = [
  ["Duração por requisição", ["Abaixo de 100 ms", "100 a <500 ms", "500 a <2.000 ms", "2.000 ms ou mais", "Sem medição"], r => r.latency],
  ["Resposta HTTP", ["1xx", "2xx", "3xx", "4xx", "5xx", "Desconhecido"], r => Object.values(r.status)]
];
let bulletin = "";
const exampleCaptures = [[80,240,275,850,2300,2600],[70,180,260,380,610,750]].map((times, index) =>
    summarize({log:{entries:times.map((time,i) => ({time,request:{},response:{status:i===5 && index===0 ? 503 : 200}}))}}));

// Only aggregate rates reach the chart. Never keep the original HAR for display.
function drawRates(a,b) {
  const demo = !a && !b || exampleCaptures.includes(a) && exampleCaptures.includes(b);
  const metrics = (a || b ? [a,b] : exampleCaptures).map(item => item ? quality(item) : null);
  el("graph-title").textContent = !a && b ? "Captura B · aguardando A" :
    demo ? "Exemplo · 6 requisições" : b ? "Comparação atual" : "Captura A";
  const chart = el("graph-bars");
  chart.replaceChildren();
  for (const [key,label] of [["slow","2 s ou mais"],["failed","HTTP 4xx e 5xx"]]) {
    const heading = document.createElement("div");
    heading.textContent = label;
    chart.append(heading);
    metrics.forEach((metric,index) => {
      const row = document.createElement("div");
      row.className = "rate-line";
      const amount = metric?.[key].percent ?? null;
      const track = document.createElement("span");
      const bar = document.createElement("i");
      bar.style.width = (amount ?? 0) + "%";
      track.append(bar);
      const value = document.createElement("strong");
      value.textContent = displayPercent(amount);
      row.append(index ? "B" : "A",track,value);
      chart.append(row);
    });
  }
}
function cell(row, tag, text, scope) {
  const item = document.createElement(tag);
  if (scope) item.scope = scope;
  item.textContent = text;
  row.append(item);
}
function displayPercent(value) {
  return value === null ? "—" : new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits:1, maximumFractionDigits:1
  }).format(value) + "%";
}
function displayDelta(first,second){
  if(first===null||second===null)return "—";
  const amount=second-first;
  return (amount>0?"+":"") + new Intl.NumberFormat("pt-BR",{
    minimumFractionDigits:1,maximumFractionDigits:1
  }).format(amount) + " p.p.";
}
function renderQuality(a,b,lines){
  const first=quality(a),second=b?quality(b):null;
  const title="Taxas de ocorrências sobre o total de requisições";
  lines.push("",title);
  for(const [label,key] of [
    ["Respostas HTTP 4xx e 5xx","failed"],
    ["Duração de 2.000 ms ou mais","slow"]
  ]){
    const card=document.createElement("article");card.className="quality-card";
    const heading=document.createElement("h3");heading.textContent=label;card.append(heading);
    const pieces=[];
    for(const [name,metric] of [["A",first[key]],["B",second?.[key]]]){
      if(!metric)continue;
      const row=document.createElement("div");row.className="quality-row";
      const info=document.createElement("span");
      info.textContent=name+" · "+displayPercent(metric.percent)+" ("+metric.count+"/"+metric.total+")";
      row.append(info);
      const track=document.createElement("div");track.className="quality-track";
      track.setAttribute("aria-hidden","true");
      const fill=document.createElement("i");
      fill.style.width=(metric.percent===null?0:metric.percent)+"%";
      track.append(fill);row.append(track);card.append(row);
      pieces.push(info.textContent);
    }
    if(second){
      const delta=document.createElement("small");delta.className="quality-delta";
      delta.textContent="Variação B−A: "+displayDelta(first[key].percent,second[key].percent);
      card.append(delta);pieces.push(delta.textContent);
    }
    lines.push([label,...pieces].join(" | "));
    el("quality").append(card);
  }
}
function render() {
  const [a, b] = captures;
  drawRates(a,b);
  el("report").hidden = !a;
  el("clear").hidden = !a && !b && !pending.some(Boolean);
  el("tables").replaceChildren();
  el("quality").replaceChildren();
  bulletin = "";
  el("bulletin-text").value = "";
  el("copy-state").textContent = "";
  el("swap").disabled = !a || !b || pending.some(Boolean);
  el("copy").disabled = el("download").disabled = pending.some(Boolean);
  if (!a) return;
  const count = n => n + (n === 1 ? " requisição" : " requisições");
  const summary = "A · " + count(a.requests) + (b ? "   /   B · " + count(b.requests) : "");
  el("summary").textContent = summary;
  const lines = ["Rastro Curto", summary];
  renderQuality(a,b,lines);
  for (const [title, labels, values] of groups) {
    const first = values(a), second = b && values(b);
    const table = document.createElement("table");
    table.createCaption().textContent = title;
    const head = table.createTHead().insertRow();
    const columns = b ? ["Faixa", "A", "B", "Δ B−A"] : ["Faixa", "A"];
    columns.forEach(c => cell(head, "th", c, "col"));
    lines.push("", title, columns.join(" | "));
    const body = table.createTBody();
    labels.forEach((label, i) => {
      const row = body.insertRow();
      const counts = [first[i]];
      if (b) counts.push(second[i], second[i] - first[i]);
      cell(row, "th", label, "row");
      counts.forEach(v => cell(row, "td", v));
      lines.push([label, ...counts].join(" | "));
    });
    const card = document.createElement("div");
    card.className = "card";
    card.append(table);
    el("tables").append(card);
  }
  bulletin = lines.join("\n") + "\n";
  el("bulletin-text").value = bulletin;
}
function reset() {
  el("bulletin-preview").open = false;
  captures = [null, null];
  ["a", "b"].forEach((id,i) => { versions[i]++; pending[i] = false; el(id).value = ""; });
  render();
}
["a", "b"].forEach((id, i) => {
  el(id).addEventListener("change", async event => {
    const file = event.target.files[0];
    const version = ++versions[i];
    captures[i] = null;
    pending[i] = Boolean(file);
    render();
    if (!file) { el("message").textContent = "Seleção removida."; return; }
    el("message").textContent = "Lendo captura " + id.toUpperCase() + "…";
    try {
      if (file.size > 12 * 1024 * 1024) throw Error("Use uma captura de até 12 MiB.");
      const raw = await file.text();
      if (version !== versions[i]) return;
      let har;
      try { har = JSON.parse(raw.replace(/^\uFEFF/, "")); }
      catch { throw Error("O arquivo não é JSON válido."); }
      captures[i] = summarize(har);
      el("message").textContent = captures[0] ? "Boletim atualizado." : "B está pronta. Selecione A para comparar.";
    } catch (error) {
      if (version !== versions[i]) return;
      el("message").textContent = error.message;
    }
    pending[i] = false;
    event.target.value = "";
    render();
  });
});
el("demo").onclick = () => {
  reset();
  captures = exampleCaptures.slice();
  render();
  el("message").textContent = "Exemplo fictício carregado. Compare as duas colunas do boletim.";
  el("mesa").focus();
};
el("clear").onclick = () => { reset(); el("message").textContent = "Sessão limpa."; el("a").focus(); };
el("download").onclick = () => {
  const url = URL.createObjectURL(new Blob([bulletin], {type:"text/plain;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = "rastro-curto.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const theme = el("theme");
try {
  const saved = localStorage.getItem("rastro-curto.tema");
  if (["light","dark"].includes(saved)) theme.value = saved;
} catch {}
document.documentElement.dataset.theme = theme.value;
theme.onchange = () => {
  document.documentElement.dataset.theme = theme.value;
  try { localStorage.setItem("rastro-curto.tema", theme.value); } catch {}
};

el("swap").onclick = () => {
  if (pending.some(Boolean) || !captures.every(Boolean)) return;
  captures.reverse();
  render();
  el("message").textContent = "Capturas invertidas. As variações usam a nova ordem B menos A.";
};
el("copy").onclick = async () => {
  const text = bulletin;
  if (!text || pending.some(Boolean)) return;
  try {
    await navigator.clipboard.writeText(text);
    if (text === bulletin) el("copy-state").textContent = "Boletim copiado.";
  } catch {
    if (text !== bulletin) return;
    el("bulletin-preview").open = true;
    el("bulletin-text").focus();
    el("bulletin-text").select();
    el("copy-state").textContent = "Texto selecionado. Use a opção Copiar do dispositivo.";
  }
};

drawRates(null,null);
