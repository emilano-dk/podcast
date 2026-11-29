// Modulet Idéer: skriv en idé ned on the go. Opgaven ideer/ny gemmer den i idébanken på Macen (ideas.json) og
// sender listen over åbne idéer igen (snapshot-modulet "ideer", src/mobil_ideer.py). Status ændres på Macen.

const stil = document.createElement("style");
stil.textContent = `
.ide-form{display:flex;flex-direction:column;gap:10px}
.ide-form textarea{width:100%;min-height:120px;resize:vertical;background:var(--kort2);border:1px solid var(--kant);border-radius:14px;
  padding:13px 14px;font:16px/1.45 var(--sans);color:var(--tekst);outline:none;-webkit-appearance:none;appearance:none}
.ide-form textarea:focus{border-color:var(--lime2)}
.ide-el{padding:13px 2px;border-top:1px solid var(--kant)}
.ide-el:first-child{border-top:0}
.ide-t{font-size:15.5px;line-height:1.45;white-space:pre-wrap;word-break:break-word}
.ide-m{display:flex;gap:8px;align-items:center;margin-top:6px;font-size:12.5px;color:var(--svag)}
.ide-m b{font:650 10.5px/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;padding:4px 7px;border-radius:999px;background:var(--kort2)}
.ide-m b.New{color:var(--lime)}
.ide-m b.Maybe{color:var(--sand)}
.ide-m b.venter{color:var(--svag)}
#faner:empty{display:none}
`;

const MDR = ["jan.", "feb.", "mar.", "apr.", "maj", "jun.", "jul.", "aug.", "sep.", "okt.", "nov.", "dec."];
const dato = (s) => { if (!s) return ""; const d = new Date(`${s.slice(0, 10)}T12:00`); return `${d.getDate()}. ${MDR[d.getMonth()]}`; };

export async function mount(ctx) {
  const { esc, klok } = ctx;
  document.head.appendChild(stil);
  let snap = ctx.gemtSnapshot();
  const ventende = [];
  const $ = (q) => ctx.indhold.querySelector(q);
  ctx.indhold.innerHTML = `
    <div class="sektion">Idéer</div>
    <div class="kort">
      <form class="ide-form" id="ide-form">
        <textarea id="ide-tekst" placeholder="Hvad har du fået en idé til?"></textarea>
        <button type="submit" class="knap-primaer">Gem idé ✦</button>
      </form>
    </div>
    <div class="sektion" id="ide-ov">Åbne idéer</div>
    <div class="kort" id="ide-liste"></div>
    <div class="svag" id="ide-fod" style="font-size:12px;margin:10px 2px 0"></div>`;

  function tegn() {
    const ideer = snap?.data?.ideer || [];
    const kendte = new Set(ideer.map((i) => i.tekst));
    const vent = ventende.filter((v) => !kendte.has(v.tekst));
    const alle = [...vent, ...ideer];
    $("#ide-ov").textContent = `Åbne idéer${alle.length ? ` · ${alle.length}` : ""}`;
    $("#ide-liste").innerHTML = alle.length ? alle.map((i) => `<div class="ide-el"><div class="ide-t">${esc(i.tekst)}</div>
      <div class="ide-m">${i.venter ? `<b class="venter">${esc(i.venter)}</b>` : `<b class="${i.status}">${esc(i.status)}</b><span>${dato(i.dato)}</span>`}</div></div>`).join("")
      : `<div class="svag" style="font-size:14px">${snap ? "Ingen åbne idéer." : "Træk ned for at hente fra Macen."}</div>`;
    $("#ide-fod").textContent = snap ? `Status ændres i Idébanken på Macen · opdateret ${klok(snap.laget)}` : "";
  }

  $("#ide-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const tekst = $("#ide-tekst").value.trim();
    if (!tekst) { ctx.toast("Skriv idéen først"); return; }
    e.target.reset();
    navigator.vibrate?.(10);
    ctx.toast("✦ Gemt. Macen lægger den i idébanken");
    const v = { tekst, venter: ctx.macVaagen() ? "Venter på Macen" : "Macen sover" };
    ventende.unshift(v); tegn();
    const r = await ctx.opgave("ny", { tekst }, (s, b) => { v.venter = s === "fejl" ? `Fejl: ${b || ""}` : s === "koerer" ? "Gemmer …" : v.venter; tegn(); });
    if (r.status === "fejl") return;
    snap = await ctx.snapshot().catch(() => snap); tegn();
  });

  async function hentNu() {
    const r = await ctx.opgave("hent", {});
    if (r.status === "fejl") ctx.toast(`Fejl: ${r.besked || ""}`);
    snap = await ctx.snapshot().catch(() => snap); tegn();
  }
  tegn();
  snap = await ctx.snapshot().catch(() => snap); tegn();
  ctx.paaTraek(hentNu);
  return { synlig: async () => { snap = await ctx.snapshot().catch(() => snap); tegn(); }, afmonter: () => stil.remove() };
}
