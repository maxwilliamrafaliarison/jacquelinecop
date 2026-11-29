// Fianarantsoa à la Belle Époque : comportements du site (sans dépendance).
(function () {
  "use strict";
  var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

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
  var aApparaitre = document.querySelectorAll(".apparait, .vi-rideau");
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
    var sectionsPt = Array.prototype.slice.call(planche.querySelectorAll("[data-section]"));
    function appliquer() {
      var q = normaliser(champ.value.trim()).replace(/^jj\s*-?\s*/, "");
      var n = 0;
      figures.forEach(function (f) {
        var ok = (theme === "tout" || f.dataset.theme === theme) && (!q || f._texte.indexOf(q) !== -1);
        f.hidden = !ok; if (ok) n++;
      });
      sectionsPt.forEach(function (s) {
        var k = s.querySelectorAll("figure:not([hidden])").length;
        s.hidden = k === 0;
        var c = s.querySelector("[data-compte-section]");
        if (c) c.textContent = k;
      });
      compte.textContent = n + (n > 1 ? " photographies" : " photographie");
      aucun.hidden = n !== 0;
      if (window.ptReveler) window.ptReveler();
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

  // ---------- Photothèque : apparition en cascade ----------
  if (planche && "IntersectionObserver" in window && !reduit) {
    planche.classList.add("pt-anime");
    var ptObs = new IntersectionObserver(function (entrees) {
      var lot = entrees.filter(function (e) { return e.isIntersecting; });
      lot.forEach(function (e, i) {
        e.target.style.setProperty("--d", Math.min(i, 8) * 0.06 + "s");
        e.target.classList.add("vu");
        ptObs.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -6% 0px" });
    window.ptReveler = function () {
      planche.querySelectorAll(".pt-mur figure:not(.vu)").forEach(function (f) { ptObs.observe(f); });
    };
    window.ptReveler();
  }

  // ---------- La ville : la promenade ----------
  // Carte fixe à côté du récit : l'étape lue s'allume et la carte s'y rend ; un repère cliqué mène à son étape.
  var carteEl = document.getElementById("carte-ville");
  if (carteEl && window.L && window.LIEUX) {
    var etroit = window.matchMedia("(max-width: 900px)").matches;
    var carte = L.map(carteEl, { scrollWheelZoom: false, dragging: !etroit || !L.Browser.mobile, tap: false, zoomControl: !etroit })
      .setView([-21.4530, 47.0860], 15);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: "© les contributeurs d'OpenStreetMap"
    }).addTo(carte);
    var pastilles = [], bornes = [];
    var deux = function (n) { return (n < 10 ? "0" : "") + n; };
    window.LIEUX.forEach(function (l, i) {
      var icone = L.divIcon({ className: "", html: '<span class="vi-pin">' + deux(l.num) + "</span>", iconSize: [30, 30], iconAnchor: [15, 15] });
      var m = L.marker([l.lat, l.lng], { icon: icone, title: l.titre, keyboard: false }).addTo(carte);
      m.on("click", function () {
        var cible = document.getElementById(l.ancre);
        if (cible) cible.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "start" });
      });
      pastilles.push(m);
      if (!l.loin) bornes.push([l.lat, l.lng]);
    });
    carte.fitBounds(bornes, { padding: [40, 40] });
    var etatNum = document.querySelector("[data-carte-num]");
    var etatTitre = document.querySelector("[data-carte-titre]");
    var actif = -1;
    var allumer = function (i) {
      if (i === actif || !window.LIEUX[i]) return;
      actif = i;
      var l = window.LIEUX[i];
      pastilles.forEach(function (m, k) {
        var el = m.getElement() && m.getElement().firstChild;
        if (!el) return;
        el.classList.toggle("est-actif", k === i);
        el.classList.toggle("est-loin", window.LIEUX[k].quartier !== l.quartier);
        m.setZIndexOffset(k === i ? 1000 : 0);
      });
      document.querySelectorAll(".vi-lieu.est-actif").forEach(function (a) { a.classList.remove("est-actif"); });
      var art = document.getElementById(l.ancre);
      if (art) art.classList.add("est-actif");
      if (etatNum) etatNum.textContent = deux(l.num);
      if (etatTitre) etatTitre.textContent = l.titre;
      // Un lieu hors de la ville (Vohipeno) : la carte prend de la hauteur pour le montrer.
      var zoom = l.loin ? 8 : 17;
      if (reduit) carte.setView([l.lat, l.lng], zoom);
      else carte.flyTo([l.lat, l.lng], zoom, { duration: l.loin ? 2.2 : 1.1 });
    };
    if ("IntersectionObserver" in window) {
      var suivi = new IntersectionObserver(function (entrees) {
        entrees.forEach(function (e) {
          if (e.isIntersecting) allumer(parseInt(e.target.getAttribute("data-etape"), 10));
        });
      }, { rootMargin: etroit ? "-55% 0px -40% 0px" : "-45% 0px -50% 0px" });
      document.querySelectorAll(".vi-lieu[data-etape]").forEach(function (a) { suivi.observe(a); });
    }
    // Une notice visée par son ancre s'allume dès l'arrivée.
    if (location.hash) {
      var vise = document.getElementById(location.hash.slice(1));
      if (vise && vise.hasAttribute("data-etape")) allumer(parseInt(vise.getAttribute("data-etape"), 10));
    }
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

  // ---------- Magazine à feuilleter ----------
  // Les pages (images) sont d'abord une simple liste ; ici, elles deviennent un livre :
  // double page sur grand écran, page seule sur téléphone, page qui tourne en 3D.
  var mag = document.querySelector("[data-magazine]");
  // Feuilletage à la main (StPageFlip) : on saisit la page n'importe où, à la souris ou au doigt,
  // elle se plie et suit le geste ; relâchée, elle tourne ou retombe. Couvertures rigides.
  if (mag && window.St && window.St.PageFlip) {
    var N = Number(mag.dataset.pages), ratio = Number(mag.dataset.ratio) || 1.414;
    var sources = Array.prototype.map.call(mag.querySelectorAll(".mag__pages img"), function (im) { return im.getAttribute("src"); });
    var scene = mag.querySelector(".mag__scene");
    var compte = mag.querySelector(".mag__compte"), progres = mag.querySelector(".mag__progres span");
    var bPrec = mag.querySelector(".mag__btn--prec"), bSuiv = mag.querySelector(".mag__btn--suiv");
    var fermerBtn = mag.querySelector(".mag__fermer");
    ["mag__barre", "mag__progres", "mag__aide"].forEach(function (c) { mag.querySelector("." + c).hidden = false; });
    mag.classList.add("mag--livre", "mag--pf");
    var decal = document.createElement("div");
    decal.className = "mag__decal";
    scene.appendChild(decal);
    var livre = null, feuillets = [], courant = 0, double = true, largeurPage = 400, hauteur = 566, etat = "read";
    var m0 = /^#page-(\d+)$/.exec(location.hash);
    if (m0) courant = Math.max(0, Math.min(N - 1, Number(m0[1]) - 1));

    var nomPage = function (k) { return k === 0 ? "Couverture du magazine" : k === N - 1 ? "Quatrième de couverture" : "Page " + (k + 1); };
    var url = function (k) {
      var s = sources[k];
      return largeurPage * (window.devicePixelRatio || 1) > 800 ? s.replace("/m/", "/l/") : s;
    };
    function charger(autour) {
      for (var k = Math.max(0, autour - 3); k <= Math.min(N - 1, autour + 6); k++) {
        var im = feuillets[k] && feuillets[k].querySelector("img");
        if (im && !im.getAttribute("src")) im.src = url(k);
      }
    }
    function paysage() { return livre && livre.getOrientation() === "landscape"; }
    function decaler() {
      // En double page, la couverture et la quatrième, seules, sont recentrées ; le décalage s'efface dès qu'on saisit la page.
      var t = "none";
      if (paysage() && etat === "read") {
        if (courant === 0) t = "translateX(-25%)";
        else if (courant >= N - 1 && N % 2 === 0) t = "translateX(25%)";
      }
      decal.style.transform = t;
    }
    function maj() {
      var i = courant, t;
      if (i === 0) t = "Couverture";
      else if (i >= N - 1) t = "Quatrième de couverture";
      else if (paysage()) t = "Pages " + (i + 1) + " et " + (i + 2) + " sur " + N;
      else t = "Page " + (i + 1) + " sur " + N;
      compte.textContent = t;
      progres.style.width = (i / (N - 1) * 100) + "%";
      bPrec.disabled = i === 0;
      bSuiv.disabled = paysage() ? i >= N - 1 : i === N - 1;
      decaler();
      charger(i);
    }
    function construire() {
      if (livre) { courant = livre.getCurrentPageIndex(); livre.destroy(); livre = null; }
      var cadre = document.createElement("div");
      cadre.className = "mag__pf";
      cadre.style.width = Math.round(largeurPage * (double ? 2 : 1)) + "px";
      cadre.style.height = Math.round(hauteur) + "px";
      decal.appendChild(cadre);
      var anciens = feuillets;
      feuillets = [];
      for (var k = 0; k < N; k++) {
        var f = document.createElement("div");
        f.className = "mag__feuillet";
        if (k === 0 || k === N - 1) f.setAttribute("data-density", "hard");
        var im = document.createElement("img");
        im.alt = nomPage(k);
        im.draggable = false;
        im.decoding = "async";
        var ancien = anciens[k] && anciens[k].querySelector("img");
        if (ancien && ancien.getAttribute("src") && ancien.getAttribute("src") === url(k)) im.src = ancien.getAttribute("src");
        f.appendChild(im);
        cadre.appendChild(f);
        feuillets.push(f);
      }
      charger(courant);
      livre = new window.St.PageFlip(cadre, {
        width: Math.round(largeurPage), height: Math.round(hauteur), size: "fixed", autoSize: false,
        showCover: true, usePortrait: true, startPage: courant,
        drawShadow: true, maxShadowOpacity: .5, flippingTime: reduit ? 250 : 1100,
        mobileScrollSupport: true, swipeDistance: 25, showPageCorners: true, useMouseEvents: true, clickEventForward: true
      });
      livre.loadFromHTML(feuillets);
      livre.on("flip", function (e) { courant = e.data; maj(); });
      livre.on("changeState", function (e) {
        etat = e.data;
        if (etat !== "read") charger(livre.getCurrentPageIndex());
        decaler();
        mag.classList.toggle("mag--saisie", etat === "user_fold");
      });
      courant = livre.getCurrentPageIndex();
      maj();
    }
    function dimensionner() {
      var plein = mag.classList.contains("mag--plein");
      var dispoL = plein ? window.innerWidth - 40 : mag.clientWidth - 2 * parseFloat(getComputedStyle(mag).paddingLeft);
      var dispoH = window.innerHeight - (plein ? 120 : 260);
      double = dispoL >= 860 && dispoL / Math.max(300, dispoH) > 1.05;
      mag.classList.toggle("mag--simple", !double);
      var h = Math.max(320, Math.min(dispoH, (double ? dispoL / 2 : dispoL) * ratio));
      largeurPage = h / ratio;
      if (largeurPage * (double ? 2 : 1) > dispoL) { largeurPage = dispoL / (double ? 2 : 1); h = largeurPage * ratio; }
      hauteur = h;
      construire();
    }
    function suivante() { if (livre) livre.flipNext("bottom"); }
    function precedente() { if (livre) livre.flipPrev("bottom"); }
    function aller(p) {
      var k = Math.max(0, Math.min(N - 1, p - 1));
      if (!mag.classList.contains("mag--plein")) mag.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "center" });
      charger(k);
      if (reduit) { livre.turnToPage(k); courant = livre.getCurrentPageIndex(); maj(); }
      else setTimeout(function () { livre.flip(k, "bottom"); }, 350);
    }
    function ouvrirPlein() {
      mag.classList.add("mag--plein");
      document.documentElement.classList.add("mag-ouvert");
      fermerBtn.hidden = false;
      if (mag.requestFullscreen) mag.requestFullscreen().catch(function () {});
      dimensionner();
    }
    function fermerPlein() {
      if (!mag.classList.contains("mag--plein")) return;
      mag.classList.remove("mag--plein");
      document.documentElement.classList.remove("mag-ouvert");
      fermerBtn.hidden = true;
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
      dimensionner();
    }
    bPrec.addEventListener("click", precedente);
    bSuiv.addEventListener("click", suivante);
    fermerBtn.addEventListener("click", fermerPlein);
    Array.prototype.forEach.call(document.querySelectorAll("[data-plein-ecran]"), function (b) { b.addEventListener("click", ouvrirPlein); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-aller]"), function (b) {
      b.addEventListener("click", function () { aller(Number(b.dataset.aller)); });
    });
    window.addEventListener("hashchange", function () {
      var h = /^#page-(\d+)$/.exec(location.hash);
      if (h) aller(Number(h[1]));
    });
    document.addEventListener("fullscreenchange", function () { if (!document.fullscreenElement) fermerPlein(); });
    document.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var r = mag.getBoundingClientRect();
      var visible = mag.classList.contains("mag--plein") || (r.top < window.innerHeight * .6 && r.bottom > window.innerHeight * .4);
      if (!visible) return;
      if (e.key === "ArrowRight") { e.preventDefault(); suivante(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); precedente(); }
      else if (e.key === "Escape") fermerPlein();
    });
    var minuterieMag, largeurVue = window.innerWidth;
    window.addEventListener("resize", function () {
      clearTimeout(minuterieMag);
      minuterieMag = setTimeout(function () {
        // Sur téléphone, la barre d'adresse qui se replie change la hauteur : on ne reconstruit que si la largeur change.
        if (window.innerWidth === largeurVue && !mag.classList.contains("mag--plein")) return;
        largeurVue = window.innerWidth;
        dimensionner();
      }, 200);
    });
    dimensionner();
  } else if (mag) {
    var N = Number(mag.dataset.pages), ratio = Number(mag.dataset.ratio) || 1.414;
    var sources = Array.prototype.map.call(mag.querySelectorAll(".mag__pages img"), function (im) { return im.getAttribute("src"); });
    var grande = function (s) { return s.replace("/m/", "/l/"); };
    var livre = document.createElement("div");
    livre.className = "mag__livre";
    livre.innerHTML = '<div class="mag__page mag__page--g"><img alt=""></div><div class="mag__page mag__page--d"><img alt=""></div>' +
      '<button type="button" class="mag__zone mag__zone--g" aria-label="Page précédente"></button>' +
      '<button type="button" class="mag__zone mag__zone--d" aria-label="Page suivante"></button>' +
      '<span class="mag__coin mag__coin--g" aria-hidden="true"></span><span class="mag__coin mag__coin--d" aria-hidden="true"></span>';
    mag.querySelector(".mag__scene").appendChild(livre);
    var pg = livre.querySelector(".mag__page--g"), pd = livre.querySelector(".mag__page--d");
    var compte = mag.querySelector(".mag__compte"), progres = mag.querySelector(".mag__progres span");
    var bPrec = mag.querySelector(".mag__btn--prec"), bSuiv = mag.querySelector(".mag__btn--suiv");
    var fermerBtn = mag.querySelector(".mag__fermer");
    var vue = 0, double = true, anim = false, largeurPage = 400;
    ["mag__barre", "mag__progres", "mag__aide"].forEach(function (c) { mag.querySelector("." + c).hidden = false; });
    mag.classList.add("mag--livre");

    function nbVues() { return double ? Math.floor(N / 2) + 1 : N; }
    function pagesDe(v) {
      if (!double) return { g: 0, d: v + 1 };
      return { g: 2 * v >= 1 && 2 * v <= N ? 2 * v : 0, d: 2 * v + 1 <= N ? 2 * v + 1 : 0 };
    }
    function vueDe(p) { return double ? Math.floor(p / 2) : p - 1; }
    function url(p) {
      var s = sources[p - 1];
      return largeurPage * (window.devicePixelRatio || 1) > 800 ? grande(s) : s;
    }
    function remplir(cadre, p) {
      var im = cadre.querySelector("img");
      cadre.classList.toggle("est-vide", !p);
      if (p) { im.src = url(p); im.alt = p === 1 ? "Couverture du magazine" : p === N ? "Quatrième de couverture" : "Page " + p; }
      else im.removeAttribute("src");
    }
    function precharger(v) {
      [v - 1, v + 1, v + 2].forEach(function (w) {
        if (w < 0 || w >= nbVues()) return;
        var q = pagesDe(w);
        [q.g, q.d].forEach(function (p) { if (p) { var i = new Image(); i.src = url(p); } });
      });
    }
    function decalage(q) {
      if (!double) return "none";
      if (!q.g) return "translateX(-25%)";
      if (!q.d) return "translateX(25%)";
      return "none";
    }
    function majInfos() {
      var q = pagesDe(vue);
      var t = q.d === 1 ? "Couverture" : (q.g === N && !q.d) ? "Quatrième de couverture" :
        (q.g && q.d) ? "Pages " + q.g + " et " + q.d + " sur " + N : "Page " + (q.d || q.g) + " sur " + N;
      compte.textContent = t;
      progres.style.width = (nbVues() > 1 ? vue / (nbVues() - 1) * 100 : 0) + "%";
      bPrec.disabled = vue === 0;
      bSuiv.disabled = vue === nbVues() - 1;
      livre.querySelector(".mag__zone--g").disabled = vue === 0;
      livre.querySelector(".mag__zone--d").disabled = vue === nbVues() - 1;
    }
    function afficher(v) {
      vue = Math.max(0, Math.min(nbVues() - 1, v));
      var q = pagesDe(vue);
      remplir(pg, q.g); remplir(pd, q.d);
      livre.style.transform = decalage(q);
      majInfos();
      precharger(vue);
    }
    function dimensionner() {
      var plein = mag.classList.contains("mag--plein");
      var dispoL = plein ? window.innerWidth - 40 : mag.clientWidth - 2 * parseFloat(getComputedStyle(mag).paddingLeft);
      var dispoH = window.innerHeight - (plein ? 120 : 260);
      var premiere = vue === 0 && !double ? 1 : (pagesDe(vue).d || pagesDe(vue).g || 1);
      double = dispoL >= 860 && dispoL / Math.max(300, dispoH) > 1.05;
      mag.classList.toggle("mag--simple", !double);
      var h = Math.min(dispoH, (double ? dispoL / 2 : dispoL) * ratio);
      h = Math.max(320, h);
      largeurPage = h / ratio;
      if (largeurPage * (double ? 2 : 1) > dispoL) { largeurPage = dispoL / (double ? 2 : 1); h = largeurPage * ratio; }
      livre.style.width = Math.round(largeurPage * (double ? 2 : 1)) + "px";
      livre.style.height = Math.round(h) + "px";
      afficher(vueDe(premiere));
    }
    function tourner(sens) {
      if (anim) return;
      var v2 = vue + sens;
      if (v2 < 0 || v2 >= nbVues()) return;
      var a = pagesDe(vue), b = pagesDe(v2);
      if (reduit) { afficher(v2); return; }
      anim = true;
      var f = document.createElement("div");
      f.className = "mag__feuille mag__feuille--" + (double ? (sens > 0 ? "suiv" : "prec") : "suiv");
      f.innerHTML = '<div class="mag__face"><img alt=""></div><div class="mag__face mag__face--dos"><img alt=""></div>';
      var avant = f.firstChild, dos = f.lastChild;
      var depart, arrivee;
      if (double) {
        if (sens > 0) { remplir(avant, a.d); remplir(dos, b.g); remplir(pd, b.d); depart = "rotateY(0deg)"; arrivee = "rotateY(-180deg)"; }
        else { remplir(avant, a.g); remplir(dos, b.d); remplir(pg, b.g); depart = "rotateY(0deg)"; arrivee = "rotateY(180deg)"; }
      } else if (sens > 0) { remplir(avant, a.d); remplir(dos, 0); remplir(pd, b.d); depart = "rotateY(0deg)"; arrivee = "rotateY(-180deg)"; }
      else { remplir(avant, b.d); remplir(dos, 0); depart = "rotateY(-180deg)"; arrivee = "rotateY(0deg)"; }
      f.style.transform = depart;
      livre.appendChild(f);
      var fin = function () {
        if (!anim) return;
        anim = false;
        f.remove();
        afficher(v2);
      };
      var lancer = function () {
        void f.offsetWidth;
        f.classList.add("tourne");
        f.style.transform = arrivee;
        livre.style.transform = decalage(b);
        f.addEventListener("transitionend", function (e) { if (e.target === f) fin(); });
        setTimeout(fin, 1300);
      };
      var im = dos.querySelector("img").getAttribute("src") ? dos.querySelector("img") : avant.querySelector("img");
      if (im.decode) im.decode().then(lancer, lancer); else lancer();
    }
    function aller(p) {
      afficher(vueDe(Math.max(1, Math.min(N, p))));
      if (!mag.classList.contains("mag--plein")) mag.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "center" });
    }
    function ouvrirPlein() {
      mag.classList.add("mag--plein");
      document.documentElement.classList.add("mag-ouvert");
      fermerBtn.hidden = false;
      if (mag.requestFullscreen) mag.requestFullscreen().catch(function () {});
      dimensionner();
    }
    function fermerPlein() {
      if (!mag.classList.contains("mag--plein")) return;
      mag.classList.remove("mag--plein");
      document.documentElement.classList.remove("mag-ouvert");
      fermerBtn.hidden = true;
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
      dimensionner();
    }
    bPrec.addEventListener("click", function () { tourner(-1); });
    bSuiv.addEventListener("click", function () { tourner(1); });
    livre.querySelector(".mag__zone--g").addEventListener("click", function () { tourner(-1); });
    livre.querySelector(".mag__zone--d").addEventListener("click", function () { tourner(1); });
    fermerBtn.addEventListener("click", fermerPlein);
    Array.prototype.forEach.call(document.querySelectorAll("[data-plein-ecran]"), function (b) { b.addEventListener("click", ouvrirPlein); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-aller]"), function (b) {
      b.addEventListener("click", function () { aller(Number(b.dataset.aller)); });
    });
    document.addEventListener("fullscreenchange", function () { if (!document.fullscreenElement) fermerPlein(); });
    document.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var r = mag.getBoundingClientRect();
      var visible = mag.classList.contains("mag--plein") || (r.top < window.innerHeight * .6 && r.bottom > window.innerHeight * .4);
      if (!visible) return;
      if (e.key === "ArrowRight") { e.preventDefault(); tourner(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); tourner(-1); }
      else if (e.key === "Escape") fermerPlein();
    });
    var tx = null, ty = 0;
    livre.addEventListener("touchstart", function (e) { if (e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } else tx = null; }, { passive: true });
    livre.addEventListener("touchend", function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      tx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > 1.3 * Math.abs(dy)) tourner(dx < 0 ? 1 : -1);
    }, { passive: true });
    var minuterieMag;
    window.addEventListener("resize", function () { clearTimeout(minuterieMag); minuterieMag = setTimeout(dimensionner, 150); });
    var m = /^#page-(\d+)$/.exec(location.hash);
    dimensionner();
    if (m) afficher(vueDe(Number(m[1])));
  }
})();
