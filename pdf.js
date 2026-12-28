"use strict";
// Kleiner PDF-Schreiber: eine A4-Seite, eingebaute Schrift Helvetica, kein Netz, keine Bibliothek.
// shortcut: nur westeuropäische Zeichen (WinAnsi), andere werden "?". Für weitere Schriften müsste eine Schriftdatei eingebettet werden.
const BREITE = {  // Zeichenbreiten 32 bis 255 in 1/1000 der Schriftgröße
  F1: [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,0,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],
  F2: [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,0,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556],
};
const SONDER = { "€": 128, "‚": 130, "„": 132, "…": 133, "Š": 138, "Œ": 140, "Ž": 142, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151, "š": 154, "œ": 156, "ž": 158, "Ÿ": 159, "−": 45 };
const einzeln = z => { const c = z.codePointAt(0); return SONDER[z] || (c >= 32 && c < 127 || c >= 160 && c < 256 ? c : 0) };
// Zeichen außerhalb von WinAnsi ohne Akzent versuchen, z. B. "ş" als "s"
const codes = s => [...String(s).normalize("NFC")].map(z => einzeln(z) || einzeln(z.normalize("NFD")[0]) || 63);
const BLAU = "#2563c9", PINK = "#b8367f", HELL = { 1: "#dbe6fa", 2: "#f8dcea" }, FARBE = { 1: BLAU, 2: PINK };
const SCHWARZ = "#16242e", GRAU = "#52636f", LINIE = "#9fb0bc";

