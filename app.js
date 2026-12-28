"use strict";
const $ = id => document.getElementById(id);
const alle = (sel, tu) => document.querySelectorAll(sel).forEach(tu);
function el(tag, text = "", klasse = "") { const e = document.createElement(tag); e.textContent = text; e.className = klasse; return e }
const MONATE = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
const LAENDER = { BW: "Baden-Württemberg", BY: "Bayern", BE: "Berlin", BB: "Brandenburg", HB: "Bremen", HH: "Hamburg", HE: "Hessen", MV: "Mecklenburg-Vorpommern", NI: "Niedersachsen", NW: "Nordrhein-Westfalen", RP: "Rheinland-Pfalz", SL: "Saarland", SN: "Sachsen", ST: "Sachsen-Anhalt", SH: "Schleswig-Holstein", TH: "Thüringen" };
const START = 2027, ENDE = 2099, KEY = "arbeitstage-handy", TAG = 864e5;
const zwei = n => String(n).padStart(2, "0");
const schluessel = (j, m, t) => `${j}-${zwei(m + 1)}-${zwei(t)}`;
const datum = s => new Date(s + "T00:00:00Z");
const iso = d => d.toISOString().slice(0, 10);
const lang = s => datum(s).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const heute = () => { const d = new Date(); return schluessel(d.getFullYear(), d.getMonth(), d.getDate()) };
const tageWort = n => `${n} ${Math.abs(n) === 1 ? "Tag" : "Tage"}`.replace("-", "−");
const montag = s => { const d = datum(s); return iso(new Date(d - (d.getUTCDay() + 6) % 7 * TAG)) };

// ---------- Daten ----------
// tage: { "JJJJ-MM-TT": 1 | 2 | 3 }, Bitmaske: 1 = Firma 1, 2 = Firma 2, 3 = beide. Gleiches Format wie die PC-App.
const gueltigesDatum = s => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(datum(s)) && iso(datum(s)) === s;
const gueltigerTag = s => gueltigesDatum(s) && +s.slice(0, 4) >= START && +s.slice(0, 4) <= ENDE;
const gueltigesLimit = n => Number.isInteger(n) && n >= 1 && n <= 366;
const gueltigerText = (s, max) => typeof s === "string" && s.length <= max;
function pruefe(o) {
  if (!o || typeof o.tage !== "object" || !o.tage || Array.isArray(o.tage) || !gueltigesLimit(o.limit)) throw Error("Format");
  for (const [k, v] of Object.entries(o.tage)) if (!gueltigerTag(k) || ![1, 2, 3].includes(v)) throw Error("Eintrag");
  if (!LAENDER[o.land?.[1]] || !LAENDER[o.land?.[2]]) throw Error("Bundesland");
  if (o.firmen !== undefined && !(Array.isArray(o.firmen) && o.firmen.length === 2 && o.firmen.every(f => gueltigerText(f, 40) && f.trim()))) throw Error("Firmen");
  if (o.name !== undefined && !gueltigerText(o.name, 60)) throw Error("Name");
  return o;
}
const leer = () => ({ limit: 140, tage: {}, land: null, firmen: null, name: "", thema: "auto", sicherung: null });
function lies() {
  const roh = localStorage.getItem(KEY);
  if (!roh) return leer();
  // Neue Felder kommen aus leer(), alte Einträge bleiben bei Updates erhalten
  try { return { ...leer(), ...pruefe(JSON.parse(roh)) } }
  catch {
    localStorage.setItem(KEY + "-defekt-" + Date.now(), roh);  // nie unlesbare Daten verlieren
    setTimeout(() => melde("Die gespeicherten Daten sind beschädigt. Lade bitte deine letzte Sicherung.", 12000));
    return leer();
  }
}
let daten = lies();
function speichere() {
  try { localStorage.setItem(KEY, JSON.stringify(daten)) }
  catch { melde("Speichern hat nicht geklappt. Speichere jetzt eine Sicherung.", 12000) }
}
addEventListener("storage", e => { if (e.key === KEY || e.key === null) { daten = lies(); zeige() } });  // zweiter Tab

