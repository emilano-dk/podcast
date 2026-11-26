// Modulet Radar: gem et link til et tool, du vil tjekke ud. Macen lægger det på Radar
// (Tools-siden i desktop-appen) og lader Claude vurdere det (handlingen tools/radar i
// src/mobil_handlinger.py). Listen er dine seneste links fra opgave-tabellen.

const stil = document.createElement("style");
stil.textContent = `
.rd-form{display:flex;flex-direction:column;gap:10px}
.rd-form input{width:100%;background:var(--kort2);border:1px solid var(--kant);border-radius:14px;padding:13px 14px;
  font:16px var(--sans);color:var(--tekst);outline:none}
.rd-form input:focus{border-color:var(--lime2)}
.rd-raekke{display:flex;gap:8px}
.rd-raekke .knap-primaer{flex:1}
.rd-indsaet{padding:0 16px;border-radius:14px;background:var(--kort2);border:1px solid var(--kant);font-weight:600;font-size:14px}
.rd-link{padding:14px 2px;border-top:1px solid var(--kant)}
.rd-link:first-child{border-top:0}
.rd-url{font-weight:650;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rd-svar{font-size:13.5px;color:var(--svag);margin-top:4px}
.rd-svar.ok{color:var(--tekst)}
.rd-svar.fejl{color:var(--roed)}
.rd-tid{font-size:11.5px;color:var(--svagere);margin-top:4px}
#faner:empty{display:none}
`;

const vaert = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

export async function mount(ctx) {
  const { esc, klok, sb } = ctx;
  document.head.appendChild(stil);
  let links = [];
  const igang = {};

  ctx.indhold.innerHTML = `
    <div class="sektion">Radar</div>
    <div class="kort">
      <div class="eyebrow">Et tool, du vil tjekke ud</div>
      <form class="rd-form" id="rd-form">
        <input id="rd-url" type="url" inputmode="url" autocomplete="off" placeholder="Sæt et link ind …" required>
        <input id="rd-note" type="text" autocomplete="off" placeholder="Hvorfor? (valgfrit)">
        <div class="rd-raekke">
          <button type="button" class="rd-indsaet" id="rd-indsaet">Indsæt</button>
          <button type="submit" class="knap-primaer">Gem på Radar</button>
        </div>
      </form>
    </div>
    <div class="sektion">Seneste <small id="rd-mac"></small></div>
    <div class="kort" id="rd-liste"></div>`;

  function svarTekst(o) {
    const s = igang[o.id] || o.status;
    if (s === "ventende") return ["", ctx.macVaagen() ? "Venter på Macen …" : "Macen sover. Den tager linket, når den vågner."];
    if (s === "koerer") return ["", "Claude kigger på siden …"];
    if (s === "fejl") return ["fejl", `Fejl: ${o.besked || ""}`];
    return ["ok", o.besked || "Gemt på Radar"];
  }

  function tegnListe() {
    const el = ctx.indhold.querySelector("#rd-liste");
    if (!links.length) { el.innerHTML = `<div class="svag" style="font-size:14px">Ingen links endnu.</div>`; return; }
    el.innerHTML = links.map((o) => {
      const [k, t] = svarTekst(o);
      return `<div class="rd-link"><div class="rd-url">${esc(vaert(o.data?.url || ""))}</div>
        ${o.data?.note ? `<div class="rd-svar">📝 ${esc(o.data.note)}</div>` : ""}
        <div class="rd-svar ${k}">${esc(t)}</div><div class="rd-tid">${klok(o.oprettet)}</div></div>`;
    }).join("");
  }

  async function hentListe() {
    const { data, error } = await sb.from("opgave").select("id,data,status,besked,oprettet")
      .eq("modul", "tools").eq("handling", "radar").order("oprettet", { ascending: false }).limit(15);
    if (error) throw error;
    links = data || [];
    tegnListe();
  }

  ctx.indhold.querySelector("#rd-indsaet").addEventListener("click", async () => {
    try { ctx.indhold.querySelector("#rd-url").value = (await navigator.clipboard.readText()).trim(); }
    catch { ctx.toast("Kunne ikke læse udklipsholderen"); }
  });

  ctx.indhold.querySelector("#rd-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    let url = ctx.indhold.querySelector("#rd-url").value.trim();
    const note = ctx.indhold.querySelector("#rd-note").value.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) url = "https://" + url;
    e.target.reset();
    navigator.vibrate?.(10);
    ctx.toast("📡 Gemt. Macen kigger på det");
    const midl = { id: "ny" + Date.now(), data: { url, note }, status: "ventende", oprettet: new Date().toISOString() };
    links.unshift(midl);
    tegnListe();
    await ctx.opgave("radar", { url, note }, (status, besked) => {
      midl.status = status;
      if (besked) midl.besked = besked;
      tegnListe();
    });
    await hentListe();
  });

  ctx.paaTraek(hentListe);
  await hentListe();
  return { synlig: () => hentListe().catch(() => {}), afmonter: () => stil.remove() };
}
