// Modulet Gæste-idé: læg en mulig gæst i pipelinen (Ideas) fra telefonen. Handlingen pipeline/ny
// i src/mobil_handlinger.py; resten (fit, trin, invitation) sker i desktop-appen under Pipeline.

const stil = document.createElement("style");
stil.textContent = `
.pl-form{display:flex;flex-direction:column;gap:10px}
.pl-form input{width:100%;background:var(--kort2);border:1px solid var(--kant);border-radius:14px;padding:13px 14px;
  font:16px var(--sans);color:var(--tekst);outline:none}
.pl-form input:focus{border-color:var(--lime2)}
.pl-el{padding:12px 2px;border-top:1px solid var(--kant)}
.pl-el:first-child{border-top:0}
.pl-n{font:400 19px/1.2 var(--serif)}
.pl-s{font-size:13px;color:var(--svag);margin-top:3px}
.pl-s.fejl{color:var(--roed)}
#faner:empty{display:none}
`;

export async function mount(ctx) {
  const { esc, klok, sb } = ctx;
  document.head.appendChild(stil);
  let liste = [];
  const $ = (q) => ctx.indhold.querySelector(q);
  ctx.indhold.innerHTML = `
    <div class="sektion">Gæste-idé</div>
    <div class="kort">
      <div class="eyebrow">En mulig gæst til podcasten</div>
      <form class="pl-form" id="pl-form">
        <input id="pl-navn" type="text" autocomplete="off" placeholder="Navn, fx 'Hende fra Minas bar'" required>
        <input id="pl-link" type="url" inputmode="url" autocomplete="off" placeholder="Instagram, LinkedIn eller andet link (valgfrit)">
        <input id="pl-note" type="text" autocomplete="off" placeholder="Hvorfor? (valgfrit)">
        <button type="submit" class="knap-primaer">Læg i pipelinen</button>
      </form>
    </div>
    <div class="sektion">Senest tilføjet</div>
    <div class="kort" id="pl-liste"></div>`;

  function tegn() {
    const el = $("#pl-liste");
    if (!liste.length) { el.innerHTML = `<div class="svag" style="font-size:14px">Ingen idéer fra telefonen endnu.</div>`; return; }
    el.innerHTML = liste.map((o) => {
      const t = o.status === "ventende" ? (ctx.macVaagen() ? "Venter på Macen …" : "Macen sover. Den tager den, når den vågner.")
        : o.status === "fejl" ? `Fejl: ${o.besked || ""}` : `I Ideas · ${klok(o.oprettet)}`;
      return `<div class="pl-el"><div class="pl-n">${esc(o.navn || "")}</div>${o.note ? `<div class="pl-s">${esc(o.note)}</div>` : ""}
        <div class="pl-s ${o.status === "fejl" ? "fejl" : ""}">${esc(t)}</div></div>`;
    }).join("");
  }
  async function hent() {
    const { data, error } = await sb.from("opgave").select("id,status,besked,oprettet,navn:data->>navn,note:data->>note")
      .eq("modul", "pipeline").order("oprettet", { ascending: false }).limit(12);
    if (error) throw error;
    liste = data || []; tegn();
  }
  $("#pl-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const navn = $("#pl-navn").value.trim(), link = $("#pl-link").value.trim(), note = $("#pl-note").value.trim();
    if (!navn) return;
    e.target.reset();
    navigator.vibrate?.(10);
    ctx.toast("🎙 Lagt i pipelinen");
    const midl = { id: "ny", status: "ventende", oprettet: new Date().toISOString(), navn, note };
    liste.unshift(midl); tegn();
    await ctx.opgave("ny", { navn, link, note }, (s, b) => { midl.status = s; if (b) midl.besked = b; tegn(); });
    await hent();
  });
  ctx.paaTraek(hent);
  await hent();
  return { synlig: () => hent().catch(() => {}), afmonter: () => stil.remove() };
}
