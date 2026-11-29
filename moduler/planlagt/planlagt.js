// Modulet Planlagt: de reels, der ligger planlagt i Buffer, med tidspunkt og cover. Macen bygger
// snapshottet (src/mobil_planlagt.py) ved hvert push og når du trækker ned (opgaven planlagt/hent).

const stil = document.createElement("style");
stil.textContent = `
.pla-dag{font:600 11px/1 var(--sans);letter-spacing:.16em;text-transform:uppercase;color:var(--svag);margin:18px 4px 8px}
.pla-dag:first-child{margin-top:4px}
.pla-reel{display:flex;gap:14px;align-items:center;padding:10px;border-radius:20px;background:var(--kort);border:1px solid var(--kant);margin-bottom:10px}
.pla-reel.aaben{align-items:flex-start}
.pla-cover{width:72px;aspect-ratio:9/16;border-radius:12px;flex:none;background:var(--kort2) center/cover no-repeat;
  box-shadow:0 10px 24px -14px #000;display:grid;place-items:center;color:var(--svag);font-size:22px}
.pla-krop{flex:1;min-width:0}
.pla-tid{font:700 22px/1 var(--sans);letter-spacing:-.01em}
.pla-tid span{font:600 12px var(--sans);color:var(--lime2);margin-left:8px;letter-spacing:0}
.pla-titel{font:400 19px/1.2 var(--serif);margin-top:6px}
.pla-gaest{font-size:13px;color:var(--svag);margin-top:3px}
.pla-pl{display:flex;gap:5px;margin-top:9px;flex-wrap:wrap}
.pla-pl b{font:650 11px/1 var(--sans);padding:5px 8px;border-radius:999px;background:var(--kort2);color:var(--tekst)}
.pla-cap{font-size:13.5px;line-height:1.45;color:var(--svag);margin-top:10px;white-space:pre-wrap}
.pla-top{display:flex;justify-content:space-between;align-items:baseline;margin:0 4px 6px;font-size:12.5px;color:var(--svag)}
.pla-tom{font-size:14px;color:var(--svag)}
.pla-vent{display:inline-block;font:650 11px/1 var(--sans);padding:5px 8px;border-radius:999px;background:var(--kort2);color:var(--sand);margin-top:8px}
#faner:empty{display:none}
`;

const PLATFORM = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube" };
const DAGE = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];

function dagNavn(d) {
  const nu = new Date(); nu.setHours(0, 0, 0, 0);
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  const diff = Math.round((x - nu) / 864e5);
  if (diff === 0) return "I dag";
  if (diff === 1) return "I morgen";
  return `${DAGE[d.getDay()]} ${d.getDate()}. ${d.toLocaleDateString("da-DK", { month: "short" })}`;
}
function om(d) {
  const t = (d - Date.now()) / 36e5;
  if (t < 0) return "nu";
  if (t < 1) return `om ${Math.max(1, Math.round(t * 60))} min`;
  if (t < 24) return `om ${Math.round(t)} t`;
  return `om ${Math.round(t / 24)} d`;
}

export async function mount(ctx) {
  const { esc, klok } = ctx;
  document.head.appendChild(stil);
  let snap = ctx.gemtSnapshot();
  const aabne = new Set();

  function tegn() {
    const reels = (snap?.data?.reels || []).filter((r) => new Date(r.tid) > Date.now() - 15 * 60e3);
    const top = snap ? `<div class="pla-top"><span>${reels.length} ${reels.length === 1 ? "reel" : "reels"} planlagt</span><span>Opdateret ${esc(klok(snap.laget))}</span></div>` : "";
    if (!reels.length) {
      ctx.indhold.innerHTML = `<div class="sektion">Planlagt</div>${top}<div class="kort pla-tom">${snap ? "Intet planlagt i Buffer lige nu." : "Træk ned for at hente fra Macen."}</div>`;
      return;
    }
    let html = `<div class="sektion">Planlagt</div>${top}`, sidste = "";
    for (const [i, r] of reels.entries()) {
      const d = new Date(r.tid), dag = dagNavn(d);
      if (dag !== sidste) { html += `<div class="pla-dag">${esc(dag)}</div>`; sidste = dag; }
      const aaben = aabne.has(i);
      html += `<div class="pla-reel ${aaben ? "aaben" : ""}" data-i="${i}">
        <div class="pla-cover" style="${r.thumb ? `background-image:url('${r.thumb}')` : ""}">${r.thumb ? "" : "▶"}</div>
        <div class="pla-krop"><div class="pla-tid">${d.toLocaleTimeString("da-DK", { hour: "2-digit", minute: "2-digit" })}<span>${om(d)}</span></div>
          <div class="pla-titel">${esc(r.titel)}</div>${r.gaest ? `<div class="pla-gaest">${esc(r.gaest)}</div>` : ""}
          <div class="pla-pl">${r.platforme.map((p) => `<b>${PLATFORM[p] || esc(p)}</b>`).join("")}</div>
          ${r.venter ? `<div class="pla-vent">⏳ Venter på plads i Buffer</div>` : ""}
          ${aaben && r.caption ? `<div class="pla-cap">${esc(r.caption)}</div>` : ""}</div></div>`;
    }
    ctx.indhold.innerHTML = html;
    ctx.indhold.querySelectorAll(".pla-reel").forEach((el) => el.onclick = () => {
      const i = +el.dataset.i; aabne.has(i) ? aabne.delete(i) : aabne.add(i); tegn();
    });
  }
  async function hentNu() {
    ctx.toast("Henter fra Buffer …");
    const r = await ctx.opgave("hent", {});
    if (r.status === "fejl") ctx.toast(`Fejl: ${r.besked || ""}`);
    snap = await ctx.snapshot(); tegn();
  }
  tegn();
  snap = await ctx.snapshot(); tegn();
  ctx.paaTraek(hentNu);
  return { synlig: async () => { snap = await ctx.snapshot().catch(() => snap); tegn(); }, afmonter: () => stil.remove() };
}
