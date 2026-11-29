// Modulet Kalender: en måned med episoder, reels og hvornår næste gæst skal gøres klar. Macen bygger snapshottet
// (src/kalender.py: til_mobil) ved hvert push og når du trækker ned (opgaven kalender/hent). Telefonen tegner måneden.

const stil = document.createElement("style");
stil.textContent = `
.kal-st{display:flex;gap:8px;overflow-x:auto;margin:0 -16px 14px;padding:0 16px;scrollbar-width:none}
.kal-st::-webkit-scrollbar{display:none}
.kal-s{flex:0 0 72%;max-width:260px;background:var(--kort);border:1px solid var(--kant);border-radius:20px;padding:13px 15px}
.kal-s .l{font:600 10.5px/1 var(--sans);letter-spacing:.14em;text-transform:uppercase;color:var(--svag)}
.kal-s .v{font:400 22px/1.15 var(--serif);margin-top:7px}
.kal-s .u{font-size:12.5px;color:var(--svag);margin-top:4px}
.kal-s.adv .v{color:var(--roed)} .kal-s.ok .v{color:var(--lime)}
.kal-hoved{display:flex;align-items:center;justify-content:space-between;margin:2px 2px 10px}
.kal-hoved h3{font:400 28px/1 var(--serif);margin:0;text-transform:capitalize}
.kal-hoved button{background:var(--kort2);border:0;color:var(--tekst);width:38px;height:38px;border-radius:50%;font-size:18px}
.kal-g{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}
.kal-uh{font:600 10px var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--svagere);text-align:center;padding-bottom:4px}
.kal-d{position:relative;aspect-ratio:1/1.18;border-radius:12px;background:var(--kort);padding:5px 4px 8px;display:flex;flex-direction:column;align-items:center;gap:4px;overflow:hidden}
.kal-d.anden{opacity:.35}.kal-d.fortid{opacity:.55}
.kal-d.valgt{outline:1.5px solid var(--tekst)}
.kal-d .n{font:600 13px/1 var(--sans)}
.kal-d.idag .n{background:var(--lime);color:#101614;border-radius:999px;padding:3px 6px;margin-top:-2px}
.kal-pr{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;max-width:100%}
.kal-pr i{width:7px;height:7px;border-radius:50%;display:block}
.kal-pr i.skoen{background:transparent!important;border:1.5px dashed var(--f)}
.kal-pr i.live.skoen{line-height:17px}
.kal-pr i.live{width:20px;height:20px;border-radius:50%;font:12px/20px var(--sans);text-align:center;font-style:normal}
.kal-pr i.live.skoen{color:var(--tekst)}
.kal-pr i.klar{background:var(--lime);width:20px;height:20px;border-radius:50%;font:800 12px/20px var(--sans);text-align:center;color:#101614;font-style:normal}
.kal-pr i.opt{background:var(--sand)}
.kal-b{position:absolute;left:0;right:0;bottom:0;height:5px}
.kal-b.skoen{background:repeating-linear-gradient(135deg,var(--f) 0 4px,transparent 4px 7px)!important}
.kal-dag{margin-top:14px}
.kal-dag h4{font:600 11px/1 var(--sans);letter-spacing:.14em;text-transform:uppercase;color:var(--svag);margin:0 2px 8px}
.kal-r{display:flex;align-items:center;gap:10px;padding:11px 13px;border-radius:16px;background:var(--kort);margin-bottom:6px;font-size:15px}
.kal-r .p{width:10px;height:10px;border-radius:50%;flex:none}
.kal-r .p.skoen{background:transparent!important;border:2px dashed var(--f)}
.kal-r .t{font-weight:700;font-variant-numeric:tabular-nums;min-width:44px}
.kal-r .s{color:var(--svag);font-size:13px;margin-left:auto}
.kal-leg{display:flex;flex-direction:column;gap:6px;margin-top:14px;font-size:13px;color:var(--svag)}
.kal-leg span{display:flex;align-items:center;gap:8px}
.kal-leg i{width:16px;height:6px;border-radius:3px}
.kal-leg i.skoen{background:repeating-linear-gradient(135deg,var(--f) 0 4px,transparent 4px 7px)!important}
#faner:empty{display:none}
`;

const MDR = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
const DAGE = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];
const nk = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const lokal = (s) => (s.length === 10 ? new Date(`${s}T12:00`) : new Date(s));
const fornavn = (n) => (n || "").split(" ")[0];
const kort = (d) => `${d.getDate()}. ${MDR[d.getMonth()].slice(0, 3)}.`;

