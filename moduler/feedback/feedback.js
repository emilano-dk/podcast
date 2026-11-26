// Modulet Feedback: gem det, nogen har sagt om podcasten, lige efter samtalen. Tekst, hvem og evt.
// skærmbilleder (skaleret ned på telefonen) sendes med opgaven feedback/ny (src/mobil_handlinger.py).
// Macen gemmer beskeden, Claude deler den op i punkter, og billederne fjernes fra databasen igen.

const stil = document.createElement("style");
stil.textContent = `
.fbm-form{display:flex;flex-direction:column;gap:10px}
.fbm-form input,.fbm-form select,.fbm-form textarea{width:100%;background:var(--kort2);border:1px solid var(--kant);border-radius:14px;
  padding:13px 14px;font:16px var(--sans);color:var(--tekst);outline:none;-webkit-appearance:none;appearance:none}
.fbm-form textarea{min-height:130px;resize:vertical;line-height:1.45}
.fbm-form input:focus,.fbm-form textarea:focus{border-color:var(--lime2)}
.fbm-raekke{display:flex;gap:8px}.fbm-raekke>*{flex:1}
.fbm-bil{display:flex;align-items:center;justify-content:center;gap:8px;padding:12px;border:1.5px dashed var(--kant);border-radius:14px;
  color:var(--svag);font-weight:600;font-size:14px;cursor:pointer}
.fbm-thumbs{display:flex;gap:8px;overflow-x:auto}
.fbm-thumbs img{height:90px;border-radius:12px;flex:none}
.fbm-el{padding:12px 2px;border-top:1px solid var(--kant)}
.fbm-el:first-child{border-top:0}
.fbm-n{font-weight:650;font-size:15px}
.fbm-s{font-size:13px;color:var(--svag);margin-top:3px;line-height:1.4}
.fbm-s.fejl{color:var(--roed)}
#faner:empty{display:none}
`;

const RELATIONER = { gaest: "Guest", ven: "Friend", familie: "Family", internet: "Internet", mig: "Me", andet: "Other" };

function skaler(fil, maks = 1440) {
  return new Promise((ok, fejl) => {
    const url = URL.createObjectURL(fil);
    const img = new Image();
    img.onload = () => {
      const f = Math.min(1, maks / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
      const g = c.getContext("2d");
      g.fillStyle = "#101614"; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); fejl(new Error("Kunne ikke læse billedet")); };
    img.src = url;
  });
}

export async function mount(ctx) {
  const { esc, klok, sb } = ctx;
  document.head.appendChild(stil);
  let valgte = [];
  let liste = [];
  const $ = (q) => ctx.indhold.querySelector(q);
  ctx.indhold.innerHTML = `
    <div class="sektion">Feedback</div>
    <div class="kort">
      <div class="eyebrow">Hvad sagde de?</div>
      <form class="fbm-form" id="fbm-form">
        <textarea id="fbm-tekst" placeholder="Skriv eller indsæt det, de sagde. Claude deler det op i punkter."></textarea>
        <div class="fbm-raekke">
          <input id="fbm-fra" type="text" list="fbm-navne" autocomplete="off" placeholder="Fra hvem?">
          <select id="fbm-rel"><option value="">Relation</option>${Object.entries(RELATIONER).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select>
        </div>
        <datalist id="fbm-navne"></datalist>
        <label class="fbm-bil" id="fbm-bil">＋ Skærmbillede (valgfrit)<input id="fbm-filer" type="file" accept="image/*" multiple hidden></label>
        <div class="fbm-thumbs" id="fbm-thumbs"></div>
        <button type="submit" class="knap-primaer">Gem ✦</button>
      </form>
    </div>
    <div class="sektion">Senest gemt</div>
    <div class="kort" id="fbm-liste"></div>`;

  function tegnValgte() {
    $("#fbm-thumbs").innerHTML = valgte.map((u) => `<img src="${u}">`).join("");
    $("#fbm-bil").firstChild.textContent = valgte.length ? `＋ Flere (${valgte.length} valgt)` : "＋ Skærmbillede (valgfrit)";
  }
  $("#fbm-filer").addEventListener("change", async (e) => {
    const filer = [...e.target.files].slice(0, 6 - valgte.length);
    e.target.value = "";
    for (const f of filer) { try { valgte.push(await skaler(f)); tegnValgte(); } catch (err) { ctx.toast(err.message); } }
  });

  function tegn() {
    const el = $("#fbm-liste");
    if (!liste.length) { el.innerHTML = `<div class="svag" style="font-size:14px">Ingen feedback fra telefonen endnu.</div>`; return; }
    el.innerHTML = liste.map((o) => {
      const t = o.status === "ventende" ? (ctx.macVaagen() ? "Venter på Macen …" : "Macen sover. Den tager den, når den vågner.")
        : o.status === "koerer" ? "Claude deler den op …" : o.status === "fejl" ? `Fejl: ${o.besked || ""}` : `${o.besked || "Gemt"}`;
      return `<div class="fbm-el"><div class="fbm-n">${esc(o.fra || "Ukendt")} · ${esc(klok(o.oprettet))}</div>
        <div class="fbm-s ${o.status === "fejl" ? "fejl" : ""}">${esc(t)}</div></div>`;
    }).join("");
    const navne = [...new Set(liste.map((o) => o.fra).filter(Boolean))];
    $("#fbm-navne").innerHTML = navne.map((n) => `<option value="${esc(n)}">`).join("");
  }
  async function hent() {
    const { data, error } = await sb.from("opgave").select("id,status,besked,oprettet,fra:data->>fra")
      .eq("modul", "feedback").order("oprettet", { ascending: false }).limit(20);
    if (error) throw error;
    liste = data || []; tegn();
  }
  $("#fbm-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const tekst = $("#fbm-tekst").value.trim(), fra = $("#fbm-fra").value.trim(), relation = $("#fbm-rel").value;
    if (!tekst && !valgte.length) { ctx.toast("Skriv hvad de sagde, eller vælg et skærmbillede"); return; }
    const billeder = valgte.map((u) => u.split(",")[1]);
    valgte = []; e.target.reset(); tegnValgte();
    navigator.vibrate?.(10);
    ctx.toast("✦ Gemt. Macen deler den op i punkter");
    const midl = { id: "ny", status: "ventende", oprettet: new Date().toISOString(), fra };
    liste.unshift(midl); tegn();
    await ctx.opgave("ny", { tekst, fra, relation, billeder }, (s, b) => { midl.status = s; if (b) midl.besked = b; tegn(); });
    await hent();
  });
  ctx.paaTraek(hent);
  await hent();
  return { synlig: () => hent().catch(() => {}), afmonter: () => stil.remove() };
}
