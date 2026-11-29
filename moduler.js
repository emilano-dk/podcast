// Appens moduler. Et nyt modul: en mappe under moduler/ med en fil, der eksporterer
// `mount(ctx)`, en import og én linje her. Macens side af et modul står i src/mobil_handlinger.py.
// Modulerne importeres statisk: Safari på iPhone afviste den dynamiske import() ("Importing a
// module script failed"), mens de statiske virkede.
import * as analytics from "./moduler/analytics/analytics.js";
import * as tools from "./moduler/tools/tools.js";
import * as moodboard from "./moduler/moodboard/moodboard.js";
import * as pipeline from "./moduler/pipeline/pipeline.js";
import * as feedback from "./moduler/feedback/feedback.js";
import * as planlagt from "./moduler/planlagt/planlagt.js";
import * as kalender from "./moduler/kalender/kalender.js";
import * as ideer from "./moduler/ideer/ideer.js";

export const MODULER = [
  { id: "analytics", navn: "Analytics", ikon: "📈", tekst: "Views, afspilninger og følgere",
    hent: async () => analytics },
  { id: "planlagt", navn: "Planlagt", ikon: "🗓", tekst: "Reels i Buffer med tidspunkt og cover",
    hent: async () => planlagt },
  { id: "kalender", navn: "Kalender", ikon: "📅", tekst: "Måneden: episoder, reels og hvornår næste gæst skal gøres klar",
    hent: async () => kalender },
  { id: "ideer", navn: "Idéer", ikon: "💡", tekst: "Skriv en idé ned til idébanken",
    hent: async () => ideer },
  { id: "tools", navn: "Radar", ikon: "📡", tekst: "Gem et tool, du vil tjekke ud",
    hent: async () => tools },
  { id: "moodboard", navn: "Moodboard", ikon: "✦", tekst: "Gem inspiration og skærmbilleder",
    hent: async () => moodboard },
  { id: "pipeline", navn: "Gæste-idé", ikon: "🎙", tekst: "Læg en mulig gæst i pipelinen",
    hent: async () => pipeline },
  { id: "feedback", navn: "Feedback", ikon: "💬", tekst: "Gem hvad folk siger om podcasten",
    hent: async () => feedback },
];

// Vises dæmpet i modulvælgeren, så det er tydeligt, at der kommer mere.
export const KOMMER = [
  { navn: "Flere funktioner", ikon: "✨", tekst: "Kommer senere" },
];
