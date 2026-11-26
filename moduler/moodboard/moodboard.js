// Modulet Moodboard: gem skærmbilleder, et link og en note. Billederne skaleres ned på telefonen
// (højst 1440 px, JPEG) og sendes med opgaven moodboard/gem (src/mobil_handlinger.py). Macen gemmer
// dem i Moodboard, lader Claude give dem titel og tags, og fjerner billederne fra databasen igen.

const stil = document.createElement("style");
stil.textContent = `
.mbm-vaelg{display:flex;align-items:center;justify-content:center;gap:10px;min-height:120px;border:1.5px dashed var(--kant);
  border-radius:18px;background:var(--kort2);font-weight:650;color:var(--svag);cursor:pointer;flex-direction:column;text-align:center}
.mbm-vaelg b{font:400 22px var(--serif);color:var(--tekst)}
.mbm-thumbs{display:flex;gap:8px;overflow-x:auto;padding:2px 0}
.mbm-thumbs img{height:140px;border-radius:14px;flex:none;box-shadow:0 10px 24px -14px #000}
.mbm-form{display:flex;flex-direction:column;gap:10px}
.mbm-form input[type=text],.mbm-form input[type=url]{width:100%;background:var(--kort2);border:1px solid var(--kant);border-radius:14px;
  padding:13px 14px;font:16px var(--sans);color:var(--tekst);outline:none}
.mbm-raekke{display:flex;gap:8px}.mbm-raekke .knap-primaer{flex:1}
.mbm-ryd{padding:0 16px;border-radius:14px;background:var(--kort2);border:1px solid var(--kant);font-weight:600;font-size:14px}
.mbm-el{display:flex;gap:12px;padding:12px 2px;border-top:1px solid var(--kant)}
.mbm-el:first-child{border-top:0}
.mbm-ik{width:44px;height:44px;border-radius:12px;background:var(--kort2);display:grid;place-items:center;font-size:20px;flex:none}
.mbm-t{font-weight:650;font-size:15px}
.mbm-s{font-size:13px;color:var(--svag);margin-top:3px}
.mbm-s.fejl{color:var(--roed)}
#faner:empty{display:none}
`;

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

const vaert = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };

export async function mount(ctx) {
  const { esc, klok, sb } = ctx;
  document.head.appendChild(stil);
  let valgte = [];   // data-URL'er
  let liste = [];
  const $ = (q) => ctx.indhold.querySelector(q);

  ctx.indhold.innerHTML = `
    <div class="sektion">Moodboard</div>
    <div class="kort">
      <form class="mbm-form" id="mbm-form">
        <label class="mbm-vaelg" id="mbm-vaelg"><b>＋ Vælg skærmbilleder</b><span>Inspiration, viden eller noget at tjekke ud</span>
          <input id="mbm-filer" type="file" accept="image/*" multiple hidden></label>
        <div class="mbm-thumbs" id="mbm-thumbs"></div>
        <input id="mbm-link" type="url" inputmode="url" autocomplete="off" placeholder="Link (valgfrit)">
        <input id="mbm-note" type="text" autocomplete="off" placeholder="Hvorfor gemmer du det? (valgfrit)">
        <div class="mbm-raekke"><button type="button" class="mbm-ryd" id="mbm-ryd">Ryd</button>
          <button type="submit" class="knap-primaer">Gem ✦</button></div>
      </form>
    </div>
    <div class="sektion">Senest gemt</div>
    <div class="kort" id="mbm-liste"></div>`;

  function tegnValgte() {
    $("#mbm-thumbs").innerHTML = valgte.map((u) => `<img src="${u}">`).join("");
    $("#mbm-vaelg").style.minHeight = valgte.length ? "64px" : "";
    $("#mbm-vaelg b").textContent = valgte.length ? `＋ Flere (${valgte.length} valgt)` : "＋ Vælg skærmbilleder";
  }

  $("#mbm-filer").addEventListener("change", async (e) => {
    const filer = [...e.target.files].slice(0, 6 - valgte.length);
    e.target.value = "";
    for (const f of filer) {
      try { valgte.push(await skaler(f)); tegnValgte(); } catch (err) { ctx.toast(err.message); }
    }
  });
  $("#mbm-ryd").addEventListener("click", () => { valgte = []; $("#mbm-form").reset(); tegnValgte(); });

  function status(o) {
    if (o.status === "ventende") return ["", ctx.macVaagen() ? "Venter på Macen …" : "Macen sover. Den gemmer det, når den vågner."];
    if (o.status === "koerer") return ["", "Claude kigger på det …"];
    if (o.status === "fejl") return ["fejl", `Fejl: ${o.besked || ""}`];
    return ["", `${o.link ? vaert(o.link) + " · " : ""}${klok(o.oprettet)}`];
  }
  function tegnListe() {
    const el = $("#mbm-liste");
    if (!liste.length) { el.innerHTML = `<div class="svag" style="font-size:14px">Intet gemt fra telefonen endnu.</div>`; return; }
    el.innerHTML = liste.map((o) => {
      const [k, t] = status(o);
      const titel = o.status === "ok" ? o.besked : o.note || vaert(o.link) || "Skærmbilleder";
      return `<div class="mbm-el"><div class="mbm-ik">${o.link && !o.antal ? "↗" : "✦"}</div>
        <div><div class="mbm-t">${esc(titel)}</div><div class="mbm-s ${k}">${esc(t)}</div></div></div>`;
    }).join("");
  }
  async function hentListe() {
    const { data, error } = await sb.from("opgave")
      .select("id,status,besked,oprettet,link:data->>link,note:data->>note,antal:data->>antal_billeder")
      .eq("modul", "moodboard").order("oprettet", { ascending: false }).limit(12);
    if (error) throw error;
    liste = data || [];
    tegnListe();
  }

  $("#mbm-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    let link = $("#mbm-link").value.trim();
    const note = $("#mbm-note").value.trim();
    if (!valgte.length && !link && !note) { ctx.toast("Vælg et billede eller sæt et link ind"); return; }
    if (link && !/^https?:\/\//i.test(link)) link = "https://" + link;
    const billeder = valgte.map((u) => u.split(",")[1]);
    valgte = []; $("#mbm-form").reset(); tegnValgte();
    navigator.vibrate?.(10);
    ctx.toast("✦ Gemt. Macen lægger det på dit moodboard");
    const midl = { id: "ny", status: "ventende", oprettet: new Date().toISOString(), link, note, antal: billeder.length };
    liste.unshift(midl); tegnListe();
    await ctx.opgave("gem", { billeder, link, note }, (s, b) => { midl.status = s; if (b) midl.besked = b; tegnListe(); });
    await hentListe();
  });

  ctx.paaTraek(hentListe);
  await hentListe();
  return { synlig: () => hentListe().catch(() => {}), afmonter: () => stil.remove() };
}
