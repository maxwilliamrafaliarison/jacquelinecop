// Fianarantsoa à la Belle Époque : comportements du site (sans dépendance).
(function () {
  "use strict";
  var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // En-tête : transparent sur la photo d'ouverture, plein ensuite.
  var entete = document.getElementById("entete");
  var ouverture = document.querySelector(".ouverture");
  function majEntete() {
    if (!entete || entete.classList.contains("entete--plein")) return;
    var seuil = ouverture ? ouverture.offsetHeight - 90 : 40;
    entete.classList.toggle("est-plein", window.scrollY > seuil);
  }
  window.addEventListener("scroll", majEntete, { passive: true });
  majEntete();

  // Menu du téléphone.
  var burger = document.getElementById("burger");
  function fermerMenu() {
    document.body.classList.remove("menu-ouvert");
    if (burger) { burger.setAttribute("aria-expanded", "false"); burger.setAttribute("aria-label", "Ouvrir le menu"); }
  }
  if (burger) {
    burger.addEventListener("click", function () {
      var ouvert = document.body.classList.toggle("menu-ouvert");
      burger.setAttribute("aria-expanded", ouvert ? "true" : "false");
      burger.setAttribute("aria-label", ouvert ? "Fermer le menu" : "Ouvrir le menu");
    });
    document.querySelectorAll("#nav a").forEach(function (a) { a.addEventListener("click", fermerMenu); });
  }

  // Apparition douce au défilement.
  var aApparaitre = document.querySelectorAll(".apparait");
  if ("IntersectionObserver" in window && !reduit) {
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("est-visible"); obs.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px" });
    aApparaitre.forEach(function (el) { obs.observe(el); });
  } else {
    aApparaitre.forEach(function (el) { el.classList.add("est-visible"); });
  }

  // Rail des récits : flèches.
  var rail = document.getElementById("rail");
  document.querySelectorAll("[data-rail]").forEach(function (b) {
    b.addEventListener("click", function () {
      var carte = rail.querySelector(".carte");
      var pas = carte ? carte.getBoundingClientRect().width + 28 : 320;
      rail.scrollBy({ left: pas * Number(b.dataset.rail), behavior: reduit ? "auto" : "smooth" });
    });
  });

  // Défilé de l'accueil : la rangée est doublée pour une boucle sans couture.
  document.querySelectorAll("[data-defile]").forEach(function (rangee) {
    Array.prototype.slice.call(rangee.children).forEach(function (fig) {
      var copie = fig.cloneNode(true);
      copie.setAttribute("aria-hidden", "true");
      copie.removeAttribute("tabindex");
      rangee.appendChild(copie);
    });
  });

  // Lieux de l'accueil : la photo change avec le lieu choisi.
  var visuel = document.querySelector("[data-lieux-visuel]");
  document.querySelectorAll("[data-lieux] button").forEach(function (b) {
    function choisir() {
      document.querySelectorAll("[data-lieux] button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", "true");
      var ancienne = visuel.querySelector("img.est-visible");
      if (ancienne && ancienne.getAttribute("src") === b.dataset.img) return;
      var img = new Image();
      img.alt = "";
      img.src = b.dataset.img;
      visuel.insertBefore(img, visuel.querySelector("p"));
      requestAnimationFrame(function () { requestAnimationFrame(function () { img.classList.add("est-visible"); }); });
      if (ancienne) { ancienne.classList.remove("est-visible"); setTimeout(function () { ancienne.remove(); }, 1000); }
      visuel.querySelector("p").textContent = b.dataset.legende;
    }
    b.addEventListener("click", choisir);
    b.addEventListener("mouseenter", choisir);
  });

  // Léger effet de profondeur sur les bandeaux photo.
  var parallaxes = document.querySelectorAll("[data-parallaxe]");
  if (parallaxes.length && !reduit) {
    var tic = false;
    window.addEventListener("scroll", function () {
      if (tic) return;
      tic = true;
      requestAnimationFrame(function () {
        parallaxes.forEach(function (img) {
          var r = img.parentElement.getBoundingClientRect();
          var p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
          img.style.transform = "translateY(" + (p * -8).toFixed(2) + "%)";
        });
        tic = false;
      });
    }, { passive: true });
  }

  // ---------- Visionneuse ----------
  // Toute figure [data-grand] s'ouvre en grand ; on navigue parmi les figures visibles du même ensemble.
  var vis = document.getElementById("visionneuse");
  if (vis) {
    var visImg = vis.querySelector("img");
    var visNum = vis.querySelector("[data-vis-num]");
    var visLeg = vis.querySelector("[data-vis-legende]");
    var visPlus = vis.querySelector("[data-vis-plus]");
    var liste = [], pos = 0, dernierFocus = null;

    function figuresDe(fig) {
      var groupe = fig.closest("[data-ensemble]") || document;
      return Array.prototype.filter.call(groupe.querySelectorAll("figure[data-grand]"), function (f) {
        return !f.hidden && f.getAttribute("aria-hidden") !== "true" && f.offsetParent !== null;
      });
    }
    function montrer(i) {
      pos = (i + liste.length) % liste.length;
      var f = liste[pos], d = f.dataset;
      visImg.src = d.grand;
      visImg.alt = d.legende || "";
      visNum.textContent = d.num || "";
      visLeg.textContent = d.legende || "";
      visPlus.innerHTML = "";
      if (d.inscription) {
        var s = document.createElement("small");
        s.textContent = "Inscription sur le tirage : " + d.inscription;
        visPlus.appendChild(s);
      }
      if (d.chapitre) {
        var a = document.createElement("a");
        a.href = d.chapitreUrl; a.textContent = "Dans le récit : " + d.chapitre;
        var sm = document.createElement("small"); sm.appendChild(a); visPlus.appendChild(sm);
      }
      var navs = vis.querySelectorAll(".vis-prec, .vis-suiv");
      navs.forEach(function (b) { b.hidden = liste.length < 2; });
      if (liste.length > 1) {
        var suiv = liste[(pos + 1) % liste.length];
        var pre = new Image(); pre.src = suiv.dataset.grand;
      }
    }
    function ouvrir(fig) {
      liste = figuresDe(fig);
      dernierFocus = document.activeElement;
      montrer(Math.max(0, liste.indexOf(fig)));
      vis.classList.add("est-ouverte");
      document.body.style.overflow = "hidden";
      vis.querySelector(".vis-fermer").focus();
    }
    function fermer() {
      vis.classList.remove("est-ouverte");
      document.body.style.overflow = "";
      visImg.removeAttribute("src");
      if (dernierFocus) dernierFocus.focus();
    }
    document.addEventListener("click", function (e) {
      var fig = e.target.closest("figure[data-grand]");
      if (fig && !vis.contains(fig)) { e.preventDefault(); ouvrir(fig); }
    });
    document.addEventListener("keydown", function (e) {
      var fig = e.target.closest && e.target.closest("figure[data-grand]");
      if (fig && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); ouvrir(fig); return; }
      if (!vis.classList.contains("est-ouverte")) return;
      if (e.key === "Escape") fermer();
      if (e.key === "ArrowRight") montrer(pos + 1);
      if (e.key === "ArrowLeft") montrer(pos - 1);
    });
    vis.querySelector(".vis-fermer").addEventListener("click", fermer);
    vis.querySelector(".vis-prec").addEventListener("click", function (e) { e.stopPropagation(); montrer(pos - 1); });
    vis.querySelector(".vis-suiv").addEventListener("click", function (e) { e.stopPropagation(); montrer(pos + 1); });
    vis.addEventListener("click", function (e) { if (e.target === vis || e.target.classList.contains("visionneuse__cadre")) fermer(); });
    // Glisser du doigt pour changer de photo.
    var x0 = null;
    vis.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    vis.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) montrer(pos + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  // ---------- Photothèque : thèmes et recherche ----------
  var planche = document.querySelector("[data-planche]");
  if (planche) {
    var figures = Array.prototype.slice.call(planche.querySelectorAll("figure"));
    var boutons = document.querySelectorAll("[data-theme-filtre]");
    var champ = document.querySelector("[data-recherche]");
    var compte = document.querySelector("[data-compte]");
    var aucun = document.querySelector("[data-aucun]");
    var theme = "tout";
    function normaliser(t) { return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
    figures.forEach(function (f) { f._texte = normaliser(f.dataset.num + " " + f.dataset.legende + " " + (f.dataset.inscription || "")); });
    function appliquer() {
      var q = normaliser(champ.value.trim()).replace(/^jj\s*-?\s*/, "");
      var n = 0;
      figures.forEach(function (f) {
        var ok = (theme === "tout" || f.dataset.theme === theme) && (!q || f._texte.indexOf(q) !== -1);
        f.hidden = !ok; if (ok) n++;
      });
      compte.textContent = n + (n > 1 ? " photographies" : " photographie");
      aucun.hidden = n !== 0;
    }
    boutons.forEach(function (b) {
      b.addEventListener("click", function () {
        theme = b.dataset.themeFiltre;
        boutons.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        appliquer();
        try { history.replaceState(null, "", theme === "tout" ? location.pathname : "#" + theme); } catch (e) {}
      });
    });
    champ.addEventListener("input", appliquer);
    var h = location.hash.slice(1);
    if (h) {
      var b = document.querySelector('[data-theme-filtre="' + h + '"]');
      if (b) b.click();
      else {
        var cible = document.getElementById(h);
        if (cible && cible.matches("figure[data-grand]")) setTimeout(function () { cible.scrollIntoView({ block: "center" }); cible.click(); }, 300);
      }
    }
    appliquer();
  }

  // ---------- La ville : carte Leaflet ----------
  var carteEl = document.getElementById("carte-ville");
  if (carteEl && window.L && window.LIEUX) {
    var carte = L.map(carteEl, { scrollWheelZoom: false }).setView([-21.4418, 47.0858], 15);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18, attribution: "© les contributeurs d'OpenStreetMap"
    }).addTo(carte);
    var icone = L.divIcon({ className: "", html: '<span style="display:block;width:14px;height:14px;border-radius:50%;background:#2F4A3A;border:2px solid #F6F1E7;box-shadow:0 0 0 1px #A8854A"></span>', iconSize: [14, 14], iconAnchor: [7, 7] });
    var bornes = [];
    window.LIEUX.forEach(function (l) {
      var m = L.marker([l.lat, l.lng], { icon: icone, title: l.titre }).addTo(carte);
      m.bindPopup("<b></b><a></a>");
      m.on("popupopen", function (e) {
        var c = e.popup.getElement().querySelector(".leaflet-popup-content");
        c.querySelector("b").textContent = l.titre;
        var a = c.querySelector("a"); a.href = "#" + l.ancre; a.textContent = "Lire la notice";
      });
      bornes.push([l.lat, l.lng]);
    });
    carte.fitBounds(bornes, { padding: [30, 30] });
  }

  // ---------- Chronologie : récit au défilement ----------
  // Une scène fixe ; chaque tranche de défilement montre une date. En bas, une frise des années
  // cliquables, deux boutons et un guide ; le clavier et le glissement du doigt marchent aussi.
  // Sans mouvement réduit seulement, et si chaque date tient à l'écran : sinon la frise simple reste.
  var temps = document.querySelector("[data-temps]");
  if (temps && !reduit && window.requestAnimationFrame) {
    var scene = temps.querySelector(".temps__scene");
    var etapes = Array.prototype.slice.call(temps.querySelectorAll(".temps__item"));
    var n = etapes.length, actif = -1, attente = false, animCompteur = null, p = 0;
    var survol = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var tactile = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    var texteDe = function (et, sel) { var el = et.querySelector(sel); return el ? el.textContent.trim() : ""; };

    var nav = document.createElement("nav");
    nav.className = "temps__nav";
    nav.setAttribute("aria-label", "Parcourir les dates");
    nav.innerHTML = '<button type="button" class="temps__fleche temps__fleche--prec">Précédente</button>' +
      '<div class="temps__piste"><div class="temps__rangee"><div class="temps__fil"><span class="temps__rempli"></span></div></div></div>' +
      '<button type="button" class="temps__fleche temps__fleche--suiv">Suivante</button>';
    var piste = nav.querySelector(".temps__piste"), rangee = nav.querySelector(".temps__rangee");
    var rempli = nav.querySelector(".temps__rempli");
    var prec = nav.querySelector(".temps__fleche--prec"), suiv = nav.querySelector(".temps__fleche--suiv");
    prec.setAttribute("aria-label", "Date précédente");
    suiv.setAttribute("aria-label", "Date suivante");
    var ans = etapes.map(function (et, k) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "temps__an";
      b.innerHTML = "<span></span>";
      b.firstChild.textContent = et.dataset.annee;
      b.setAttribute("aria-label", texteDe(et, ".temps__date") + " : " + texteDe(et, "h2"));
      b.addEventListener("click", function () { aller(k); });
      rangee.appendChild(b);
      return b;
    });
    prec.addEventListener("click", function () { aller(actif - 1); });
    suiv.addEventListener("click", function () { aller(actif + 1); });
    scene.appendChild(nav);

    // Carte d'aperçu : une seule, déplacée au-dessus de l'année survolée.
    var apercu = null;
    if (survol) {
      apercu = document.createElement("div");
      apercu.className = "temps__apercu";
      apercu.setAttribute("aria-hidden", "true");
      nav.appendChild(apercu);
      var cacher = function () { apercu.classList.remove("est-visible"); };
      ans.forEach(function (b, k) {
        var montrer = function () {
          var et = etapes[k], v = et.dataset.vignette;
          apercu.innerHTML = (v ? '<img class="temps__apercu-image" alt="">' : '<span class="temps__apercu-plaque"></span>') + "<small></small><strong></strong>";
          if (v) apercu.firstChild.src = v; else apercu.firstChild.textContent = et.dataset.annee;
          apercu.querySelector("small").textContent = texteDe(et, ".temps__date");
          apercu.querySelector("strong").textContent = texteDe(et, "h2");
          var rn = nav.getBoundingClientRect(), rb = b.getBoundingClientRect();
          var w = apercu.offsetWidth, centre = rb.left + rb.width / 2 - rn.left;
          var g = Math.max(8, Math.min(rn.width - w - 8, centre - w / 2));
          apercu.style.left = g + "px";
          apercu.style.setProperty("--origine", Math.round(centre - g) + "px");
          apercu.classList.add("est-visible");
        };
        b.addEventListener("mouseenter", montrer);
        b.addEventListener("focus", function () { if (b.matches(":focus-visible")) montrer(); });
        b.addEventListener("mouseleave", cacher);
        b.addEventListener("blur", cacher);
      });
    }

    // Guide animé, adapté à la souris ou au doigt.
    var aide = document.createElement("p");
    aide.className = "temps__aide";
    aide.setAttribute("aria-hidden", "true");
    aide.innerHTML = '<span class="temps__souris"></span><span class="temps__doigt"></span><span></span>';
    aide.lastChild.textContent = tactile ? "Faites glisser ou touchez une année" : "Faites défiler ou choisissez une année";
    scene.appendChild(aide);

    function longueur() { return Math.max(1, temps.offsetHeight - window.innerHeight); }
    function aller(k) {
      if (k < 0 || k >= n) return;
      var haut = temps.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: Math.round(haut + ((k + 0.5) / n) * longueur()), behavior: "smooth" });
    }
    function compter(el, de, a) {
      if (animCompteur) cancelAnimationFrame(animCompteur);
      if (!de || de === a) { el.textContent = a; return; }
      var t0 = null, duree = 900;
      function pas(t) {
        if (t0 === null) t0 = t;
        var x = Math.min(1, (t - t0) / duree), e = 1 - Math.pow(1 - x, 3);
        el.textContent = Math.round(de + (a - de) * e);
        if (x < 1) animCompteur = requestAnimationFrame(pas);
      }
      animCompteur = requestAnimationFrame(pas);
    }
    // Le filet doré va du premier point jusqu'à la position exacte du défilement.
    function centreDe(b) { return b.offsetLeft + b.offsetWidth / 2; }
    function majFil() {
      var x = p * n - 0.5, k = Math.max(0, Math.min(n - 1, Math.floor(x))), f = Math.max(0, Math.min(1, x - k));
      var c = centreDe(ans[k]), d = k < n - 1 ? centreDe(ans[k + 1]) : c;
      rempli.style.width = Math.max(0, Math.round(x < 0 ? centreDe(ans[0]) : c + (d - c) * f)) + "px";
    }
    function recentrer(lisse) {
      if (piste.scrollWidth <= piste.clientWidth + 1) return;
      var cible = centreDe(ans[actif]) - piste.clientWidth / 2;
      if (piste.scrollTo) piste.scrollTo({ left: cible, behavior: lisse ? "smooth" : "auto" }); else piste.scrollLeft = cible;
    }
    function montrerEtape(k) {
      var avant = actif;
      actif = k;
      etapes.forEach(function (et, j) {
        et.classList.toggle("est-actif", j === k);
        et.classList.toggle("est-passe", j < k);
        et.setAttribute("aria-hidden", j === k ? "false" : "true");
      });
      ans.forEach(function (b, j) {
        b.classList.toggle("est-passe", j < k);
        if (j === k) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
      prec.disabled = k === 0;
      suiv.disabled = k === n - 1;
      temps.classList.toggle("temps--parti", k > 0);
      recentrer(avant >= 0);
      // Les photos de la date et des deux suivantes se chargent d'avance.
      etapes.slice(Math.max(0, k - 1), k + 3).forEach(function (et) {
        var im = et.querySelector("img");
        if (im) im.loading = "eager";
      });
      compter(etapes[k].querySelector(".temps__annee"), avant >= 0 ? Number(etapes[avant].dataset.annee) : 0, Number(etapes[k].dataset.annee));
    }
    function maj() {
      attente = false;
      if (!temps.classList.contains("temps--anime")) return;
      p = Math.min(1, Math.max(0, -temps.getBoundingClientRect().top / longueur()));
      var k = Math.min(n - 1, Math.floor(p * n));
      if (k !== actif) montrerEtape(k);
      majFil();
    }
    function deborde() {
      return etapes.some(function (et) { return et.scrollHeight > et.clientHeight + 2; });
    }
    function installer() {
      temps.classList.add("temps--anime");
      if (window.innerHeight < 560 || deborde()) {
        temps.classList.remove("temps--anime", "temps--parti");
        etapes.forEach(function (et) { et.classList.remove("est-actif", "est-passe"); et.removeAttribute("aria-hidden"); });
        actif = -1;
        return;
      }
      piste.classList.toggle("est-large", rangee.scrollWidth > piste.clientWidth + 1);
      maj();
      if (actif >= 0) recentrer(false);
    }
    // La scène est-elle à l'écran ? (pour le clavier et le glissement)
    function enScene() {
      if (!temps.classList.contains("temps--anime")) return false;
      var r = temps.getBoundingClientRect();
      return r.top <= 1 && r.bottom >= window.innerHeight - 1;
    }
    document.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || !enScene()) return;
      var vis = document.getElementById("visionneuse");
      if (vis && vis.classList.contains("est-ouverte")) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") { e.preventDefault(); aller(actif + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); aller(actif - 1); }
    });
    var x0 = null, y0 = 0;
    scene.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1 || piste.contains(e.target)) { x0 = null; return; }
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }, { passive: true });
    scene.addEventListener("touchend", function (e) {
      if (x0 === null || !enScene()) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) aller(actif + (dx < 0 ? 1 : -1));
    }, { passive: true });
    window.addEventListener("scroll", function () { if (!attente) { attente = true; requestAnimationFrame(maj); } }, { passive: true });
    var minuterie;
    window.addEventListener("resize", function () { clearTimeout(minuterie); minuterie = setTimeout(installer, 200); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(installer);
    installer();
  }
})();
