/* =====================================================================
   The Oracle's visions: the one list of them, and what is built from it.

   On the homepage, a vision appears inside the crystal ball when it is
   asked for, by the "Have a vision" button, a link to #visions, or an
   address that names it; asked again, another comes. The vision runs live in
   the glass (its page's ?embed=1 view), its still first; where the visitor's
   system asks for reduced motion, only the still. Its name stands under the
   ball, with the way into it.

   On every vision's own page, an element with [data-animation-switch] gets
   links between them, the one shown named by its data-current.

   A new vision is one entry in VISIONS, with a still.jpg beside its page and
   an embed view (?embed=1) that shows only its field.
   ===================================================================== */
(function () {
  "use strict";
  var VISIONS = [
    {
      id: "veld",
      href: "Veld/",
      title: "The Veld in Motion",
      short: "Veld",
      still: "Veld/still.jpg",
      embed: "Veld/?embed=1&speed=4&warm=40"
    },
    {
      id: "particles",
      href: "ParticlePhysics/",
      title: "The Quantum Octaaf in Motion",
      short: "Quantum",
      still: "ParticlePhysics/still.jpg",
      embed: "ParticlePhysics/?embed=1&speed=4&warm=24"
    },
    {
      id: "solar",
      href: "SolarSystem/",
      title: "The Solar System as a Veld",
      short: "Solar System",
      still: "SolarSystem/still.jpg",
      embed: "SolarSystem/?embed=1"
    }
  ];
  window.SpeelgoedVisions = VISIONS;

  var script = document.currentScript;
  var base = script ? new URL(".", script.src) : new URL("./", location.href);
  function at(path) { return new URL(path, base).href; }
  var quiet = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function make(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }

  /* ---- the switcher, on each vision's page ---- */
  function switcher(box) {
    var current = box.getAttribute("data-current");
    box.setAttribute("aria-label", box.getAttribute("aria-label") || "The Oracle's visions");
    box.classList.add("anim-switch");
    var home = make("a", "anim-all", "Visions");
    home.href = at("index.html#visions");
    home.title = "Back to the crystal ball, to see another";
    box.appendChild(home);
    VISIONS.forEach(function (v) {
      var link = make("a", null, v.short || v.title);
      link.href = at(v.href);
      link.title = v.title;
      if (v.id === current) link.setAttribute("aria-current", "page");
      box.appendChild(link);
    });
  }

  /* ---- the vision in the crystal ball ---- */
  function ball() {
    var orb = document.getElementById("crystal-ball");
    var button = document.getElementById("watch-it-move");
    if (!orb || !button) return;
    var shown = -1;
    var frame = make("a", "vision");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    var still = make("img");
    still.alt = "";
    still.decoding = "async";
    frame.appendChild(still);
    frame.appendChild(make("span", "vision-glass"));
    orb.appendChild(frame);
    // a click on the vision steps into it, and does not wake the text behind
    frame.addEventListener("click", function (ev) { ev.stopPropagation(); });
    var name = make("p", "vision-name");
    name.setAttribute("aria-live", "polite");
    name.hidden = true;
    var into = make("a", "vision-into");
    var fade = make("button", "vision-fade", "let it fade");
    fade.type = "button";
    name.appendChild(into);
    name.appendChild(make("span", "vision-sep", " · "));
    name.appendChild(fade);
    orb.insertAdjacentElement("afterend", name);
    var label = button.querySelector("b"), hint = button.querySelector("small");
    var labels = { b: label ? label.textContent : "", small: hint ? hint.textContent : "" };

    function live(v) {
      var old = frame.querySelector("iframe");
      if (old) old.remove();
      if (quiet) return;
      var f = make("iframe");
      f.src = at(v.embed);
      f.title = v.title + ", seen in the crystal ball";
      f.setAttribute("tabindex", "-1");
      f.addEventListener("load", function () { f.classList.add("awake"); });
      frame.insertBefore(f, frame.querySelector(".vision-glass"));
    }
    function show(i, scroll) {
      shown = (i + VISIONS.length) % VISIONS.length;
      var v = VISIONS[shown];
      frame.href = at(v.href);
      frame.title = "Step into " + v.title;
      still.src = at(v.still);
      orb.classList.add("seeing");
      frame.classList.remove("clear");
      void frame.offsetWidth;   // the mist gathers again for each vision
      frame.classList.add("clear");
      live(v);
      into.href = at(v.href);
      into.textContent = v.title + " ›";
      into.title = "Step into the vision";
      name.hidden = false;
      button.classList.add("on");
      button.setAttribute("aria-expanded", "true");
      if (label) label.textContent = "Another vision";
      if (hint) hint.textContent = "the ball clouds, and clears again";
      if (scroll) orb.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    function end() {
      shown = -1;
      var f = frame.querySelector("iframe");
      if (f) f.remove();
      orb.classList.remove("seeing");
      frame.classList.remove("clear");
      name.hidden = true;
      button.classList.remove("on");
      button.setAttribute("aria-expanded", "false");
      if (label) label.textContent = labels.b;
      if (hint) hint.textContent = labels.small;
    }
    button.removeAttribute("aria-controls");
    button.addEventListener("click", function () { show(shown + 1, false); });
    fade.addEventListener("click", end);
    // a vision does not keep running out of sight
    document.addEventListener("visibilitychange", function () { if (document.hidden && shown >= 0) end(); });
    Array.prototype.forEach.call(document.querySelectorAll('a[href="#visions"]'), function (link) {
      link.addEventListener("click", function (ev) { ev.preventDefault(); show(shown + 1, true); });
    });
    function fromAddress() { if (location.hash === "#visions") show(Math.max(shown, 0), true); }
    fromAddress();
    window.addEventListener("hashchange", fromAddress);
  }

  function build() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-animation-switch]"), switcher);
    ball();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
