/* Steckbrief: Klick auf eine Person öffnet Foto, Funktion, Aufgaben und Kontakt (Startseite und Karriere). */
(function () {
  "use strict";
  var d = document.getElementById("tu-dialog"), q = document.getElementById("steckbrief-daten");
  if (!d || !q) return;
  var D = JSON.parse(q.textContent);
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var liste = function (titel, l) { return l && l.length ? "<h4>" + titel + "</h4><ul>" + l.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : ""; };
  var auf = function () { if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", ""); document.documentElement.classList.add("dialog-auf"); };
  var zu = function () { if (d.open && typeof d.close === "function") d.close(); else d.removeAttribute("open"); document.documentElement.classList.remove("dialog-auf"); };
  if (!d.dataset.zu) {
    d.dataset.zu = "1";
    d.querySelector(".d-zu").addEventListener("click", zu);
    d.addEventListener("click", function (e) { if (e.target === d) zu(); });
    d.addEventListener("close", function () { document.documentElement.classList.remove("dialog-auf"); });
  }
  var bild = d.querySelector(".tu-d-bild"), plan = d.querySelector(".plan"), h3 = d.querySelector("h3"), rolle = d.querySelector(".tu-d-rolle"), info = d.querySelector(".tu-d-info");
  // Ein Zuhörer für die ganze Seite: greift auch bei Knöpfen, die erst nach dem Laden entstehen oder ersetzt werden
  document.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-steckbrief]") : null;
      if (!b) return;
      ev.preventDefault();
      var n = b.getAttribute("data-steckbrief"), p = D[n] || {}, src = b.getAttribute("data-bild");
      bild.innerHTML = src ? '<img src="' + esc(src) + '" alt="' + esc(n) + '">' : '<span class="tu-leer"></span>';
      plan.textContent = p.g || ""; h3.textContent = n; rolle.textContent = p.r || "";
      var k = "";
      if (p.t) k += '<a href="tel:+49' + p.t.replace(/^0/, "").replace(/[^0-9]/g, "") + '">Telefon ' + esc(p.t) + "</a>";
      if (p.e) k += '<a href="mailto:' + esc(p.e) + '">' + esc(p.e) + "</a>";
      info.innerHTML = (p.h ? '<p class="tu-d-hinweis">' + esc(p.h) + "</p>" : "") + liste("Aufgaben", p.a) + liste("Mitglied", p.m) + (k ? '<h4>Kontakt</h4><div class="tu-d-kontakt">' + k + "</div>" : "");
      auf();
      if (window.lzEreignis) window.lzEreignis('tat', 'Steckbrief', n);
  });
})();