let jahr = Math.max(START, new Date().getFullYear());
let monat = jahr === new Date().getFullYear() ? new Date().getMonth() : 0;
let ansicht = "kalender";

const firma = f => f === 3 ? daten.firmen.join(" + ") : daten.firmen[f - 1];
// Kennbuchstaben: Anfangsbuchstaben, bei gleichem oder nicht druckbarem Zeichen 1 und 2
function kuerzel() {
  const k = daten.firmen.map(f => f.trim()[0].toUpperCase());
  return k[0] !== k[1] && k.every(b => /[A-Z0-9ÄÖÜ]/.test(b)) ? k : ["1", "2"];
}
function zaehle(passt) {
  const r = { 1: 0, 2: 0, 3: 0 };
  for (const k in daten.tage) if (passt(k)) r[daten.tage[k]]++;
  return { nur: r, a: r[1] + r[3], b: r[2] + r[3], beide: r[3], gesamt: r[1] + r[2] + r[3] };
}
const imJahr = () => zaehle(k => k.startsWith(jahr + "-"));
const imMonat = m => zaehle(k => k.startsWith(`${jahr}-${zwei(m + 1)}-`));
const bisMonat = m => zaehle(k => k.startsWith(jahr + "-") && +k.slice(5, 7) <= m + 1);

// Liefert { "JJJJ-MM-TT": { name, fuer } }, fuer = Bitmaske der Firmen, die frei haben.
// shortcut: nur landesweite, jährlich wiederkehrende Feiertage. Regionale bei Bedarf ergänzen.
function feiertage(j) {
  const a = j % 19, b = j / 100 | 0, c = j % 100, d = b / 4 | 0, e = b % 4, g = (8 * b + 13) / 25 | 0,
    h = (19 * a + b - d - g + 15) % 30, i = c / 4 | 0, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = (a + 11 * h + 22 * l) / 451 | 0, x = h + l - 7 * m + 114;
  const ostern = Date.UTC(j, (x / 31 | 0) - 1, x % 31 + 1), f = n => iso(new Date(ostern + n * TAG));
  const bussTag = 22 - (datum(`${j}-11-22`).getUTCDay() + 4) % 7;  // Mittwoch vor dem 23. November
  const r = {};
  for (const [tag, name, laender] of [
    [`${j}-01-01`, "Neujahr"], [`${j}-01-06`, "Heilige Drei Könige", "BW BY ST"], [`${j}-03-08`, "Frauentag", "BE MV"],
    [f(-2), "Karfreitag"], [f(0), "Ostersonntag", "BB"], [f(1), "Ostermontag"], [`${j}-05-01`, "Tag der Arbeit"],
    [f(39), "Christi Himmelfahrt"], [f(49), "Pfingstsonntag", "BB"], [f(50), "Pfingstmontag"], [f(60), "Fronleichnam", "BW BY HE NW RP SL"],
    [`${j}-08-15`, "Mariä Himmelfahrt", "SL"], [`${j}-09-20`, "Weltkindertag", "TH"], [`${j}-10-03`, "Tag der Deutschen Einheit"],
    [`${j}-10-31`, "Reformationstag", "BB HB HH MV NI SN ST SH TH"], [`${j}-11-01`, "Allerheiligen", "BW BY NW RP SL"],
    [`${j}-11-${bussTag}`, "Buß- und Bettag", "SN"], [`${j}-12-25`, "1. Weihnachtstag"], [`${j}-12-26`, "2. Weihnachtstag"]]) {
    const fuer = [1, 2].reduce((s, n) => s + (!laender || laender.includes(daten.land[n]) ? n : 0), 0);
    if (fuer) r[tag] = { name, fuer };
  }
  return r;
}
const freiText = x => `${x.name} – ${x.fuer === 3 ? "beide" : "nur " + firma(x.fuer)} frei`;

