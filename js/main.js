/* ==========================================================
   studio nogui — scripts
   - menu mobile
   - la roue : les objets de la collection (data/produits.json)
     posés sur le soleil, qui tourne quand on fait défiler la page.
     L'objet sélectionné tourne sur lui-même (planche de vues
     générée depuis le fichier 3D par outils/rendu.html) ; on peut
     aussi le faire tourner en le faisant glisser.
     La roue ne dépend pas du type d'objet : porte-briquets
     aujourd'hui, une autre collection demain.
   ========================================================== */

(function () {
  "use strict";

  var CONTACT = "contact@nogui.fr";
  var calme = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Année du footer ---------- */
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Menu mobile ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- La roue ---------- */
  var section = document.getElementById("produits");
  var stage = document.getElementById("wheel-stage");
  var disc = document.getElementById("wheel-disc");
  if (!section || !stage || !disc) return;

  var el = {
    index: document.getElementById("wheel-index"),
    total: document.getElementById("wheel-total"),
    hint: document.getElementById("wheel-hint"),
    name: document.getElementById("wheel-name"),
    desc: document.getElementById("wheel-desc"),
    price: document.getElementById("wheel-price"),
    cta: document.getElementById("wheel-cta"),
    prev: document.getElementById("wheel-prev"),
    next: document.getElementById("wheel-next"),
    text: stage.querySelector(".wheel__text")
  };

  var produits = [];
  var items = [];     // { el, still, spin, p, vues, cols, pos, vue, anim, planche }
  var active = -1;
  var step = 50;      // angle entre deux objets (lu dans le CSS : --step)
  var ticking = false;

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function formatPrice(p) {
    if (p === null || p === undefined || p === "") return "";
    if (typeof p === "string") return p;
    return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(p);
  }

  /* ----- Rotation de l'objet sur lui-même (planche de vues) ----- */

  // Affiche la vue n° k de la planche. La vue 0 est la vue de face : on y montre l'image fixe, plus nette.
  function montrerVue(it, k) {
    var n = it.vues;
    k = ((Math.round(k) % n) + n) % n;
    if (k === it.vue) return;
    it.vue = k;
    var rangs = Math.ceil(n / it.cols);
    var x = it.cols > 1 ? (k % it.cols) / (it.cols - 1) * 100 : 0;
    var y = rangs > 1 ? Math.floor(k / it.cols) / (rangs - 1) * 100 : 0;
    it.spin.style.backgroundPosition = x + "% " + y + "%";
    it.el.classList.toggle("is-turning", k !== 0);
  }

  // Charge la planche de vues à la demande (une seule fois par objet).
  function chargerPlanche(it) {
    if (it.planche) return it.planche;
    it.planche = new Promise(function (ok) {
      if (!it.p.tour) { ok(false); return; }
      var img = new Image();
      img.onload = function () {
        var rangs = Math.ceil(it.vues / it.cols);
        it.spin.style.backgroundImage = 'url("' + it.p.tour + '")';
        it.spin.style.backgroundSize = (it.cols * 100) + "% " + (rangs * 100) + "%";
        it.el.classList.add("has-spin");
        ok(true);
      };
      img.onerror = function () { ok(false); };
      img.src = it.p.tour;
    });
    return it.planche;
  }

  function arreter(it) {
    if (it.anim) { cancelAnimationFrame(it.anim); it.anim = 0; }
  }

  // Fait faire à l'objet un tour complet, en ralentissant, et le ramène de face.
  function tourner(it) {
    if (!it.el.classList.contains("has-spin")) return;
    arreter(it);
    var n = it.vues;
    var from = it.pos;
    var to = (Math.floor(from / n) + 1) * n;       // prochaine vue de face
    if (to - from < n * 0.5) to += n;              // au moins un demi-tour
    var t0 = performance.now(), dur = 1400;
    (function tick(now) {
      var t = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - t, 3);
      it.pos = from + (to - from) * e;
      montrerVue(it, it.pos);
      if (t < 1) it.anim = requestAnimationFrame(tick);
      else { it.anim = 0; it.pos = 0; montrerVue(it, 0); }
    })(t0);
  }

  function remettreDeFace(it) {
    arreter(it);
    it.pos = 0;
    montrerVue(it, 0);
  }

  // Glisser horizontalement sur l'objet sélectionné le fait tourner.
  function rendreGlissable(it, i) {
    var x0 = 0, pos0 = 0, appui = false, glisse = false, vientDeGlisser = false;

    it.el.addEventListener("pointerdown", function (e) {
      if (i !== active || (e.pointerType === "mouse" && e.button !== 0)) return;
      appui = true; glisse = false;
      x0 = e.clientX; pos0 = it.pos;
    });
    it.el.addEventListener("pointermove", function (e) {
      if (!appui) return;
      var dx = e.clientX - x0;
      if (!glisse && Math.abs(dx) > 6) {
        glisse = true;
        arreter(it);
        try { it.el.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (glisse) {
        it.pos = pos0 + (dx / it.el.offsetWidth) * it.vues * 0.8;
        montrerVue(it, it.pos);
      }
    });
    function fin() {
      if (glisse) { vientDeGlisser = true; setTimeout(function () { vientDeGlisser = false; }, 50); }
      appui = false; glisse = false;
    }
    it.el.addEventListener("pointerup", fin);
    it.el.addEventListener("pointercancel", fin);

    it.el.addEventListener("click", function () {
      if (i !== active) { goTo(i); return; }
      if (!vientDeGlisser) tourner(it);            // un clic sur l'objet sélectionné : il refait un tour
    });
  }

  /* ----- Construction ----- */

  function buildItem(p, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "wheel__item";
    b.style.setProperty("--i", i);
    b.style.setProperty("--top", p.haut || 1);
    b.setAttribute("aria-label", "Voir " + p.nom);

    var flame = document.createElement("span");
    flame.className = "wheel__flame";
    flame.setAttribute("aria-hidden", "true");

    var obj = document.createElement("span");
    obj.className = "wheel__obj";

    var still = document.createElement("img");
    still.className = "wheel__still";
    still.alt = p.nom;
    still.draggable = false;
    still.onerror = function () {                  // pas d'image : une pastille avec l'initiale
      var ph = document.createElement("span");
      ph.className = "wheel__placeholder";
      ph.textContent = (p.nom || "?").charAt(0);
      still.replaceWith(ph);
    };
    if (p.image) still.src = p.image; else setTimeout(still.onerror, 0);

    var spin = document.createElement("span");
    spin.className = "wheel__spin";
    spin.setAttribute("aria-hidden", "true");

    obj.append(still, spin);
    b.append(flame, obj);

    var it = {
      el: b, still: still, spin: spin, p: p,
      vues: p.vues || 1, cols: p.colonnes || p.vues || 1,
      pos: 0, vue: 0, anim: 0, planche: null
    };
    rendreGlissable(it, i);
    return it;
  }

  function viewH() { return stage.offsetHeight || window.innerHeight; }
  function sectionTop() { return section.getBoundingClientRect().top + window.scrollY; }

  function progress() {
    var p = (window.scrollY - sectionTop()) / viewH();
    return Math.max(0, Math.min(produits.length - 1, p));
  }

  function goTo(i) {
    i = Math.max(0, Math.min(produits.length - 1, i));
    window.scrollTo({ top: sectionTop() + i * viewH(), behavior: "smooth" });
  }

  function setActive(i) {
    if (i === active) return;
    var avant = items[active];
    if (avant) remettreDeFace(avant);
    active = i;
    var p = produits[i];
    var it = items[i];

    stage.style.setProperty("--wbg", p.fond || "#fdbf1f");
    stage.style.setProperty("--wfg", p.texte || "#f04e0a");

    el.index.textContent = pad(i + 1);
    el.name.textContent = p.nom;
    el.desc.textContent = p.accroche || p.description || "";
    el.price.textContent = formatPrice(p.prix);
    var collection = section.getAttribute("data-collection") || "";
    el.cta.href = "mailto:" + CONTACT + "?subject=" +
      encodeURIComponent("Je veux : " + p.nom + (collection ? " (" + collection + ")" : ""));
    el.prev.disabled = i === 0;
    el.next.disabled = i === produits.length - 1;

    // rejoue la petite animation d'apparition du texte
    el.text.classList.remove("is-in");
    void el.text.offsetWidth;
    el.text.classList.add("is-in");

    items.forEach(function (x, k) { x.el.classList.toggle("is-active", k === i); });

    // l'objet qui arrive au sommet fait un tour sur lui-même ; on prépare aussi le suivant
    chargerPlanche(it).then(function (ok) {
      if (ok && active === i && !calme) tourner(it);
    });
    if (items[i + 1]) setTimeout(function () { if (active === i) chargerPlanche(items[i + 1]); }, 700);
  }

  function update() {
    ticking = false;
    if (!produits.length) return;
    var p = progress();
    disc.style.setProperty("--rot", (-p * step).toFixed(2) + "deg");
    items.forEach(function (it, k) { it.el.classList.toggle("is-far", Math.abs(k - p) > 2.2); });
    if (el.hint) el.hint.classList.toggle("is-hidden", p > 0.15);
    setActive(Math.round(p));
  }

  function requestUpdate() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  function readStep() {
    var v = parseFloat(getComputedStyle(stage).getPropertyValue("--step"));
    if (!isNaN(v) && v > 0) step = v;
  }

  function init(data) {
    produits = Array.isArray(data) ? data : (data.produits || []);
    if (!produits.length) {
      el.name.textContent = "bientôt";
      el.desc.textContent = "La collection arrive.";
      return;
    }

    section.style.setProperty("--n", produits.length);
    el.total.textContent = pad(produits.length);

    produits.forEach(function (p, i) {
      var it = buildItem(p, i);
      items.push(it);
      disc.appendChild(it.el);

      // repère d'aimantation : le défilement s'arrête naturellement sur chaque objet
      var snap = document.createElement("div");
      snap.className = "wheel__snap";
      snap.style.setProperty("--i", i);
      section.appendChild(snap);
    });

    el.prev.addEventListener("click", function () { goTo(active - 1); });
    el.next.addEventListener("click", function () { goTo(active + 1); });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      var r = section.getBoundingClientRect();
      if (r.bottom < viewH() * 0.5 || r.top > viewH() * 0.5) return; // la roue n'est pas à l'écran
      goTo(active + (e.key === "ArrowRight" ? 1 : -1));
    });

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", function () { readStep(); requestUpdate(); });

    readStep();
    update();
  }

  fetch("data/produits.json", { cache: "no-store" })
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then(init)
    .catch(function (err) {
      el.name.textContent = "oups";
      el.desc.textContent = "Impossible de charger la collection (" + err.message + "). Vérifiez data/produits.json.";
    });
})();
