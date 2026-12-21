/* Engelshove Bau – Entwurf. Kein Tracking, keine externen Dienste. Formulare verschicken nichts. */
(function () {
  "use strict";
  var reduziert = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Sanftes Einblenden beim Scrollen (Abschnitte, Karten, Kacheln, Phasen)
  var ziele = document.querySelectorAll("body:not(.start) .kopf .wrap > *, body:not(.start) .phase");
  if (!reduziert) {
    var offen = [];
    ziele.forEach(function (el, i) { el.classList.add("einblenden"); el.style.setProperty("--verz", ((i % 6) * 70) + "ms"); offen.push(el); });
    var pruefen = function () {
      var h = window.innerHeight || document.documentElement.clientHeight;
      offen = offen.filter(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < h * 0.94 && r.bottom > 0) { el.classList.add("sichtbar"); return false; }
        return true;
      });
      if (!offen.length) { window.removeEventListener("scroll", geplant); window.removeEventListener("resize", geplant); }
    };
    var tick = false;
    var geplant = function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; pruefen(); }); } };
    window.addEventListener("scroll", geplant, { passive: true });
    window.addEventListener("resize", geplant);
    pruefen(); setTimeout(pruefen, 300); setTimeout(pruefen, 1500);
    // Sicherheitsnetz: nach kurzer Zeit alles zeigen, was noch nicht gezeigt wurde und im Bild ist; Rest beim Scrollen
    setTimeout(function () { if (document.hidden) offen.forEach(function (el) { el.classList.add("sichtbar"); }); }, 2500);
  }

  // Menü am Handy
  var mb = document.querySelector(".menu-btn"), nav = document.querySelector(".nav");
  if (mb && nav) {
    mb.addEventListener("click", function () {
      var offen = nav.classList.toggle("offen");
      mb.setAttribute("aria-expanded", offen ? "true" : "false");
    });
  }

  // Satellitenkarte: Ein Ort zeigt alle Projekte von dort
  var sat = document.querySelector("[data-sat]");
  if (sat) {
    var knoepfe = sat.querySelectorAll(".sat-pkt,.sat-weit"), orte = sat.querySelectorAll(".sat-ort");
    knoepfe.forEach(function (b) {
      var waehlen = function () {
        knoepfe.forEach(function (x) { x.setAttribute("aria-pressed", x.dataset.ort === b.dataset.ort ? "true" : "false"); });
        orte.forEach(function (o) { o.hidden = o.dataset.ort !== b.dataset.ort; });
      };
      b.addEventListener("click", waehlen); b.addEventListener("mouseenter", waehlen);
    });
  }

  // Großer Abschluss: Bild und Text erscheinen, sobald er ins Bild kommt
  var enden = document.querySelectorAll(".ende");
  if (enden.length) {
    if (reduziert || !("IntersectionObserver" in window)) enden.forEach(function (e) { e.classList.add("da"); });
    else {
      document.documentElement.classList.add("bewegt-ende");
      var ioe = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("da"); ioe.unobserve(x.target); } }); }, { threshold: .28 });
      enden.forEach(function (e) { ioe.observe(e); });
    }
  }

  // Große Ansicht für Fotos und Scans
  // Handy (05.12.2026, Leon): wischen nach links/rechts blättert, nach unten schließt; Tippen links/rechts blättert,
  // Tippen daneben schließt NICHT (nur „Schließen“); große Knöpfe unten; ein einzelnes Bild ohne Zurück/Weiter.
  // Rechner (07.12.): Zurück/Weiter als hohe Flächen links und rechts, Klick daneben schließt ebenfalls nicht.
  var lb = null, lbListe = [], lbNr = 0;
  var grob = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  var lbZeige = function (n) {
    lbNr = (n + lbListe.length) % lbListe.length;
    lb.querySelector("img").src = lbListe[lbNr].href;
    var t = lbListe[lbNr].dataset.t;
    lb.querySelector(".lb-t").textContent = (t ? t + " · " : "") + (lbListe.length > 1 ? (lbNr + 1) + " / " + lbListe.length : "");
  };
  var lbZu = function () { if (lb) { lb.remove(); lb = null; document.documentElement.style.overflow = ""; } };
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-lb]");
    if (!a) return;
    e.preventDefault();
    // Gruppe: eine Fotostrecke oder die Bilder eines Projekts (data-lbg, dort liegen die weiteren Bilder unsichtbar bereit)
    var gruppe = a.closest("[data-lbg], .p-fotos, .g-grid, .scans"), frei = gruppe && gruppe.hasAttribute("data-lbg");
    lbListe = Array.prototype.slice.call((gruppe || document).querySelectorAll("a[data-lb]")).filter(function (x) { return frei || x.offsetParent !== null; });
    if (lbListe.indexOf(a) < 0) lbListe = [a];
    lb = document.createElement("div"); lb.className = "lb" + (lbListe.length < 2 ? " lb-eins" : "") + (grob ? " lb-touch" : "");
    lb.setAttribute("role", "dialog"); lb.setAttribute("aria-label", "Bild groß");
    lb.innerHTML = '<img alt=""><span class="lb-t"></span><button type="button" class="lb-zu">Schließen</button><button type="button" class="lb-z" aria-label="Vorheriges Bild"><i aria-hidden="true">‹</i> Zurück</button><button type="button" class="lb-v" aria-label="Nächstes Bild">Weiter <i aria-hidden="true">›</i></button>' + (grob && lbListe.length > 1 ? '<span class="lb-tipp" aria-hidden="true">Wischen zum Blättern</span>' : "");
    document.body.appendChild(lb); document.documentElement.style.overflow = "hidden";
    lbZeige(lbListe.indexOf(a));
    if (window.lzEreignis) window.lzEreignis('tat', 'Bildansicht', (a.dataset.t || a.getAttribute('aria-label') || '').slice(0, 60));
    lb.addEventListener("click", function (x) {
      var k = x.target.closest ? x.target.closest("button") : null;
      if (k && k.classList.contains("lb-v")) lbZeige(lbNr + 1);
      else if (k && k.classList.contains("lb-z")) lbZeige(lbNr - 1);
      else if (k && k.classList.contains("lb-zu")) lbZu();
      // Klick daneben schließt nie (07.12., Leon): linkes Drittel zurück, rechtes Drittel weiter, Mitte tut nichts
      else if (lbListe.length > 1 && x.clientX < innerWidth * 0.34) lbZeige(lbNr - 1);
      else if (lbListe.length > 1 && x.clientX > innerWidth * 0.66) lbZeige(lbNr + 1);
    });
    var sx = null, sy = 0;
    lb.addEventListener("touchstart", function (t) { if (t.touches.length !== 1) { sx = null; return; } sx = t.touches[0].clientX; sy = t.touches[0].clientY; }, { passive: true });
    lb.addEventListener("touchend", function (t) {
      if (sx === null) return;
      var p = t.changedTouches[0], dx = p.clientX - sx, dy = p.clientY - sy; sx = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) { t.preventDefault(); if (lbListe.length > 1) lbZeige(lbNr + (dx < 0 ? 1 : -1)); }
      else if (dy > 110 && dy > Math.abs(dx) * 1.5) { t.preventDefault(); lbZu(); }
    }, { passive: false });
  });
  document.addEventListener("keydown", function (e) {
    if (!lb) return;
    if (e.key === "Escape") lbZu(); else if (e.key === "ArrowRight") lbZeige(lbNr + 1); else if (e.key === "ArrowLeft") lbZeige(lbNr - 1);
  });

  // Sprung zu einem Eintrag (#p-bentheim usw.): mittig zeigen. Die Seite ändert beim Laden noch ihre Höhe,
  // deshalb wird bis zu drei Sekunden nachgeführt, solange man nicht selbst scrollt.
  var mitteZeigen = function () {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id || id.indexOf("=") > -1) return;
    var el = document.getElementById(id);
    if (!el || !el.matches(".karte, .pr-karte, .pr-held, [data-mitte]")) return;
    var aus = false, stopp = function () { aus = true; };
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (ev) { window.addEventListener(ev, stopp, { once: true, passive: true }); });
    var setzen = function () {
      if (aus) return;
      var kopf = document.querySelector(".top"), k = kopf ? Math.max(0, kopf.getBoundingClientRect().bottom) : 0;
      var r = el.getBoundingClientRect(), platz = innerHeight - k;
      var y = scrollY + r.top - k - Math.max(12, (platz - r.height) / 2);
      window.scrollTo(0, Math.max(0, Math.round(y)));
    };
    setzen(); requestAnimationFrame(setzen);
    [250, 700, 1400, 2200, 3000].forEach(function (ms) { setTimeout(setzen, ms); });
    window.addEventListener("load", setzen, { once: true });
    setTimeout(stopp, 3100);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mitteZeigen); else mitteZeigen();
  window.addEventListener("hashchange", mitteZeigen);

  // Projektfilter
  var filter = document.querySelector("[data-filter]");
  if (filter) {
    var karten = Array.prototype.slice.call(document.querySelectorAll(".karte[data-art]"));
    var treffer = document.querySelector(".treffer");
    var aktiv = { art: "alle", ort: "alle" };
    var anwenden = function () {
      var n = 0;
      karten.forEach(function (k) {
        var ok = (aktiv.art === "alle" || k.dataset.art === aktiv.art) && (aktiv.ort === "alle" || k.dataset.ort === aktiv.ort);
        k.hidden = !ok; if (ok) n++;
      });
      if (treffer) treffer.textContent = n === 1 ? "1 Projekt" : n + " Projekte";
    };
    filter.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-wert]"); if (!b) return;
      var gruppe = b.dataset.gruppe;
      filter.querySelectorAll('button[data-gruppe="' + gruppe + '"]').forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", "true");
      aktiv[gruppe] = b.dataset.wert; anwenden();
    });
    // Ort aus der Karte oder aus dem Link (#ort=rheine)
    var h = location.hash.match(/ort=([a-z-]+)/);
    if (h) { var btn = filter.querySelector('button[data-gruppe="ort"][data-wert="' + h[1] + '"]'); if (btn) btn.click(); }
    anwenden();
  }

  // Galerien: alle Fotos zeigen
  document.querySelectorAll("[data-mehr]").forEach(function (b) {
    b.addEventListener("click", function () {
      b.closest(".galerie").querySelectorAll(".g-item[hidden]").forEach(function (f) { f.hidden = false; });
      b.parentNode.remove();
    });
  });

  // Formulare mit Weichen
  var geladen = Date.now();
  document.querySelectorAll("form[data-demo]").forEach(function (form) {
    var weichen = form.querySelectorAll("[data-weiche]");
    var radios = form.querySelectorAll('input[name="thema"]');
    var thema = function () {
      var el = form.querySelector('input[name="thema"]:checked') || form.querySelector('input[name="thema"][type="hidden"]');
      return el ? el.value : "";
    };
    var zeigen = function () {
      var wert = thema();
      weichen.forEach(function (w) { w.classList.toggle("aktiv", w.dataset.weiche === wert); });
    };
    radios.forEach(function (r) { r.addEventListener("change", zeigen); });
    // Vorwahl aus Link: ?thema=energie oder #thema=bewerbung
    var m = (location.search + location.hash).match(/thema=([a-z-]+)/);
    if (m) { var r = form.querySelector('input[name="thema"][value="' + m[1] + '"]'); if (r) { r.checked = true; } }
    var s = (location.search + location.hash).match(/stelle=([a-z-]+)/);
    if (s) { var st = form.querySelector('input[name="stelle"][value="' + s[1] + '"]'); if (st) st.checked = true; }
    var ar = (location.search + location.hash).match(/art=([a-z-]+)/);
    if (ar) { var at = form.querySelector('input[name="art"][value="' + ar[1] + '"]'); if (at) at.checked = true; }
    zeigen();

    // Unterlagen: mehrere Dateien, nacheinander auswählbar, mit Liste zum Entfernen (zusammen höchstens 25 MB, mehr trägt eine E-Mail nicht)
    var dz = form.querySelector("[data-dateien]"), dateien = [], malen = function () {};
    if (dz) {
      var wahl = dz.querySelector('input[type="file"]'), liste = dz.querySelector(".datei-liste"), dFehler = dz.querySelector(".fehler"), dKnopf = dz.querySelector(".datei-knopf");
      var MAX_GESAMT = 25 * 1024 * 1024, MAX_ANZAHL = 10;
      var gross = function (n) { return n >= 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; };
      dz.classList.add("js");
      malen = function () {
        liste.textContent = "";
        dateien.forEach(function (d, i) {
          var li = document.createElement("li"), n = document.createElement("span"), g = document.createElement("small"), b = document.createElement("button");
          n.textContent = d.name; g.textContent = gross(d.size);
          b.type = "button"; b.textContent = "Entfernen"; b.setAttribute("aria-label", d.name + " entfernen");
          b.addEventListener("click", function () { dateien.splice(i, 1); dFehler.textContent = ""; dz.classList.remove("ungueltig"); malen(); });
          li.appendChild(n); li.appendChild(g); li.appendChild(b); liste.appendChild(li);
        });
        if (dKnopf) dKnopf.textContent = dateien.length ? "Weitere Datei hinzufügen" : "Dateien auswählen";
      };
      wahl.addEventListener("change", function () {
        var meldung = "";
        Array.prototype.forEach.call(wahl.files, function (d) {
          var summe = dateien.reduce(function (s, x) { return s + x.size; }, 0);
          if (!/\.(pdf|jpe?g|png)$/i.test(d.name)) { meldung = "Bitte nur PDF, JPG oder PNG auswählen."; return; }
          if (dateien.some(function (x) { return x.name === d.name && x.size === d.size; })) return;
          if (dateien.length >= MAX_ANZAHL) { meldung = "Mehr als " + MAX_ANZAHL + " Dateien gehen nicht."; return; }
          if (summe + d.size > MAX_GESAMT) { meldung = "Zusammen sind höchstens 25 MB möglich. Größere Unterlagen bitte per E-Mail an info@engelshove.de."; return; }
          dateien.push(d);
        });
        wahl.value = ""; dFehler.textContent = meldung; dz.classList.toggle("ungueltig", !!meldung); malen();
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var tel = form.querySelector('input[name="telefon"]'), mail = form.querySelector('input[name="email"]');
      var feld = form.querySelector(".feld.rueck"), nurMail = thema() === "bewerbung";
      // Bewerbung: E-Mail ist Pflicht. Alles andere: Telefon oder E-Mail.
      var ok = nurMail ? (mail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim())) : ((tel && tel.value.trim()) || (mail && mail.value.trim()));
      if (feld) { var ft = feld.querySelector(".fehler"); if (ft) ft.textContent = nurMail ? "Für eine Bewerbung bitte eine gültige E-Mail-Adresse eintragen." : "Bitte Telefon oder E-Mail angeben."; feld.classList.toggle("ungueltig", !ok); }
      if (!ok) { ((nurMail ? mail : tel) || mail).focus(); return; }
      var best = form.querySelector(".bestaetigung");
      // Echter Versand, sobald das Formular ein Ziel hat (data-ziel). Ohne Ziel bleibt es bei der Vorschau unten.
      if (form.dataset.ziel) {
        var knopf = form.querySelector('button[type="submit"]'), alt = knopf.textContent, meldung = form.querySelector(".form-fehler");
        if (!meldung) { meldung = document.createElement("p"); meldung.className = "form-fehler"; meldung.setAttribute("role", "alert"); knopf.parentNode.insertBefore(meldung, knopf.nextSibling); }
        var daten = new FormData(form);
        if (dz) { daten.delete("unterlagen"); dateien.forEach(function (d) { daten.append("unterlagen", d, d.name); }); }
        daten.set("thema", thema()); daten.set("dauer", String(Date.now() - geladen)); daten.set("seite", location.pathname.split("/").pop() || "index.html");
        daten.set("id", form.dataset.id || (form.dataset.id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "00000000-0000-4000-8000-" + String(Date.now()).slice(-12)));
        knopf.disabled = true; knopf.textContent = "Wird gesendet …"; meldung.textContent = "";
        fetch(form.dataset.ziel, { method: "POST", body: daten }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (x) {
          knopf.disabled = false; knopf.textContent = alt;
          if (!x.ok) { meldung.textContent = (x.j && x.j.errors && (x.j.errors.telefon || x.j.errors.email || x.j.errors.unterlagen || x.j.errors.lebenslauf)) || (x.j && x.j.error) || "Das hat leider nicht geklappt. Bitte rufen Sie uns an: 05973 / 90 923 0."; return; }
          form.dataset.id = "";
          if (best) { var tx = best.querySelector("[data-text]"); if (tx) tx.textContent = thema() === "bewerbung" ? "Ihre Bewerbung ist bei uns. Wir melden uns bei Ihnen." : "Ihre Nachricht ist bei uns. Wir melden uns bei Ihnen."; best.classList.add("sichtbar"); best.setAttribute("tabindex", "-1"); best.focus(); }
          if (window.lzZaehl) window.lzZaehl('ab');
          form.reset(); dateien.length = 0; malen(); zeigen();
        }).catch(function () { knopf.disabled = false; knopf.textContent = alt; meldung.textContent = "Keine Verbindung. Bitte noch einmal versuchen oder anrufen: 05973 / 90 923 0."; });
        return;
      }
      if (best) {
        var text = best.querySelector("[data-text]");
        if (text) {
          var texte = {
            bauvorhaben: "In der fertigen Seite landet Ihre Anfrage mit diesen Eckdaten bei Engelshove Bau, und Sie bekommen eine Kopie per E-Mail. Das Büro meldet sich bei Ihnen.",
            energie: "In der fertigen Seite geht Ihre Anfrage zur Energie-Beratung an Engelshove Bau, mit Kopie an Sie. Das Büro meldet sich bei Ihnen.",
            frage: "In der fertigen Seite geht Ihre Nachricht an info@engelshove.de, mit Kopie an Sie.",
            bewerbung: "In der fertigen Seite geht Ihre Bewerbung an info@engelshove.de. Sie bekommen eine Eingangsbestätigung, das Büro meldet sich bei Ihnen."
          };
          text.textContent = texte[thema()] || texte.frage;
        }
        best.classList.add("sichtbar"); best.setAttribute("tabindex", "-1"); best.focus();
      }
    });
  });

  // Kacheln, die eine Formular-Option vorwählen (data-vorwahl="thema=energie")
  document.querySelectorAll("[data-vorwahl]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      var ziel = document.querySelector(a.getAttribute("href").split("?")[0].split("#")[0] || "x");
      var form = document.querySelector("form[data-demo]");
      if (!form) return; // Link führt auf die Kontaktseite, dort wird vorgewählt
      var kv = a.dataset.vorwahl.split("=");
      var r = form.querySelector('input[name="' + kv[0] + '"][value="' + kv[1] + '"]');
      if (r) { e.preventDefault(); r.checked = true; r.dispatchEvent(new Event("change")); form.scrollIntoView({ behavior: reduziert ? "auto" : "smooth" }); }
    });
  });

  // Aktuelle Seite im Menü
  var pfad = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav a").forEach(function (a) {
    // Sprungmarken (Team auf der Startseite) nie als aktuelle Seite markieren (Leon 21.12.); /neu-Links über den letzten Pfadteil vergleichen
    var h = a.getAttribute("href") || "";
    if (h.indexOf("#") > -1) return;
    if ((h.split("?")[0].split("/").pop() || "index.html") === pfad) a.setAttribute("aria-current", "page");
  });
})();