function neueSeite() {
  const o = [], rgb = f => [1, 3, 5].map(i => (parseInt(f.slice(i, i + 2), 16) / 255).toFixed(3)).join(" ");
  const z = n => n.toFixed(2), y = v => z(842 - v);  // y von oben gemessen
  const breite = (c, g, F) => c.reduce((s, x) => s + BREITE[F][x - 32], 0) * g / 1000;
  const s = {
    text(t, x, v, { g = 10, fett = false, farbe = SCHWARZ, an = "links", max = 999 } = {}) {
      const F = fett ? "F2" : "F1"; let c = codes(t);
      if (breite(c, g, F) > max) { while (c.length && breite([...c, 133], g, F) > max) c.pop(); c.push(133) }
      const b = breite(c, g, F), x0 = an === "rechts" ? x - b : an === "mitte" ? x - b / 2 : x;
      o.push(`BT ${rgb(farbe)} rg /${F} ${g} Tf ${z(x0)} ${y(v)} Td <${c.map(n => n.toString(16).padStart(2, "0")).join("")}> Tj ET`);
    },
    flaeche(x, v, b, h, farbe, rand) { o.push(`${farbe ? rgb(farbe) + " rg " : ""}${rand ? rgb(rand) + " RG .7 w " : ""}${z(x)} ${y(v + h)} ${z(b)} ${z(h)} re ${farbe && rand ? "B" : farbe ? "f" : "S"}`) },
    dreieck(x1, v1, x2, v2, x3, v3, farbe) { o.push(`${rgb(farbe)} rg ${z(x1)} ${y(v1)} m ${z(x2)} ${y(v2)} l ${z(x3)} ${y(v3)} l f`) },
    linie(x1, v1, x2, v2) { o.push(`${rgb(LINIE)} RG .7 w ${z(x1)} ${y(v1)} m ${z(x2)} ${y(v2)} l S`) },
    // Buchstabe im dunklen Kästchen, auch in Schwarz-Weiß eindeutig
    marke(f, x, v) { s.flaeche(x, v, 12, 12, FARBE[f]); s.text(kuerzel()[f - 1], x + 6, v + 9.2, { g: 9, fett: true, farbe: "#ffffff", an: "mitte" }) },
    marken(f, x, v) { let i = 0; for (const n of [1, 2]) if (f & n) s.marke(n, x + 14 * i++, v) },
    fertig() {
      const inhalt = o.join("\n"), schrift = n => `<< /Type /Font /Subtype /Type1 /BaseFont /${n} /Encoding /WinAnsiEncoding >>`;
      const teile = ["<< /Type /Catalog /Pages 2 0 R /Lang (de-DE) >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
        schrift("Helvetica"), schrift("Helvetica-Bold"), `<< /Length ${inhalt.length} >>\nstream\n${inhalt}\nendstream`];
      let pdf = "%PDF-1.4\n"; const ab = [];
      teile.forEach((t, i) => { ab.push(pdf.length); pdf += `${i + 1} 0 obj\n${t}\nendobj\n` });
      const xref = pdf.length;
      pdf += `xref\n0 7\n0000000000 65535 f \n${ab.map(n => String(n).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
      return new TextEncoder().encode(pdf);  // nur ASCII, Text steht als Hex darin
    },
  };
  return s;
}

const punktDatum = k => k.split("-").reverse().join(".");
function kopf(s, titel) {
  if (daten.name) s.text(daten.name, 40, 46, { g: 12, fett: true, max: 340 });
  s.text(`Erstellt am ${punktDatum(heute())}`, 555, 46, { g: 9, farbe: GRAU, an: "rechts" });
  s.text(titel, 40, 76, { g: 21, fett: true });
  [1, 2].forEach((f, i) => { s.marke(f, 40 + i * 258, 88); s.text(`${firma(f)} (${LAENDER[daten.land[f]]})`, 57 + i * 258, 97.5, { g: 9.5, max: 235 }) });
}
const WOCHE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];

function monatsPdf(m) {
  const s = neueSeite(), fei = feiertage(jahr), sum = imMonat(m), stand = bisMonat(m).gesamt;
  const anzahl = new Date(Date.UTC(jahr, m + 1, 0)).getUTCDate(), erster = (new Date(Date.UTC(jahr, m, 1)).getUTCDay() + 6) % 7;
  kopf(s, `Arbeitstage ${MONATE[m]} ${jahr}`);

  const b = 515 / 7, h = 40, oben = 126;
  WOCHE.forEach((w, i) => s.text(w, 44 + i * b, 121, { g: 8, farbe: GRAU }));
  const arbeit = [];
  for (let t = 1; t <= anzahl; t++) {
    const k = schluessel(jahr, m, t), f = daten.tage[k], x = fei[k], sp = (erster + t - 1) % 7;
    const l = 40 + sp * b, v = oben + Math.floor((erster + t - 1) / 7) * h;
    if (f === 3) { s.dreieck(l, v, l + b, v, l, v + h, HELL[1]); s.dreieck(l + b, v, l + b, v + h, l, v + h, HELL[2]); s.flaeche(l, v, b, h, null, LINIE) }
    else s.flaeche(l, v, b, h, f ? HELL[f] : sp > 4 ? "#f1f3f5" : "#ffffff", LINIE);
    s.text(t, l + 4, v + 12, { g: 10.5, fett: true });
    if (f) { s.marken(f, l + b - (f === 3 ? 29 : 15), v + 3); arbeit.push([k, WOCHE[sp], f]) }
    if (x) { s.text(x.name, l + 4, v + 26, { g: 6.5, max: b - 6 }); s.text(x.fuer === 3 ? "beide frei" : `nur ${kuerzel()[x.fuer - 1]} frei`, l + 4, v + 34.5, { g: 6.5, farbe: GRAU }) }
  }

  // Höhe reicht für 6 Kalenderwochen und 31 Arbeitstage in zwei Spalten
  let y = oben + Math.ceil((erster + anzahl) / 7) * h + 26;
  s.text(`Liste der Arbeitstage (${arbeit.length})`, 40, y, { g: 12, fett: true });
  y += 8;
  arbeit.forEach(([k, w, f], i) => {
    const l = 40 + Math.floor(i / 16) * 262, v = y + (i % 16) * 14;
    s.text(punktDatum(k), l, v + 10, { g: 9.5 }); s.text(w, l + 58, v + 10, { g: 9.5 });
    s.marken(f, l + 120, v + .5); s.text(firma(f), l + (f === 3 ? 151 : 137), v + 10, { g: 9.5, max: f === 3 ? 98 : 112 });
  });
  if (!arbeit.length) s.text("Keine Arbeitstage eingetragen.", 40, y + 10, { g: 9.5, farbe: GRAU });

  y += Math.max(1, Math.min(16, arbeit.length)) * 14 + 14;
  s.linie(40, y, 555, y);
  const zeile = (t, n, i, fett) => { s.text(t, 40, y + 20 + i * 16, { fett, max: 190 }); s.text(n, 262, y + 20 + i * 16, { fett, an: "rechts" }) };
  zeile(firma(1), sum.a, 0); zeile(firma(2), sum.b, 1); zeile("davon beide am selben Tag", sum.beide, 2); zeile("Gesamt im Monat", sum.gesamt, 3, true);
  s.text(`Stand vom 01.01. bis ${zwei(anzahl)}.${zwei(m + 1)}.${jahr}`, 302, y + 20, { farbe: GRAU });
  s.text(`${stand} von ${daten.limit} Tagen`, 302, y + 43, { g: 18, fett: true });
  s.text(`Resttage: ${daten.limit - stand}`, 302, y + 64, { g: 13, fett: true });
  return s.fertig();
}

function jahresPdf() {
  const s = neueSeite(), j = imJahr(), rechts = [205, 290, 350, 410, 485, 555];
  kopf(s, `Arbeitstage ${jahr}`);
  const zeile = (werte, v, o = {}) => { s.text(werte[0], 46, v, o); werte.slice(1).forEach((w, i) => s.text(w, rechts[i] - 6, v, { ...o, an: "rechts", max: i < 2 ? 80 : 90 })) };
  s.flaeche(40, 126, 515, 36, "#dfe6ea");
  zeile(["Monat", firma(1), firma(2), "Beide", "Gesamt", "Summe seit", "Rest bis"], 141, { g: 9.5, fett: true });
  s.text("Jahresbeginn", 479, 154, { g: 9.5, fett: true, an: "rechts" }); s.text("Limit", 549, 154, { g: 9.5, fett: true, an: "rechts" });
  [1, 2].forEach(f => s.marke(f, rechts[f - 1] - 18, 146));
  MONATE.forEach((name, i) => {
    const m = imMonat(i), bis = bisMonat(i).gesamt, v = 162 + i * 28;
    if (i % 2) s.flaeche(40, v, 515, 28, "#f4f6f8");
    zeile([name, m.a, m.b, m.beide, m.gesamt, bis, daten.limit - bis], v + 18, { g: 11 });
    s.linie(40, v + 28, 555, v + 28);
  });
  s.flaeche(40, 498, 515, 32, "#dfe6ea");
  zeile(["Jahressumme", j.a, j.b, j.beide, j.gesamt, j.gesamt, daten.limit - j.gesamt], 518, { g: 11, fett: true });
  s.text(`${j.gesamt} von ${daten.limit} Tagen`, 40, 572, { g: 22, fett: true });
  s.text(`Resttage: ${daten.limit - j.gesamt}`, 40, 596, { g: 15, fett: true });
  s.text("Tage mit Arbeit bei beiden Firmen zählen in „Gesamt“ nur einmal.", 40, 620, { g: 9, farbe: GRAU });
  return s.fertig();
}
