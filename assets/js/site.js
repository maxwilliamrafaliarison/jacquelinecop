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
  // Une scène fixe ; chaque tranche de défilement montre une date. Sans mouvement réduit seulement,
  // et seulement si chaque date tient à l'écran : sinon la frise simple reste affichée.
  var temps = document.querySelector("[data-temps]");
  if (temps && !reduit && window.requestAnimationFrame) {
    var etapes = Array.prototype.slice.call(temps.querySelectorAll(".temps__item"));
    var n = etapes.length, actif = -1, attente = false, animCompteur = null;
    var deux = function (k) { return (k < 10 ? "0" : "") + k; };
    var rail = document.createElement("div");
    rail.className = "temps__rail";
    rail.innerHTML = '<span class="temps__borne"></span><div class="temps__fil"><span class="temps__rempli"></span></div><span class="temps__borne"></span><span class="temps__compte" aria-live="polite"></span>';
    var bornesRail = rail.querySelectorAll(".temps__borne");
    bornesRail[0].textContent = etapes[0].dataset.annee;
    bornesRail[1].textContent = etapes[n - 1].dataset.annee;
    var fil = rail.querySelector(".temps__fil"), rempli = rail.querySelector(".temps__rempli"), compteEtape = rail.querySelector(".temps__compte");
    var points = etapes.map(function (et, k) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "temps__point";
      b.style.left = (n > 1 ? (k / (n - 1)) * 100 : 0) + "%";
      b.setAttribute("aria-label", et.querySelector(".temps__date").textContent + " : " + et.querySelector("h2").textContent);
      b.addEventListener("click", function () { aller(k); });
      fil.appendChild(b);
      return b;
    });
    temps.querySelector(".temps__scene").appendChild(rail);

    function longueur() { return Math.max(1, temps.offsetHeight - window.innerHeight); }
    function aller(k) {
      var haut = temps.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: haut + ((k + 0.5) / n) * longueur(), behavior: "smooth" });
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
    function montrerEtape(k) {
      var avant = actif;
      actif = k;
      etapes.forEach(function (et, j) {
        et.classList.toggle("est-actif", j === k);
        et.classList.toggle("est-passe", j < k);
        et.setAttribute("aria-hidden", j === k ? "false" : "true");
      });
      points.forEach(function (b, j) {
        b.classList.toggle("est-passe", j < k);
        if (j === k) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
      compteEtape.textContent = deux(k + 1) + " / " + deux(n);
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
      var p = Math.min(1, Math.max(0, -temps.getBoundingClientRect().top / longueur()));
      rempli.style.transform = "scaleX(" + p.toFixed(4) + ")";
      var k = Math.min(n - 1, Math.floor(p * n));
      if (k !== actif) montrerEtape(k);
    }
    function deborde() {
      return etapes.some(function (et) { return et.scrollHeight > et.clientHeight + 2; });
    }
    function installer() {
      temps.classList.add("temps--anime");
      if (window.innerHeight < 560 || deborde()) {
        temps.classList.remove("temps--anime");
        etapes.forEach(function (et) { et.classList.remove("est-actif", "est-passe"); et.removeAttribute("aria-hidden"); });
        actif = -1;
        return;
      }
      maj();
    }
    window.addEventListener("scroll", function () { if (!attente) { attente = true; requestAnimationFrame(maj); } }, { passive: true });
    var minuterie;
    window.addEventListener("resize", function () { clearTimeout(minuterie); minuterie = setTimeout(installer, 200); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(installer); else installer();
    installer();
  }
})();