function prognose() {
  const liste = Object.keys(daten.tage).filter(k => k.startsWith(jahr + "-")).sort(), n = liste.length, L = daten.limit;
  if (n >= L) return `Die ${L} Tage hast du am ${lang(liste[L - 1])} erreicht.`;
  if (heute() > `${jahr}-12-31`) return "";
  const wochen = new Set(liste.map(montag)).size;
  if (wochen < 4) return `Die Prognose erscheint, sobald du in 4 Wochen Einträge hast (bisher ${wochen}).`;
  // Tempo vom Montag der ersten Arbeitswoche bis heute, oder bis zum letzten vorgeplanten Tag
  const bis = [heute(), liste[n - 1]].sort()[1];
  const tempo = n / ((datum(bis) - datum(montag(liste[0]))) / TAG + 1);
  const ziel = iso(new Date(+datum(bis) + Math.ceil((L - n) / tempo) * TAG));
  if (ziel <= `${jahr}-12-31`) return `Wenn du so weiterarbeitest, erreichst du die ${L} Tage ungefähr am ${lang(ziel)}.`;
  const ende = Math.min(L - 1, Math.round(n + tempo * (datum(`${jahr}-12-31`) - datum(bis)) / TAG));
  return `Wenn du so weiterarbeitest, kommst du ${jahr} auf ungefähr ${ende} Tage und bleibst unter ${L}.`;
}

// ---------- Anzeige ----------
for (const id of ["startLand1", "startLand2", "land1", "land2"]) $(id).append(...Object.entries(LAENDER).map(([k, v]) => new Option(v, k)));
for (const id of ["startLand1", "startLand2"]) { $(id).prepend(new Option("Bitte wählen", "")); $(id).value = "" }
$("pdfMonat").append(...MONATE.map((m, i) => new Option(m, i)));
$("balken").append(...MONATE.map((m, i) => {
  const b = el("button"), s = el("span", "", "saeule");
  s.append(el("b"), el("i", "", "f1"), el("i", "", "f3"), el("i", "", "f2"));
  b.append(s, m.slice(0, 3)); b.onclick = () => { monat = i; ansicht = "kalender"; zeige(); scrollTo(0, 0) };
  return b;
}));