/* ---------- Besucherzählung ohne Cookies (seit 07.12.2026, Nachbau von leonossendorf.de) ----------
   Zählt je Seitenaufruf: Seite, Herkunft, Gerät, wie weit gelesen wurde, letzter erreichter Abschnitt, ob das Formular begonnen
   oder abgeschickt und ob Telefon, WhatsApp oder E-Mail angeklickt wurde. Formularinhalte werden nie übertragen.
   Es wird dafür nichts auf dem Gerät gespeichert oder ausgelesen, außer dem Schalter „nicht mitzählen“ (stat-aus), den jemand selbst gesetzt hat.
   Die Kennung eines Aufrufs entsteht bei jedem Laden neu und lebt nur im Arbeitsspeicher. Empfänger ist ein eigener Dienst bei Cloudflare
   (Engelshove/tools/worker/zaehler.js, Worker engelshove-zaehler), der die IP-Adresse nicht speichert. Abschnitte: data-ab, sonst data-k, id oder erste Überschrift eines <section>. */
(function () {
  var Z = 'https://engelshove-zaehler.leon-ossendorf.workers.dev/z';
  /* Widerspruch gegen die Zählung (Knopf in der Datenschutzerklärung) */
  var wKnopf = document.querySelector('[data-zaehlung]');
  if (wKnopf) {
    var wAus = function () { try { return !!localStorage.getItem('stat-aus'); } catch (e) { return false; } };
    var wText = function () { wKnopf.textContent = wAus() ? 'Zählung auf diesem Gerät wieder erlauben' : 'Auf diesem Gerät nicht mitzählen'; wKnopf.setAttribute('aria-pressed', wAus() ? 'true' : 'false'); };
    wKnopf.addEventListener('click', function () { try { if (wAus()) localStorage.removeItem('stat-aus'); else localStorage.setItem('stat-aus', '1'); } catch (e) {} wText(); });
    wText();
  }
  if (['www.engelshove.de', 'engelshove.de'].indexOf(location.hostname) < 0) return;
  /* Eigene Geräte ausnehmen: einmal eine beliebige Seite mit ?zaehlung=aus öffnen (wieder zählen: ?zaehlung=an). Derselbe Schalter wie in der Datenschutzerklärung. */
  var zw = /[?&]zaehlung=(aus|an)\b/.exec(location.search);
  if (zw) {
    try { if (zw[1] === 'aus') localStorage.setItem('stat-aus', '1'); else localStorage.removeItem('stat-aus'); } catch (e) {}
    var zh = document.createElement('p');
    zh.setAttribute('role', 'status');
    zh.style.cssText = 'position:fixed;left:50%;bottom:1.2rem;transform:translateX(-50%);z-index:99;margin:0;max-width:calc(100% - 2rem);background:#131416;color:#fff;font:600 1rem/1.35 system-ui,sans-serif;padding:.9rem 1.3rem;border-radius:.9rem;box-shadow:0 1rem 2.5rem rgba(0,0,0,.35)';
    zh.textContent = zw[1] === 'aus' ? 'Dieses Gerät wird ab jetzt nicht mehr mitgezählt.' : 'Dieses Gerät wird wieder mitgezählt.';
    document.body.appendChild(zh);
  }
  /* Nie gezählt: die Auswertung selbst und interne Testseiten (/entwurf-…/, zum Beispiel /entwurf-punkte-k4x9/) */
  if (navigator.webdriver || window.top !== window.self || /^\/(statistik\/|entwurf-)/.test(location.pathname)) return;
  try { if (localStorage.getItem('stat-aus')) return; } catch (e) {}
  var id = '';
  try { var z = new Uint8Array(12); crypto.getRandomValues(z); for (var i = 0; i < z.length; i++) id += (z[i] < 16 ? '0' : '') + z[i].toString(16); }
  catch (e) { id = (Math.random().toString(36) + Math.random().toString(36)).replace(/[^a-z0-9]/g, '').slice(0, 24); }
  if (id.length < 16) return;
  function schick(o) {
    o.i = id;
    var t = JSON.stringify(o);
    try { fetch(Z, { method: 'POST', body: t, keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'text/plain' } }).catch(function () {}); }
    catch (e) { try { navigator.sendBeacon(Z, t); } catch (e2) {} }
  }
  var q = new URLSearchParams(location.search), ref = '';
  try { if (document.referrer) ref = new URL(document.referrer).hostname; } catch (e) {}
  schick({ e: 'auf', p: location.pathname, r: ref, a: q.has('gclid') || q.has('gbraid') || q.has('wbraid') || q.has('gad_source') ? 1 : 0,
    us: (q.get('utm_source') || '').slice(0, 60), um: (q.get('utm_medium') || '').slice(0, 60), uc: (q.get('utm_campaign') || q.get('gad_campaignid') || '').slice(0, 80) });

  /* Abschnitte der Seite: data-ab, sonst data-k, id oder erste Überschrift eines Abschnitts */
  function abschnitte() { return document.querySelectorAll('[data-ab], main section'); }
  function abNameVon(el) {
    if (!el) return '';
    var n = el.getAttribute('data-ab') || el.getAttribute('data-k') || el.id || '';
    if (!n) { var h = el.querySelector('h1, h2, h3'); n = h ? (h.textContent || '').replace(/\s+/g, ' ').trim() : (el.getAttribute('aria-label') || ''); }
    return n.slice(0, 60);
  }
  /* Lesetiefe, letzter erreichter Abschnitt und sichtbare Zeit */
  var tief = 0, gemeldet = -1, abNr = -1, abName = '', zeit = 0, seit = document.hidden ? 0 : Date.now(), letzte = 0, warte = null;
  function sekunden() { return Math.round((zeit + (seit ? Date.now() - seit : 0)) / 1000); }
  function stufe(p) { return p >= 98 ? 100 : p >= 75 ? 75 : p >= 50 ? 50 : p >= 25 ? 25 : 0; }
  function messen() {
    var h = document.documentElement, voll = h.scrollHeight - window.innerHeight;
    var p = voll < 40 ? 100 : Math.round((window.scrollY || h.scrollTop) / voll * 100);
    if (p > tief) tief = Math.min(100, p);
    var ab = abschnitte();
    for (var n = 0; n < ab.length; n++) {
      if (n > abNr && ab[n].offsetParent !== null && ab[n].getBoundingClientRect().top < window.innerHeight * .6) { abNr = n; abName = abNameVon(ab[n]); }
    }
  }
  function melden(immer) {
    messen();
    var s = stufe(tief), d = sekunden();
    if (!immer && s === gemeldet) return;
    if (immer && s === gemeldet && d - letzte < 3) return;
    gemeldet = s; letzte = d;
    schick({ e: 'stand', t: s, s: abName, d: d });
  }
  window.addEventListener('scroll', function () { if (warte) return; warte = setTimeout(function () { warte = null; melden(false); }, 400); }, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (seit) { zeit += Date.now() - seit; seit = 0; } melden(true); } else if (!seit) seit = Date.now();
  });
  window.addEventListener('pagehide', function () { melden(true); });
  setTimeout(function () { melden(false); }, 1500);

  /* Formular begonnen (erstes Feld berührt), abgeschickt (ruft das Formular oben auf), Kontaktklicks */
  var begonnen = false, geklickt = {};
  document.addEventListener('focusin', function (e) {
    var f = e.target && e.target.form;
    if (begonnen || !f || !f.elements || !f.elements.name || !f.elements.email || e.target.name === 'company' || !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    begonnen = true; schick({ e: 'form' });
  });
  window.lzZaehl = function (was) { if (was === 'ab') schick({ e: 'ab' }); };
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href]') : null, h = a ? a.getAttribute('href') : '';
    var k = /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(h) ? 'whatsapp' : /^tel:/.test(h) ? 'telefon' : /^mailto:/.test(h) ? 'mail' : '';
    if (k && !geklickt[k]) { geklickt[k] = 1; schick({ e: 'kontakt', k: k }); }
  });

  /* ---------- Tiefere Messung (Lumen 01.12.): was angeklickt wird, was hakt, wie schnell die Seite ist ----------
     Gesammelt und gebündelt geschickt (alle 8 Sekunden und beim Verlassen). Nie übertragen: Formularinhalte, markierter Text, Mausbewegungen.
     Arten: klick, leer, wut, fehler, tempo, zeit, feld, tat (Steckbrief geöffnet, Bildansicht geöffnet und geblättert), fenster, kopie, bf. */
  var stapel = [], zahlArt = {}, GRENZE = { klick: 40, leer: 15, wut: 8, fehler: 5, tat: 40, feld: 20, kopie: 5, bf: 6, tempo: 8, zeit: 30, fenster: 1 };
  function abVon(el) { var a = el && el.closest ? el.closest('[data-ab], main section') : null; return a ? abNameVon(a) : ''; }
  function ev(art, name, wert, ab) {
    zahlArt[art] = (zahlArt[art] || 0) + 1;
    if (zahlArt[art] > (GRENZE[art] || 10)) return;
    stapel.push([art, String(name == null ? '' : name).slice(0, 120), String(wert == null ? '' : wert).slice(0, 120), ab || '']);
    if (stapel.length >= 25) leeren();
  }
  function leeren() { if (!stapel.length) return; var l = stapel.splice(0, 25); schick({ e: 'ev', l: l }); }
  setInterval(leeren, 8000);
  window.lzEreignis = ev;
  function text(el) {
    var t = (el.getAttribute('aria-label') || el.innerText || el.textContent || el.getAttribute('title') || el.getAttribute('alt') || '').replace(/\s+/g, ' ').trim();
    return t.slice(0, 60) || el.tagName.toLowerCase();
  }
  function beschreibe(el) {
    var t = el.tagName.toLowerCase(), k = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.');
    var inhalt = t === 'img' ? (el.getAttribute('alt') || '').slice(0, 50) : (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50);
    return t + (k ? '.' + k : '') + (inhalt ? ' „' + inhalt + '“' : '');
  }
  function ziel(a) {
    var h = a.getAttribute('href') || '';
    if (/^tel:/.test(h)) return 'Telefon'; if (/^mailto:/.test(h)) return 'E-Mail'; if (/wa\.me|whatsapp\.com/.test(h)) return 'WhatsApp';
    if (h.charAt(0) === '#') return h;
    try { var u = new URL(h, location.href); return u.host === location.host ? u.pathname + u.hash : u.host; } catch (e) { return ''; }
  }
  var letzteKlicks = [];
  document.addEventListener('click', function (e) {
    var el = e.target; if (!el || !el.closest) return;
    var ab = abVon(el), knopf = el.closest('a[href],button,summary,label,[role=button],[role=switch],[role=tab],input[type=range],input[type=checkbox],input[type=radio],select');
    if (knopf) ev('klick', text(knopf), knopf.tagName === 'A' ? ziel(knopf) : '', ab);
    else if (!el.closest('input,textarea,[contenteditable],dialog .formular')) {
      /* Klick ins Leere: Bilder, Karten, Überschriften, Wörter, die wie ein Link aussehen könnten */
      var stil = getComputedStyle(el);
      if (el.tagName === 'IMG' || stil.cursor === 'pointer' || /^(H1|H2|H3|STRONG|B|EM|SPAN|I|SVG|PATH|PICTURE|VIDEO|FIGURE|LI)$/.test(el.tagName.toUpperCase())) ev('leer', beschreibe(el), '', ab);
    }
    /* Wutklicks: drei Klicks innerhalb einer Sekunde an fast derselben Stelle */
    var jetzt = Date.now();
    letzteKlicks = letzteKlicks.filter(function (k) { return jetzt - k.t < 1000 && Math.abs(k.x - e.clientX) < 30 && Math.abs(k.y - e.clientY) < 30; });
    letzteKlicks.push({ t: jetzt, x: e.clientX, y: e.clientY });
    if (letzteKlicks.length === 3) ev('wut', beschreibe(knopf || el), '', ab);
  }, true);
  /* Fehler im Skript (nur Meldung und Datei mit Zeile, ohne Adresse und ohne Daten) */
  window.addEventListener('error', function (e) {
    if (!e || !e.message) return;
    var datei = (e.filename || '').replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, '');
    ev('fehler', e.message, datei + ':' + (e.lineno || 0), '');
  });
  window.addEventListener('unhandledrejection', function (e) { var r = e && e.reason; ev('fehler', 'Promise: ' + (r && r.message ? r.message : String(r)).slice(0, 100), '', ''); });
  /* Bildschirm- bzw. Fenstergröße (gerundet) */
  ev('fenster', Math.round(window.innerWidth / 10) * 10 + '×' + Math.round(window.innerHeight / 10) * 10, (window.devicePixelRatio || 1).toFixed(1), '');
  /* Ladezeit: erster Inhalt, größtes Element, Verschieben beim Laden, Reaktionszeit auf Klicks */
  try {
    var nav = performance.getEntriesByType('navigation')[0];
    if (nav) setTimeout(function () { ev('tempo', 'ttfb', Math.round(nav.responseStart)); if (nav.loadEventEnd) ev('tempo', 'laden', Math.round(nav.loadEventEnd)); }, 3000);
    var lcp = 0, cls = 0, inp = 0;
    new PerformanceObserver(function (l) { l.getEntries().forEach(function (x) { lcp = Math.round(x.startTime); }); }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(function (l) { l.getEntries().forEach(function (x) { if (!x.hadRecentInput) cls += x.value; }); }).observe({ type: 'layout-shift', buffered: true });
    try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (x) { if (x.interactionId && x.duration > inp) inp = Math.round(x.duration); }); }).observe({ type: 'event', buffered: true, durationThreshold: 40 }); } catch (e) {}
    new PerformanceObserver(function (l) { l.getEntries().forEach(function (x) { if (x.name === 'first-contentful-paint') ev('tempo', 'fcp', Math.round(x.startTime)); }); }).observe({ type: 'paint', buffered: true });
    var tempoGemeldet = false;
    var tempoMelden = function () { if (tempoGemeldet) return; tempoGemeldet = true; if (lcp) ev('tempo', 'lcp', lcp); ev('tempo', 'cls', Math.round(cls * 1000)); if (inp) ev('tempo', 'inp', inp); };
    document.addEventListener('visibilitychange', function () { if (document.hidden) tempoMelden(); });
    window.addEventListener('pagehide', tempoMelden);
  } catch (e) {}
  /* Sichtbare Zeit je Abschnitt: Der Abschnitt, der die Bildschirmmitte belegt, bekommt die Zeit */
  var abZeit = {}, abReihe = [], abJetzt = null, abSeit = Date.now();
  function abTick() {
    var jetzt = Date.now();
    if (abJetzt && !document.hidden) abZeit[abJetzt] = (abZeit[abJetzt] || 0) + (jetzt - abSeit);
    abSeit = jetzt; abJetzt = null;
    if (document.hidden) return;
    var mitte = window.innerHeight / 2, alle = abschnitte();
    for (var n = alle.length - 1; n >= 0; n--) { var r = alle[n].getBoundingClientRect(); if (r.height && r.top <= mitte && r.bottom >= mitte) { abJetzt = abNameVon(alle[n]); break; } }
    if (abJetzt && abReihe.indexOf(abJetzt) < 0) abReihe.push(abJetzt);
  }
  setInterval(abTick, 1000);
  var zeitGemeldet = false;
  function zeitMelden() {
    if (zeitGemeldet) return; abTick(); zeitGemeldet = true;
    abReihe.forEach(function (n) { var s = Math.round((abZeit[n] || 0) / 1000); if (s > 0) ev('zeit', n, s, n); });
  }
  /* Formularfelder: zuletzt berührtes Feld, wenn ohne Abschicken gegangen wird; Fehlermeldungen. Nur der Feldname. */
  var letztesFeld = '', abgeschickt = false;
  document.addEventListener('focusin', function (e) { var t = e.target; if (t && t.form && t.name && t.name !== 'company' && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) letztesFeld = t.form.id + ':' + t.name; });
  document.addEventListener('invalid', function (e) { var t = e.target; if (t && t.name) ev('feld', (t.form ? t.form.id + ':' : '') + t.name, 'ungueltig', abVon(t)); }, true);
  document.addEventListener('submit', function () { abgeschickt = true; }, true);
  var alterZaehl = window.lzZaehl;
  window.lzZaehl = function (was) { if (was === 'ab') abgeschickt = true; if (alterZaehl) alterZaehl(was); };
  /* Kopieren: nur ob Telefonnummer, E-Mail-Adresse oder sonstiger Text kopiert wurde, nie der Text selbst */
  document.addEventListener('copy', function () {
    var s = String(window.getSelection ? window.getSelection() : '');
    ev('kopie', /@/.test(s) ? 'E-Mail-Adresse' : /\d[\d\s/-]{6,}/.test(s) ? 'Telefonnummer' : 'Text', '', abVon(window.getSelection && window.getSelection().anchorNode && window.getSelection().anchorNode.parentElement));
  });
  function ende() {
    zeitMelden();
    if (letztesFeld && !abgeschickt) { ev('feld', letztesFeld, 'verlassen', ''); letztesFeld = ''; }
    leeren(); leeren();
  }
  /* Am Handy kommt pagehide oft nicht: Beim Wegwechseln (App, Tab) wird alles Bisherige gemeldet */
  document.addEventListener('visibilitychange', function () { if (document.hidden) ende(); });
  window.addEventListener('pagehide', ende);
})();
