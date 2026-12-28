"use strict";
// Bei jeder Änderung an der App VERSION erhöhen, sonst bekommen installierte Geräte das Update nicht.
// Einträge liegen im localStorage und werden hier nie angefasst.
const VERSION = 1, NAME = "arbeitstage-", CACHE = NAME + VERSION;
const DATEIEN = ["./", "app.css", "app.js", "pdf.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(NAME) && n !== CACHE).map(n => caches.delete(n)))));
});
// Nur die eigenen Dateien, zuerst aus dem Speicher
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request.mode === "navigate" ? "./" : e.request)).then(r => r || fetch(e.request)));
});