export async function mount(ctx) {
  const { esc, klok } = ctx;
  document.head.appendChild(stil);
  let snap = ctx.gemtSnapshot();
  const nu = new Date();
  let aar = nu.getFullYear(), md = nu.getMonth();
  let valgt = nk(nu);

  function perDag(d) {
    const dag = {}, band = {};
    const til = (k) => (dag[k] ||= []);
    for (const g of d.gaester || []) {
      const live = lokal(g.live), slut = lokal(g.slut);
      til(nk(live)).push({ type: "live", g, tid: live });
      for (const r of g.reels) til(nk(lokal(r))).push({ type: "reel", g, tid: lokal(r) });
      if (g.klar) til(g.klar).unshift({ type: "klar", g });
      for (let x = new Date(live.getFullYear(), live.getMonth(), live.getDate()); x <= slut; x.setDate(x.getDate() + 1)) band[nk(x)] ||= g;
    }
    for (const o of d.optagelser || []) til(o.dato).push({ type: "opt", navn: o.navn });
    return { dag, band };
  }

  function tegn() {
    const d = snap?.data;
    if (!d) {
      ctx.indhold.innerHTML = `<div class="sektion">Kalender</div><div class="kort svag" style="font-size:14px">Træk ned for at hente fra Macen.</div>`;
      return;
    }
    const { dag, band } = perDag(d);
    const idag = nk(new Date());
    const foerste = new Date(aar, md, 1);
    const start = new Date(aar, md, 1 - ((foerste.getDay() + 6) % 7));
    let celler = ["Man", "Tir", "Ons", "Tor", "Fre", "Lør", "Søn"].map((u) => `<div class="kal-uh">${u}</div>`).join("");
    const uger = Math.ceil(((foerste.getDay() + 6) % 7 + new Date(aar, md + 1, 0).getDate()) / 7);
    for (let i = 0; i < uger * 7; i++) {
      const x = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), k = nk(x);
      const kl = ["kal-d", x.getMonth() !== md && "anden", k < idag && "fortid", k === idag && "idag", k === valgt && "valgt"].filter(Boolean);
      const prik = (dag[k] || []).map((e) => {
        if (e.type === "live") return `<i class="live ${e.g.skoen ? "skoen" : ""}" style="--f:${e.g.farve};background:${e.g.farve}">🎧</i>`;
        if (e.type === "klar") return `<i class="klar">✦</i>`;
        if (e.type === "opt") return `<i class="opt"></i>`;
        return `<i class="${e.g.skoen ? "skoen" : ""}" style="--f:${e.g.farve};background:${e.g.farve}"></i>`;
      }).join("");
      const g = band[k];
      const b = g ? `<div class="kal-b ${g.skoen ? "skoen" : ""}" style="--f:${g.farve};background:${g.farve}"></div>` : "";
      celler += `<div class="${kl.join(" ")}" data-k="${k}"><span class="n">${x.getDate()}</span><div class="kal-pr">${prik}</div>${b}</div>`;
    }
    const v = lokal(valgt);
    const rk = (dag[valgt] || []).map((e) => {
      if (e.type === "klar") return `<div class="kal-r"><span class="p" style="background:var(--lime)"></span><b>Gør ${esc(fornavn(e.g.navn))} klar</b><span class="s">live ${kort(lokal(e.g.live))}</span></div>`;
      if (e.type === "opt") return `<div class="kal-r"><span class="p" style="background:var(--sand)"></span>🎙 Optagelse med ${esc(e.navn)}</div>`;
      const sk = e.g.skoen ? "skoen" : "";
      const tid = e.g.skoen ? "" : `<span class="t">${e.tid.toLocaleTimeString("da-DK", { hour: "2-digit", minute: "2-digit" })}</span>`;
      const hvad = e.type === "live" ? `🎧 <b>${esc(e.g.navn)}</b> går live` : `Reel · ${esc(fornavn(e.g.navn))}`;
      return `<div class="kal-r"><span class="p ${sk}" style="--f:${e.g.farve};background:${e.g.farve}"></span>${tid}${hvad}${e.g.skoen ? `<span class="s">skøn</span>` : ""}</div>`;
    }).join("") || `<div class="kal-r svag" style="font-size:14px">Intet denne dag.</div>`;
    const mStart = new Date(aar, md, 1), mSlut = new Date(aar, md + 1, 0, 23, 59);
    const leg = (d.gaester || []).filter((g) => lokal(g.slut) >= mStart && lokal(g.live) <= mSlut).map((g) =>
      `<span><i class="${g.skoen ? "skoen" : ""}" style="--f:${g.farve};background:${g.farve}"></i>${esc(g.navn)} · ${kort(lokal(g.live))} – ${kort(lokal(g.slut))}${g.skoen ? " (skøn)" : ""}</span>`).join("");
    ctx.indhold.innerHTML = `<div class="sektion">Kalender</div>
      <div class="kal-st">${(d.status || []).map((s) => `<div class="kal-s ${s.k}"><div class="l">${s.l}</div><div class="v">${s.v}</div><div class="u">${s.u}</div></div>`).join("")}</div>
      <div class="kal-hoved"><button data-m="-1">‹</button><h3>${MDR[md]} ${aar}</h3><button data-m="1">›</button></div>
      <div class="kal-g">${celler}</div>
      <div class="kal-dag"><h4>${k0(v)}</h4>${rk}</div>
      <div class="kal-leg">${leg}</div>
      <div class="svag" style="font-size:12px;margin-top:12px">Stiplet = skøn: ét reel hver ${d.afstand}. dag. Gør klar = ${d.klar_dage} dage før live. Opdateret ${esc(klok(snap.laget))}</div>`;
    ctx.indhold.querySelectorAll("[data-m]").forEach((b) => b.onclick = () => {
      md += +b.dataset.m;
      if (md < 0) { md = 11; aar--; } else if (md > 11) { md = 0; aar++; }
      tegn();
    });
    ctx.indhold.querySelectorAll(".kal-d").forEach((el) => el.onclick = () => { valgt = el.dataset.k; tegn(); });
  }
  const k0 = (d) => (nk(d) === nk(new Date()) ? "I dag" : `${DAGE[d.getDay()]} ${d.getDate()}. ${MDR[d.getMonth()]}`);

  async function hentNu() {
    ctx.toast("Henter fra Macen …");
    const r = await ctx.opgave("hent", {});
    if (r.status === "fejl") ctx.toast(`Fejl: ${r.besked || ""}`);
    snap = await ctx.snapshot(); tegn();
  }
  tegn();
  snap = await ctx.snapshot(); tegn();
  ctx.paaTraek(hentNu);
  return { synlig: async () => { snap = await ctx.snapshot().catch(() => snap); tegn(); }, afmonter: () => stil.remove() };
}