function zeige(neu) {
  if (daten.thema === "auto") delete document.documentElement.dataset.thema; else document.documentElement.dataset.thema = daten.thema;
  $("start").hidden = !!daten.firmen; $("app").hidden = !daten.firmen;
  $("installHinweis").hidden = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  if (!daten.firmen) return;

  const L = daten.limit, j = imJahr(), rest = L - j.gesamt, stufe = rest < 0 ? "rot" : j.gesamt >= L - 20 ? "gelb" : "gruen";
  document.body.style.setProperty("--ampel", `var(--${stufe})`); document.body.dataset.ampel = stufe;
  // Der Ring hat genau einen Strich pro erlaubtem Tag
  const strich = 2 * Math.PI * 115 / L, muster = [strich * .62, strich * .38];
  alle(".bahn", c => c.setAttribute("stroke-dasharray", muster.join(" ")));
  alle(".fort", c => { c.style.visibility = j.gesamt ? "" : "hidden"; c.setAttribute("stroke-dasharray", [...Array(Math.min(j.gesamt, L)).fill(muster).flat(), 0, 1000].join(" ")) });
  $("ring").setAttribute("aria-label", `${j.gesamt} von ${L} Tagen`);
  $("zahl").textContent = j.gesamt; $("von").textContent = `von ${L} Tagen`;
  alle(".stand", e => e.textContent = `${j.gesamt} von ${L} Tagen`);
  alle(".rest", e => e.textContent = `Rest: ${tageWort(rest)}`);
  alle(".ampel", e => e.textContent = rest < 0 ? "Rot: über dem Limit" : rest === 0 ? "Gelb: Limit erreicht" : stufe === "gelb" ? "Gelb: nah am Limit" : "Grün: noch genug Tage");
  $("jahr").textContent = `Jahr ${jahr}`;
  $("jahr1").textContent = j.a; $("jahr2").textContent = j.b; $("jahr3").textContent = j.beide;
  for (const n of [1, 2]) alle(".name" + n, e => e.textContent = firma(n));
  $("prognose").textContent = prognose();

  const monate = MONATE.map((_, i) => imMonat(i)), hoch = Math.max(10, ...monate.map(m => m.gesamt));
  [...$("balken").children].forEach((b, i) => {
    const m = monate[i], [wert, ...teile] = b.firstChild.children;
    wert.textContent = m.gesamt || "";
    [1, 3, 2].forEach((f, k) => { teile[k].style.height = m.nur[f] / hoch * 100 + "px" });
    b.setAttribute("aria-pressed", i === monat);
    b.setAttribute("aria-label", `${MONATE[i]}: ${firma(1)} ${m.a}, ${firma(2)} ${m.b}, gesamt ${m.gesamt}`);
  });

  const m = monate[monat], fei = feiertage(jahr), h = heute(), kz = kuerzel();
  $("monat").textContent = `${MONATE[monat]} ${jahr}`;
  const erster = (new Date(Date.UTC(jahr, monat, 1)).getUTCDay() + 6) % 7, anzahl = new Date(Date.UTC(jahr, monat + 1, 0)).getUTCDate();
  $("tage").replaceChildren(...Array.from({ length: anzahl }, (_, i) => {
    const k = schluessel(jahr, monat, i + 1), f = daten.tage[k], x = fei[k];
    const b = el("button", "", [f ? "f" + f : (erster + i) % 7 > 4 && "frei", k === h && "heute", k === neu && "neu"].filter(Boolean).join(" "));
    b.dataset.k = k;
    if (i === 0) b.style.gridColumnStart = erster + 1;
    b.setAttribute("aria-label", `${lang(k)}${x ? ", " + freiText(x) : ""}: ${f ? firma(f) : "kein Eintrag"}`);
    b.append(el("b", i + 1), el("span", !f ? "" : f === 3 ? kz.join("+") : kz[f - 1]));
    if (x) b.append(el("i", "", "punkt p" + x.fuer));
    return b;
  }));
  $("summe").replaceChildren(...[["f1", firma(1), m.a], ["f2", firma(2), m.b], ["", "Gesamt", m.gesamt]].map(([kl, t, n]) => {
    const s = el("span"); if (kl) s.append(el("i", "", "farbe " + kl)); s.append(t + " ", el("b", n)); return s;
  }));
  $("feiertage").replaceChildren(...Object.keys(fei).filter(k => k.startsWith(`${jahr}-${zwei(monat + 1)}-`)).sort().map(k => {
    const li = el("li"); li.append(el("i", "", "punkt p" + fei[k].fuer), `${+k.slice(8)}. ${MONATE[monat]}: ${freiText(fei[k])}`); return li;
  }));

  for (const n of [1, 2]) { $("firma" + n).value = daten.firmen[n - 1]; $("land" + n).value = daten.land[n] }
  $("name").value = daten.name; $("limit").value = L; $("thema").value = daten.thema;
  $("letzte").textContent = daten.sicherung ? `Letzte Sicherung: ${lang(daten.sicherung)}` : "Letzte Sicherung: noch keine";

  alle("#app main", e => e.hidden = e.id !== ansicht);
  alle("nav button", b => b.dataset.ansicht === ansicht ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  $("blaettern").hidden = ansicht === "einstellungen";
  const proMonat = ansicht === "kalender", vorher = proMonat ? jahr * 12 + monat - 1 : jahr - 1, danach = proMonat ? jahr * 12 + monat + 1 : jahr + 1;
  $("zurueck").textContent = "‹ " + (proMonat ? MONATE[(monat + 11) % 12] : vorher); $("zurueck").disabled = vorher < (proMonat ? START * 12 : START);
  $("vor").textContent = (proMonat ? MONATE[(monat + 1) % 12] : danach) + " ›"; $("vor").disabled = danach > (proMonat ? ENDE * 12 + 11 : ENDE);
}

let meldungZeit;
function melde(t, ms = 3500) {
  $("meldung").textContent = t; $("meldung").hidden = false;
  clearTimeout(meldungZeit); meldungZeit = setTimeout(() => { $("meldung").hidden = true }, ms);
}
// Auswahl von unten: liefert den Wert des Knopfes, "" beim Schließen
function waehle(titel, text, optionen) {
  const d = $("blatt");
  $("blattTitel").textContent = titel; $("blattText").textContent = text;
  $("blattKnoepfe").replaceChildren(...optionen.map(([wert, label, klasse = "", farbe]) => {
    const b = el("button", "", "knopf " + klasse); b.value = wert;
    if (farbe) b.append(el("i", "", "farbe " + farbe));
    b.append(label); return b;
  }));
  d.returnValue = ""; d.showModal();
  return new Promise(r => d.addEventListener("close", () => r(d.returnValue), { once: true }));
}
alle("dialog", d => d.addEventListener("click", e => { if (e.target === d) d.close() }));

// ---------- Bedienung ----------
$("startForm").onsubmit = e => {
  e.preventDefault();
  const f = [$("startFirma1").value.trim(), $("startFirma2").value.trim()];
  if (!f[0] || !f[1]) return melde("Bitte gib beide Firmennamen ein.");
  daten.firmen = f; daten.land = { 1: $("startLand1").value, 2: $("startLand2").value };
  speichere(); zeige(); scrollTo(0, 0);
};
alle("nav button", b => b.onclick = () => { ansicht = b.dataset.ansicht; zeige(); scrollTo(0, 0) });
function blaettere(n) {
  if (ansicht === "kalender") { const x = jahr * 12 + monat + n; jahr = Math.floor(x / 12); monat = x % 12 } else jahr += n;
  zeige();
}
$("zurueck").onclick = () => blaettere(-1);
$("vor").onclick = () => blaettere(1);

$("tage").onclick = async e => {
  const b = e.target.closest("button"); if (!b) return;
  const k = b.dataset.k, f = daten.tage[k], x = feiertage(jahr)[k], w = datum(k).toLocaleDateString("de-DE", { weekday: "long", timeZone: "UTC" });
  const wahl = await waehle(`${w}, ${lang(k)}`, [x && freiText(x), f && `Eingetragen: ${firma(f)}`].filter(Boolean).join("\n"), f
    ? [["0", "Eintrag entfernen", "gefahr"], ["", "Behalten"]]
    : [["1", firma(1), "", "f1"], ["2", firma(2), "", "f2"], ["3", "Beide", "", "f3"], ["", "Abbrechen"]]);
  if (wahl === "") return;
  if (+wahl) daten.tage[k] = +wahl; else delete daten.tage[k];
  speichere(); zeige(k);
  const frei = x ? x.fuer & +wahl : 0;
  if (frei) melde(`${x.name} ist bei ${frei === 3 ? "beiden Firmen" : firma(frei)} ein Feiertag. Der Eintrag zählt normal.`, 5000);
};

for (const n of [1, 2]) {
  $("firma" + n).onchange = e => { const t = e.target.value.trim(); if (t) { daten.firmen[n - 1] = t; speichere() } else melde("Der Firmenname darf nicht leer sein."); zeige() };
  $("land" + n).onchange = e => { daten.land[n] = e.target.value; speichere(); zeige() };
}
$("name").onchange = e => { daten.name = e.target.value.trim(); speichere(); zeige() };
$("thema").onchange = e => { daten.thema = e.target.value; speichere(); zeige() };
$("limit").onchange = e => {
  const n = Number(e.target.value);
  if (gueltigesLimit(n)) { daten.limit = n; speichere() } else melde("Das Limit muss eine ganze Zahl von 1 bis 366 sein.");
  zeige();
};

// ---------- Dateien ----------
// Teilen-Menü, sonst Download. false = im Teilen-Menü abgebrochen
async function gibWeiter(datei) {
  if (navigator.canShare?.({ files: [datei] })) {
    try { await navigator.share({ files: [datei] }); return true }
    catch (e) { if (e.name === "AbortError") return false }  // andere Fehler (Dateityp nicht erlaubt): herunterladen
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(datei); a.download = datei.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  melde(`${datei.name} heruntergeladen`);
  return true;
}
$("sichern").onclick = async () => {
  const s = { app: "Arbeitstage", erstellt: heute(), limit: daten.limit, land: daten.land, firmen: daten.firmen, name: daten.name, tage: daten.tage };
  if (await gibWeiter(new File([JSON.stringify(s, null, 1)], `Arbeitstage_Sicherung_${heute()}.json`, { type: "application/json" }))) {
    daten.sicherung = heute(); speichere(); zeige();
  }
};
$("laden").onclick = () => $("datei").click();
$("datei").onchange = async () => {
  const d = $("datei").files[0]; $("datei").value = "";
  if (!d) return;
  let o;
  try { o = JSON.parse(await d.text()); if (o?.app !== "Arbeitstage") throw Error("App"); pruefe(o) }
  catch { return melde("Das ist keine gültige Sicherung. Deine Daten sind unverändert.", 6000) }
  const namen = o.firmen ?? daten.firmen, werte = Object.values(o.tage), n = f => werte.filter(v => v & f).length;
  const text = `${gueltigesDatum(o.erstellt) ? `Vom ${lang(o.erstellt)}. ` : ""}Darin: ${werte.length} Arbeitstage\n${namen[0]}: ${n(1)}, ${namen[1]}: ${n(2)}\n\nSie ersetzt deine aktuellen Daten (${Object.keys(daten.tage).length} Arbeitstage, Limit ${daten.limit}).`;
  if (await waehle("Sicherung laden?", text, [["ja", "Sicherung laden", "haupt"], ["", "Abbrechen"]]) !== "ja") return;
  daten.tage = o.tage; daten.limit = o.limit; daten.land = o.land; daten.firmen = namen; daten.name = o.name ?? daten.name;
  daten.sicherung = gueltigesDatum(o.erstellt) ? o.erstellt : null;
  speichere(); zeige(); melde("Sicherung geladen");
};
$("loeschen").onclick = async () => {
  const n = Object.keys(daten.tage).length;
  if (!n) return melde("Es gibt keine Einträge zum Löschen.");
  if (await waehle(`Alle ${n} Einträge löschen?`, "Das betrifft alle Jahre. Ohne Sicherung kannst du es nicht rückgängig machen.", [["ja", "Alle löschen", "gefahr"], ["", "Abbrechen"]]) !== "ja") return;
  daten.tage = {}; speichere(); zeige(); melde("Alle Einträge gelöscht");
};

alle("[data-pdf]", b => b.onclick = () => { $("pdfMonat").value = monat; $("pdfJahr").textContent = `Ganzes Jahr ${jahr}`; $("pdfBlatt").showModal() });
const gibPdf = (bytes, name) => gibWeiter(new File([bytes], name, { type: "application/pdf" }));
$("pdfEinMonat").onclick = () => { const m = +$("pdfMonat").value; gibPdf(monatsPdf(m), `Arbeitstage_${jahr}-${zwei(m + 1)}.pdf`) };
$("pdfJahr").onclick = () => gibPdf(jahresPdf(), `Arbeitstage_${jahr}.pdf`);

zeige();
navigator.serviceWorker?.register("sw.js").catch(() => {});  // ohne Service Worker läuft die App weiter, nur nicht offline
