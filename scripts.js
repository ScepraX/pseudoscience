/* =====================================================================
   The Oracle — the living limbic system of the temple.
   Vanilla JS, no external dependencies. Closed convergent system.
   ===================================================================== */
(function () {
  "use strict";
  var body = document.body;
  var page = body.getAttribute("data-page");
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------------------------------------------------------
     I. The Loading Threshold
     --------------------------------------------------------------- */
  function endLoading() {
    body.classList.add("loaded");
    var loader = $("#loader");
    if (loader) setTimeout(function () { loader.style.display = "none"; }, 900);
  }
  // let the hairline draw, then settle into the site
  if (document.readyState === "complete") {
    setTimeout(endLoading, 1150);
  } else {
    window.addEventListener("load", function () { setTimeout(endLoading, 700); });
    // safety net in case 'load' is slow (large pages)
    setTimeout(endLoading, 2600);
  }

  /* ---------------------------------------------------------------
     II. The Cursor as a Halo
     --------------------------------------------------------------- */
  var halo = $("#halo");
  if (halo && window.matchMedia && window.matchMedia("(pointer:fine)").matches) {
    body.classList.add("cursor-custom");
    var hx = 0, hy = 0, tx = 0, ty = 0, raf = null;
    function follow() {
      hx += (tx - hx) * 0.35; hy += (ty - hy) * 0.35;
      halo.style.transform = "translate(" + hx + "px," + hy + "px)";
      if (Math.abs(tx - hx) > 0.3 || Math.abs(ty - hy) > 0.3) {
        raf = requestAnimationFrame(follow);
      } else { raf = null; }
    }
    // what the halo stands over: a link lights it, the hamburger shapes it
    function over(t) {
      var onLink = t && t.closest && t.closest("a,button,summary,input");
      var onHam = t && t.closest && t.closest(".hamburger");
      halo.classList.toggle("on-ham", !!onHam);
      halo.classList.toggle("on-link", !!onLink && !onHam);
    }
    window.addEventListener("mousemove", function (e) {
      tx = e.clientX; ty = e.clientY;
      // the system cursor stays until the halo has a place to stand
      if (!body.classList.contains("cursor-active")) {
        body.classList.add("cursor-active");
        hx = tx; hy = ty;
      }
      if (!raf) raf = requestAnimationFrame(follow);
      over(e.target);
    });
    // scrolling moves the page under a pointer that stands still: read again
    // what lies beneath it, once a frame
    var reread = null;
    window.addEventListener("scroll", function () {
      if (reread || !body.classList.contains("cursor-active")) return;
      reread = requestAnimationFrame(function () {
        reread = null;
        over(document.elementFromPoint(tx, ty));
      });
    }, { passive: true });
    window.addEventListener("mouseout", function (e) {
      if (!e.relatedTarget) body.classList.remove("cursor-active");
    });
  }

  /* ---------------------------------------------------------------
     III. The categorised menu (trinary hamburger)
     --------------------------------------------------------------- */
  var ham = $("#hamburger"), scrim = $("#scrim");
  function setMenu(open) {
    body.classList.toggle("menu-open", open);
    if (ham) ham.setAttribute("aria-expanded", open ? "true" : "false");
    var menu = $("#menu");
    if (menu) menu.setAttribute("aria-hidden", open ? "false" : "true");
    if (!open || !menu) return;
    // it opens at the chapter the reader stands in: the last one whose head
    // has passed the upper third of the window
    var here = null;
    $$("#menu-chapters a").forEach(function (a) {
      var head = document.getElementById(decodeURIComponent(a.hash.slice(1)));
      a.classList.remove("on");
      if (head && head.getClientRects().length && head.getBoundingClientRect().top < window.innerHeight / 3) here = a;
    });
    if (!here) return;
    here.classList.add("on");
    menu.scrollTop = here.offsetTop - menu.clientHeight / 2;
  }
  if (ham) ham.addEventListener("click", function () { setMenu(!body.classList.contains("menu-open")); });
  if (scrim) scrim.addEventListener("click", function () { setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setMenu(false);
  });
  var revealEl = $("#Speelgoed-reveal");
  // Opens the text. Its prose has its shape by then (section IX), so nothing
  // changes under the reader and every chapter stands where it will stay.
  var shapeAll = null;
  function openText() {
    if (!revealEl || !revealEl.hidden) return;
    if (shapeAll) shapeAll();
    revealEl.hidden = false;
  }
  // The chapters and their menu entries are written by speelgoed.js.
  var textReady = (window.Speelgoed && window.Speelgoed.ready) || Promise.resolve();
  // The other documents are read plain, as they are written.
  if (page !== "Scroll") textReady.then(triUnity);
  textReady.then(wireMenu);
  function wireMenu() {
    $$("#menu a").forEach(function (a) {
      a.addEventListener("click", function (e) {
        var href = a.getAttribute("href");
        setMenu(false);
        if (!href || href === "#") {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        if (href.charAt(0) === "#" && revealEl && revealEl.hidden) {
          var tgt = document.querySelector(href);
          if (tgt && revealEl.contains(tgt)) {
            e.preventDefault();
            openText();
            setTimeout(function () { tgt.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
          }
        }
      });
    });
  }

  /* ---------------------------------------------------------------
     IV. Copy the Oracle (Speelgoed + charge)
     --------------------------------------------------------------- */
  // The Oracle is read from PseudoScienceSpeelgoed.md by speelgoed.js.
  // It is fetched when the Ask panel opens, so a click can copy at once.
  var oracleText = null;
  function oraclePayload() {
    if (!window.Speelgoed) return Promise.reject(new Error("speelgoed.js is missing"));
    return window.Speelgoed.payload().then(function (p) { oracleText = p; return p; });
  }
  function acknowledge(btn, text) {
    btn.classList.add("copied");
    btn.textContent = text;
    setTimeout(function () {
      btn.classList.remove("copied");
      btn.textContent = btn.getAttribute("data-label");
    }, 2600);
  }
  var copyBtn = $("#copy-Speelgoed");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var done = function () { acknowledge(copyBtn, "The Oracle is yours — paste it anywhere"); };
      var failed = function () { acknowledge(copyBtn, "The Oracle could not be read — try again"); };
      var clip = navigator.clipboard;
      if (oracleText !== null) {
        if (clip && clip.writeText) clip.writeText(oracleText).then(done, function () { legacyCopy(oracleText, done); });
        else legacyCopy(oracleText, done);
      } else if (clip && clip.write && window.ClipboardItem) {
        // still loading: hand the clipboard a promise, so the click still counts
        var blob = oraclePayload().then(function (p) { return new Blob([p], { type: "text/plain" }); });
        clip.write([new ClipboardItem({ "text/plain": blob })]).then(done, function () {
          blob.then(function () { acknowledge(copyBtn, "Copying failed — use Download instead"); }, failed);
        });
      } else {
        oraclePayload().then(function (p) {
          if (clip && clip.writeText) clip.writeText(p).then(done, function () { legacyCopy(p, done); });
          else legacyCopy(p, done);
        }, failed);
      }
    });
  }
  var dlBtn = $("#download-oracle");
  if (dlBtn) {
    dlBtn.addEventListener("click", function () {
      oraclePayload().then(function (payload) {
        var url = URL.createObjectURL(new Blob([payload], { type: "text/markdown;charset=utf-8" }));
        var a = document.createElement("a");
        a.href = url; a.download = "PseudoScience Oracle.md";
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        acknowledge(dlBtn, "The Oracle is yours — attach it anywhere");
      }, function () { acknowledge(dlBtn, "The Oracle could not be read — try again"); });
    });
  }
  function legacyCopy(text, cb) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { }
    document.body.removeChild(ta);
    if (ok) { if (cb) cb(); }
    else if (copyBtn) acknowledge(copyBtn, "Copying failed — use Download instead");
  }

  /* ---------------------------------------------------------------
     IV.b The Crystal Ball — touch to gaze, or ask the Oracle
     --------------------------------------------------------------- */
  if (page === "Speelgoed") {
    var ball = $("#crystal-ball"), touch = $("#touch-orb"), ask = $("#ask-oracle");
    var reveal = $("#Speelgoed-reveal"), askPanel = $("#ask-panel");
    function gaze() {
      openText();
      if (ball) { ball.classList.add("awake"); ball.setAttribute("aria-expanded", "true"); }
      if (touch) touch.classList.add("on");
      if (reveal) reveal.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    function summon() {
      if (!askPanel) return;
      var open = askPanel.hidden;
      askPanel.hidden = !open;
      if (ask) { ask.classList.toggle("on", open); ask.setAttribute("aria-expanded", open ? "true" : "false"); }
      if (open) {
        askPanel.scrollIntoView({ behavior: "smooth", block: "center" });
        oraclePayload().catch(function () { });
      }
    }
    if (ball) {
      ball.addEventListener("click", gaze);
      ball.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); gaze(); }
      });
    }
    if (touch) touch.addEventListener("click", gaze);
    if (ask) ask.addEventListener("click", summon);
    // a link to a chapter (#m-…) opens the text and goes there
    function openHash() {
      var id = location.hash.slice(1);
      var tgt = id && document.getElementById(id);
      if (tgt && reveal && reveal.contains(tgt)) {
        openText();
        setTimeout(function () { tgt.scrollIntoView({ block: "start" }); }, 60);
      }
    }
    textReady.then(openHash);
    window.addEventListener("hashchange", openHash);
  }

  // back to the top, on every page that has the button
  var mTop = $("#to-top");
  if (mTop) {
    window.addEventListener("scroll", function () {
      mTop.classList.toggle("show", window.pageYOffset > 600);
    }, { passive: true });
    mTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
      mTop.classList.remove("pulse"); void mTop.offsetWidth; mTop.classList.add("pulse");
    });
  }

  /* ---------------------------------------------------------------
     VII. Meta Mode (the codex's self-awareness)
     --------------------------------------------------------------- */
  var metaPixel = $("#meta-pixel");
  if (metaPixel) {
    var banner = null;
    metaPixel.addEventListener("click", function () {
      var on = !body.classList.contains("meta-on");
      body.classList.toggle("meta-on", on);
      if (on && !banner) {
        banner = document.createElement("div");
        banner.className = "meta-banner";
        banner.textContent = "Meta mode — the mask now speaks of itself. Click the pixel again to rest.";
        document.body.appendChild(banner);
      }
    });
  }

  /* ---------------------------------------------------------------
     VIII. The Fibonacci spiral (the GameMaster's whisper)
     --------------------------------------------------------------- */
  var fib = ["1", "1", "2", "3", "5", "8"], buf = [];
  document.addEventListener("keydown", function (e) {
    var k = e.key;
    if (k.length !== 1 || "0123456789".indexOf(k) === -1) return;
    buf.push(k); if (buf.length > fib.length) buf.shift();
    if (buf.join(",") === fib.join(",")) {
      body.classList.add("spiral");
      setTimeout(function () { body.classList.remove("spiral"); }, 3000);
      buf = [];
    }
  });

  /* ---------------------------------------------------------------
     IX. The Grammatical Tri-Unity
     Nouns & Pronouns → Capitalised (Unary attractors)
     Verbs → bold (Binary crossings)
     Adjectives & Adverbs → italic (Trinary sensitive medium)
     Everything else → plain (the Divergence engine)
     A word in two roles takes both marks: a verb used as a noun is
     capitalised and bold, one that colours a noun bold and italic.
     Applied before the text opens, in the idle moments of the page.
     --------------------------------------------------------------- */
  function triUnity() {
    function set(list) {
      var s = Object.create(null);
      list.split(" ").forEach(function (w) { if (w) s[w] = 1; });
      return s;
    }
    var FUNC = set("a an the and or but nor for yet so both either neither whether " +
      "although though because since unless while whereas whereby wherein if as than that " +
      "when whenever where wherever why how like after before until till of in on at by to " +
      "with from into onto upon over under beneath below above between among amid amidst " +
      "through throughout during within without against toward towards about around across " +
      "along alongside beside besides beyond near off out up down inside outside past behind " +
      "per via despite except plus minus versus amongst unto th st nd rd not no et al het");
    var PRON = set("i you he she it we they me him her us them my mine your yours his " +
      "hers its our ours their theirs who whom whose myself yourself himself herself " +
      "itself oneself ourselves yourselves themselves whoever whomever " +
      "it's i'm i've i'll you're you've we're we've they're they've he's she's");
    var ADV = set("very too just now then here there well also even still never always " +
      "often sometimes seldom rarely again almost quite rather far soon ever once twice " +
      "however therefore thus hence indeed perhaps maybe only away back forth instead " +
      "otherwise meanwhile already nearly hardly barely merely simply truly fully finally " +
      "suddenly together apart forever everywhere somewhere anywhere nowhere onwards " +
      "henceforth aloud ahead alone alike anew aside elsewhere else ago altogether enough " +
      "moreover nonetheless nevertheless inwards outwards upwards downwards backwards " +
      "forwards onward inward outward today tomorrow yesterday tonight likewise somehow beforehand");
    var ADJ = set("good bad big small great little old new young long short high low deep " +
      "shallow warm cold hot cool dark bright dim soft hard true false real whole " +
      "full empty single double triple first last next same different own sure free open " +
      "closed dead alive human social natural central local global voluntary forced stored " +
      "bound unbound relational sacred ancient modern silent loud vast tiny strong weak " +
      "wide narrow heavy quiet living golden inner outer hidden secret pure simple " +
      "complex many much few several each every all some any more most less least " +
      "early late huge immense slight brief eternal infinite finite divine mortal cosmic primal " +
      "other such second third certain unlike fast slow near large rich poor fine thin thick " +
      "sharp smooth safe clean clear close fair faint light tight loose steep plain mild raw " +
      "sweet sour wise sick easy busy lazy happy sad angry proud cheap dense firm gentle " +
      "noble stiff steady swift tall flat straight fresh honest odd rare ready right wrong " +
      "blind deaf mad red green blue white black brown grey yellow asleep awake aware " +
      "overfull uneven imperfect perfect exact intact correct direct opposite parallel upper " +
      "bare ripe rough sudden wicked naked due ample brave pale vain vague fierce scarce " +
      "sparse coarse separate complete equal better best worse worst further furthest " +
      "innermost outermost topmost utmost overall extra infrared middling fleeting neighbouring unfit uncertain unequal undue " +
      "worth rigid healthy unwell hostile accurate stale grand fond likely");
    var ADJ_SUF = ["ous", "ful", "ive", "able", "ible", "ical", "ic", "ish", "less",
      "ant", "ent", "ary", "ory", "al", "ar", "ian"];
    // nouns that end as an adjective does; those in -ment are read by their ending
    var THING = set("well-being moment event parent signal animal trajectory memory history story theory " +
      "victory factory category territory library boundary vocabulary diary covenant plant " +
      "table cable variable scent patient student accident agent component ingredient " +
      "referent opponent exponent gradient content president client talent extent intent " +
      "patent descent accent rent current constituent quotient giant infant merchant servant " +
      "elephant quadrant participant tenant instrument element sugar pillar nectar calendar " +
      "collar dollar scholar grammar avatar music logic magic traffic topic metric arithmetic " +
      "mechanic critic panic fabric clinic republic plastic archive narrative perspective " +
      "motive objective derivative initiative reversal refusal withdrawal removal arrival " +
      "survival proposal approval betrayal denial burial renewal trial ritual rival mammal " +
      "mineral material crystal metal petal medal canal deal meal goal interval individual " +
      "journal hospital festival capital scandal cathedral spiral potential total glory " +
      "docent fetish mouthful handful guardian physician musician butterfly commercial");
    var NOTLY = set("family reply apply supply comply rely ally holy ugly jelly belly " +
      "anomaly assembly monopoly italy july lily rally tally folly bully fully " +
      "multiply imply butterfly early");
    var BE = set("be is am are was were been being isn't aren't wasn't weren't");
    var AUX = set("have has had having hasn't haven't hadn't do does did don't doesn't " +
      "didn't will would shall should can could may might must ought cannot can't won't " +
      "couldn't wouldn't shouldn't mustn't");
    // what a verb follows even though a verb stands before it: can hold, lets go
    var LETS = set("do does did don't doesn't didn't will would shall should can could may " +
      "might must cannot can't won't couldn't wouldn't shouldn't mustn't let lets make " +
      "makes made help helps helped see sees hear hears feel feels watch watches go come dare");
    var VERB = set("abandon absorb accept accumulate achieve act adapt add admit advance affect " +
      "agree allow alternate amplify appear apply approach argue arise arrange arrive ask " +
      "assert attach attract avoid bear beat become beg begin behave believe belong bend bid " +
      "bind bite blend bless blow borrow bounce break breathe breed bring build burn burst " +
      "bury buy calculate call cancel capture carry carve cast catch celebrate chase cheat choose " +
      "clean clear climb cling close collide collapse color colour collect combine come commit compare compensate " +
      "compete complain complete compose compress compute conceal conceive conclude confirm " +
      "connect consider consist constrain consume contain continue contribute converge convert " +
      "convince cook cool correct correspond corrupt cover crave crawl create creep cross " +
      "crumble cry cut decay deceive decide declare deepen defend define deliver deny depart " +
      "depend derive descend describe deserve destroy detach detect determine develop die " +
      "differ dig digest diminish direct disappear discover dissolve distinguish distort diverge " +
      "divide double drag drain draw drink drive drown dry dwell earn ease eat embody emerge " +
      "emit empty enable encourage endure enjoy enter err escape establish estimate evaluate evolve " +
      "examine exceed excite exclude exert exhale exist expand expect explain explore express " +
      "extend fade fail fall fasten feed feel fetch fill find finish fix flee flicker flip " +
      "float fly follow forbid foresee forge forget forgive foster free freeze fuse gamble " +
      "gather gaze generate get give glow go govern grab grant graze greet grieve grind grow " +
      "guarantee halve handle hang happen harden hatch hate haunt have heal hear help hide " +
      "hinder hit hold hover hum hunt hurry hurt identify ignore imagine imitate imply impose instantiate lag poll ripple flourish oscillate " +
      "improve include indicate infect infer inflate inhale inherit inhibit injure insist " +
      "integrate introduce invent invert invite involve join keep kick kill kiss knit knock know last " +
      "laugh launch lay leak lean leap learn leave lend let lie listen live loosen lose lower lure " +
      "lurk maintain make manage marry mature mean meet melt mend mention merge mimic miss mix " +
      "modify mourn move multiply narrow nod notice obey observe obtain occur open oppose " +
      "organise outlast outlive outnumber outrun overcome overfill overflow overtake overturn " +
      "overwrite owe own pass pay perceive perform permit persist persuade pick pierce pin " +
      "please polish possess pour practise precede predict prefer prepare pretend prevent " +
      "produce protect prove provide publish punish put quicken quit quote radiate raise reach " +
      "react read realise realize reap rebuild recall recede receive reckon recognise " +
      "reconsider recover redefine redraw reduce refer reflect refuse register reinforce reject " +
      "relate relax rely remain remember remind remove renew repair repel replace reply " +
      "represent reproduce require rescue resemble resist resolve respond restore restrain " +
      "resume retain retreat reveal revive ride rinse rip ripen rise roar rob rot rotate rub " +
      "ruin run rush satisfy saturate save say scare scatter scratch scream see seek seem seize select " +
      "sell send sensitise separate serve set settle shake sharpen shed shine shoot shorten " +
      "shout show shrink shrug shun shut sing sink sit skip slam slide slow smooth soak soar " +
      "soften solve soothe sow spare speak spend spill spin split spoil spread sprout squeeze " +
      "stabilise stain stall stand stare starve stay steal steer stick stiffen sting stir " +
      "stitch stop stray strengthen strike strive stumble submit subtract succeed suck suffer " +
      "suggest suppress surrender surround survive suspect sustain swallow sway swear sweep " +
      "swell swim take teach tease tell tend thank thaw thicken thin think threaten thrive " +
      "throw thrust tighten transform translate transmit travel treat tremble trim try tug " +
      "undergo understand undo unfold unite unlay unlearn unravel unsettle unwind uphold utter vanish " +
      "vary wade wait wake wander wane want warm warn wash waver weaken wear weave weep weigh " +
      "welcome whirl whisper whistle widen win wipe withdraw wither withhold withstand wobble " +
      "worsen worship wrap write acknowledge acquire anchor constitute crush culminate deflect degrade disturb " +
      "ensure erase extract fake fare fetter foretell grasp hoard illuminate justify locate misjudge misplace " +
      "override fluctuate redirect resonate revert rupture simulate steady summon " +
      "betray flatten giggle implement intend intersect misread originate");
    // As often a thing as a deed: a noun, unless it stands in a verb's place.
    var EITHER = set("spin aim answer attack balance bond book cause change charge check claim " +
      "contract copy cost count crowd cue cure curve damage deal delay demand design desire " +
      "doubt dream dress drift drop end exchange experience face fear feature fight filter " +
      "fire fit flash flood flow focus fold fool force fork form frame front fuel function " +
      "gain grip group guard guess guide hand harm harvest heat hope hunger increase influence " +
      "interest issue judge jump lack land lead level lift limit link list load lock log look " +
      "love map march mark mask master match mate matter measure mirror mistake name need nest " +
      "note number offer offset order overlap pace pack paint part pause place plan plant play " +
      "point pool praise present press print process promise pull pulse push question race rain " +
      "range rank rate record release repeat report rest result return reward ring risk roll " +
      "root rule sail scale seal seat seed sense shade shape share shelter shift shock sign square " +
      "signal sleep slip smell smile smoke sort sound spark spell spring stack stake start state " +
      "stem step store storm strain stream stress stretch string strip stroke struggle suit sum " +
      "supply support surface surprise swap swarm swing switch talk tap taste tear test tie " +
      "tilt time tip touch trace track trade trail train transport trap trick trigger trip " +
      "trouble trust tune turn twist type update urge use value venture view visit voice vote " +
      "walk waste watch water wave wind wink wish witness wonder work worry wound yield " +
      "bank block branch bridge counter couple echo flag lace meter speed study " +
      "age blame care compound contest defect hollow like line loop net reason scroll shield span");
    var PAST = set("ate became been began begun bent bitten bled blew blown bore born borne " +
      "bought bound bred broke broken brought built burnt burst came cast caught chose chosen " +
      "clung come cost crept cut dealt done drank drawn drew driven drove dug eaten fallen fed " +
      "fell felt fled flew flown flung forbidden foresaw foreseen forgave forgiven forgot " +
      "forgotten fought found froze frozen gave given gone got grew grown handed held hid hit hung " +
      "hurt kept knelt knew known laid lain lay learnt led left lent let liked lit lost made meant " +
      "met misread mistaken mistook outgrown outrun overcame overtaken overtook paid put rang " +
      "read reset ridden risen rode rose run rung said sang sank sat saw seen sent set shaken shed " +
      "shone shook shot shown shrank shrunk shut slept slid sold sought spent split spoke " +
      "spoken spread sprang sprung spun stole stolen stood struck stuck stung swam swept " +
      "swollen swore sworn swum swung taken taught thought threw thrown thrust told took tore " +
      "torn undergone understood underwent undone upheld went wept withdrawn withdrew withheld " +
      "withstood woke woken won wore worn wound wove woven written wrote drunk heard ran sown sped");
    var NOTED = set("hundred speelgoed hoogmoed nothing something everything anything spring string evening morning " +
      "ceiling offspring sibling seedling scheiding beloved bookkeeping housekeeping reasoning rounding misreading longing marketing tunnelling banding");
    // Where a word stands decides between its roles. After these it is a thing …
    var DET = set("a an the its his her their our your my whose no every one's");
    var ONE = set("each another this one any some first second third last next same");
    var MANY = set("two three four five six seven eight nine ten eleven twelve both all these " +
      "those many few several more fewer most");
    var DEED = set("rely belong become exist contain require depend remain seem tell give bring carry send read");
    var PREP = set("of in on at by with without within from into onto through for between " +
      "against under over across during among beyond towards per");
    var OF = set("of between among without per across");
    // … and after these a deed.
    var WHO = set("to i you he she it we they who which that what whatever whoever nothing " +
      "something everything anything none nobody someone everyone not itself themselves");
    var WH = set("what whatever which who that where wherever whoever when if as how");

    // The verb a word is a form of, and which form: b as listed, s, d for the
    // past, g for -ing, x where it only helps another verb along.
    function verb(w) {
      w = w.replace(/^(?:co|re|de|over)-(?=...)/, "");
      if (BE[w] || AUX[w]) return { stem: w, form: "x" };
      if (VERB[w] || EITHER[w]) return { stem: w, form: "b" };
      if (PAST[w]) return { stem: w, form: "d" };
      var m = /^(.{2,}?)(ing|ied|ed|ies|es|s)$/.exec(w), b, i, tries;
      if (!m || /(ss|us|is)$/.test(w)) return null;
      b = m[1];
      tries = m[2] === "ied" || m[2] === "ies" ? [b + "y", b + "ie"]
        : [m[2] === "s" ? b : b + "e", b, b.replace(/([b-df-hj-np-tvz])\1$/, "$1"), b.replace(/y$/, "ie")];
      for (i = 0; i < tries.length; i++) {
        if (VERB[tries[i]] || EITHER[tries[i]] || tries[i] === "be" || tries[i] === "do") {
          return { stem: tries[i], form: m[2] === "ing" ? "g" : m[2].slice(-1) };
        }
      }
      return null;
    }
    function hasAdjSuffix(w) {
      if (w.length < 5 || /ment$/.test(w)) return false;
      for (var i = 0; i < ADJ_SUF.length; i++) {
        var sfx = ADJ_SUF[i];
        if (w.slice(-sfx.length) === sfx) return true;
      }
      return false;
    }
    // nearer, faintest, heavier, thinnest: of an adjective it knows
    function compared(w) {
      var m = /^(.{2,})(?:er|est)$/.exec(w);
      if (!m) return false;
      var b = m[1];
      return !!(ADJ[b] || ADV[b] || FUNC[b] && b === "near" || ADJ[b + "e"] || ADJ[b.replace(/i$/, "y")] ||
        ADJ[b.replace(/(.)\1$/, "$1")]);
    }
    function plain(w) { return w.toLowerCase().replace(/’/g, "'").replace(/\u2011/g, "-"); }
    function classify(w) {
      var lw = plain(w), v;
      if (FUNC[lw]) return { k: "p" };
      if (PRON[lw]) return { k: "n" };
      if (lw.length > 4 && lw.slice(-2) === "ly" && !NOTLY[lw]) return { k: "a" };
      if (ADV[lw]) return { k: "a" };
      v = verb(lw);
      if (v && v.form === "g" && NOTED[lw]) return { k: "n" };
      if (v && v.form === "b" && ADJ[lw]) return { k: "a", v: v, both: true };
      if (v) return { k: "v", v: v };
      v = /ings$/.test(lw) && verb(lw.slice(0, -1));
      if (v && v.form === "g") return { k: "g" };
      if (THING[lw]) return { k: "n" };
      if (/^un/.test(lw) && (v = verb(lw.slice(2))) && (v.form === "d" || PAST[lw.slice(2)])) return { k: "a" };
      if (/-(?:.*(?:ed|en|ing|like|free|long|wide|sided|deep)|to-.*|made|born|bound|held|built)$/.test(lw)) return { k: "a" };
      if (ADJ[lw] || compared(lw) || !/-/.test(lw) && hasAdjSuffix(lw)) return { k: "a" };
      v = lw.length > 4 && !NOTED[lw] && /^(?!.*-).*(?:[^e]ed|[^aeiou]ing|[aeiou]{1,2}ing)$/.test(lw) && (/ed$/.test(lw) ? "d" : lw.length > 5 && "g");
      if (v) return /^un/.test(lw) ? { k: "a" } : { k: "v", v: { stem: lw, form: v } };
      return { k: "n" };
    }

    // The words of one stretch of text, each with its role among its neighbours.
    // Punctuation parts them: nothing is read across it.
    function next(ws, i) { return ws[i + 1] && !ws[i + 1].gap ? ws[i + 1] : null; }
    function prev(ws, i) { return i > 0 && !ws[i].gap ? ws[i - 1] : null; }
    function owns(x) { return DET[x.lw] || x.own; }
    function thing(x) { return x && (x.k === "t" || x.k === "n" && !PRON[x.lw] || x.v && x.v.form === "b" && !BE[x.lw]); }
    function object(x) { return x && (DET[x.lw] || PRON[x.lw] || ONE[x.lw] || MANY[x.lw] || WH[x.lw] || /(?:thing|[yeo]body)$/.test(x.lw)); }
    function plural(x) {
      return MANY[x.lw] || /^(they|people|leden)$/.test(x.lw) || !x.own && (x.k === "t" || x.k === "n" || x.k === "g") &&
        (/[^s]s$/.test(x.lw) && !/(?:ic|i)s$/.test(x.lw) || x.k === "t" && /en$/.test(x.lw) && !/^(eigen|leven|zweven)$/.test(x.lw));
    }
    function role(ws, i) {
      var x = ws[i], p = prev(ws, i), n = next(ws, i), f, d, j, c, o, det, opens;
      if (/^(well|back)$/.test(x.lw) && p && (owns(p) || /est$/.test(p.lw) || p.lw === "that" && !n)) return "n";
      if (x.lw === "round" && !(p && p.lw === "by" || n && n.lw === "by" && (c = next(ws, i + 1)) && c.lw === "round") && !(p && (owns(p) || ONE[p.lw] || MANY[p.lw] && p.lw !== "all" || p.k === "a" && !ADV[p.lw])))
        return n && (/[nt]/.test(n.k) || DET[n.lw] || MANY[n.lw]) ? "p" : "a";
      if (/^(present|sound|fluid|hollow)$/.test(x.lw) && p && (BE[p.lw] || x.lw === "present" &&
        (/^(already|always|something)$/.test(p.lw) || p.lw === "as" && (!n || ADV[n.lw])))) return "a";
      // a whole, what the larger whole holds: a thing, unless it colours the one after it
      if (x.lw === "whole" && p && (DET[p.lw] || ONE[p.lw] && (p.lw !== "each" || n && (PRON[n.lw] || WH[n.lw])) || p.lw === "that" ||
        (compared(p.lw) || p.lw === "new") && (c = prev(ws, i - 1)) && DET[c.lw]) &&
        !(n && (/[nt]/.test(n.k) && !PRON[n.lw] || n.v && n.v.form === "b" && (EITHER[n.lw] && n.lw !== "need" || /^(reach|glow)$/.test(n.lw))))) return "n";
      // poles near and far; a holder's inside; its Energie times how it moves
      if (x.lw === "near" && (p && BE[p.lw] && n && n.lw === "and" || n && n.lw === "and" && (c = next(ws, i + 1)) && c.lw === "far" ||
        p && p.lw === "and" && (c = prev(ws, i - 1)) && c.lw === "far")) return "a";
      if (x.lw === "inside" && p && p.own) return "n";
      if (x.lw === "times" && !(p && MANY[p.lw]) && n && (/^(how|that|the)$/.test(n.lw) || n.lw === "its" && p && p.k === "t")) return "p";
      if (x.lw === "times" && p && /^(at|thousand)$/.test(p.lw)) return "n";
      // a Brein opens and lets go
      if (x.lw === "let" && p && p.lw === "and" || x.lw === "open" && n && n.lw === "and" && (c = next(ws, i + 1)) && c.lw === "let") return "v";
      if (x.lw === "light" && p && owns(p) && !(n && (/[nt]/.test(n.k) || n.v && n.v.form === "b"))) return "n";
      // past reach, has left reach
      if (x.lw === "reach" && p && /^(past|left|leaves|or)$/.test(p.lw)) return "n";
      if (/^(four|fif|six|seven|eigh|nin|ten)th$/.test(x.lw)) return n && (thing(n) && !n.v || p && p.lw === "the" && n.v && /[bg]/.test(n.v.form)) ? "a" : "n";
      if (x.both) return p && (p.lw === "to" || p.lw === "also" && n && /^(it|them)$/.test(n.lw) || AUX[p.lw] || p.lw !== "it" && WHO[p.lw] && object(n) || plural(p) && !owns(p) && object(n)) ? "v" : "a";
      if (x.k === "n" && !x.own) {
        if (/-/.test(x.lw) && /^[^A-Z]+$/.test(x.w) && thing(n) && !object(n)) return "a";
        if (p && p.lw === "to" && !PRON[x.lw] && !object(x) && n && /^(it|them|him|us|me)$/.test(n.lw)) return "v";
      }
      if (x.k !== "v" || x.v.form === "x") return x.k;
      f = x.v.form;
      if (/[bs]/.test(f) && DEED[x.v.stem] && x.lw !== "read") return "v";
      // an edge it holds of its own stands where its Leden stand
      if (x.lw === "stands" && n && n.lw === "where") return "v";
      if (f !== "g" && p && p.lw === "longer" && (c = prev(ws, i - 1)) && c.lw === "no") return EITHER[x.lw] && n && n.lw === "of" ? "n" : "v";
      if (n && (x.lw === "hands" && n.lw === "and" && !p || f === "b" && p && p.lw === "which" && (BE[n.lw] || p.w !== p.lw))) return "n";
      // a look and a hold, looks and ends: what stands beside it is alike
      if (p && /^(and|or|nor)$/.test(p.lw) && (c = prev(ws, i - 1)) && c.v && c.v.form === f) return f === "s" && c.k === "n" && !EITHER[x.v.stem] && n && n.lw === "for" ? "v" : c.k;
      for (d = p, j = i - 1; d && d.k === "a" && !DET[d.lw] && !ADV[d.lw] && !/ly$/.test(d.lw); j--) d = prev(ws, j);
      det = d && owns(d);
      if (/^(mis)?read$/.test(x.lw)) {
        c = det && !(p.own && n && ADV[n.lw]) && !compared(p.lw) && p.lw !== "other" && !MANY[p.lw];
        if ((c || p && PREP[p.lw]) && thing(n) && !object(n) && !(n.v && /[sx]/.test(n.v.form))) return "q";
        return c ? "n" : "v";
      }
      opens = !p || p.k === "p" && !PREP[p.lw] && p.lw !== "to";
      if (/[bs]/.test(f) && p && (c = prev(ws, i - 1)) && (/^(them|us|you)$/.test(p.lw) && c.lw === "of" ||
        /^(all|both)$/.test(p.lw) && PRON[c.lw] && !DET[c.lw])) return "v";
      if (f === "s" && p && MANY[p.lw] && n && (PREP[n.lw] || n.lw === "beside") && n.lw !== "of" && (c = prev(ws, j = i - 1)) &&
        (c.lw !== "other" || (c = prev(ws, --j))) && c.lw === "the" && (c = prev(ws, j - 1)) && c.lw === "of") return "v";
      if (f === "b") {
        if (x.lw === "need" && n && n.lw === "not") return "v";
        // two that each hold one; answers that look; from look to look; let the Brein of a holder end
        c = p && prev(ws, i - 1);
        if (c && p.lw === "each" && /^(which|that|who)$/.test(c.lw) && (!EITHER[x.lw] || n && n.lw === "already")) return "v";
        if (c && EITHER[x.lw] && (p.lw === "that" && c.k === "v" && !(n && object(n) && !WH[n.lw]) || p.lw === "to" && c.lw === x.lw)) return "n";
        if (c && (!n || PREP[n.lw] || n.lw === "to") && (thing(p) && !p.own || p.lw === "third" && !EITHER[x.lw])) {
          if (x.lw === "end" && n && n.lw === "by") return "v";
          for (j = i - 1; (o = prev(ws, j)) && ws[j].k !== "v"; j--);
          if (!o && ws[j].lw === "let") return "v";
        }
        // more of the Leden of its Waarneming answer that one
        if (EITHER[x.lw] && p && /[nt]/.test(p.k) && n && n.lw === "that" && (c = next(ws, i + 1)) && c.lw === "one" && (c = prev(ws, i - 1)) && DET[c.lw] && (c = prev(ws, i - 2)) && c.lw === "of") return "v";
        // two that reach for the same light compound and share it
        if (EITHER[x.lw] && p && !owns(p) && n && n.lw === "and" && (c = next(ws, i + 1)) && c.v && c.v.form === "b" && (c = next(ws, i + 2)) && /^(it|them)$/.test(c.lw)) return "v";
        // lets one go; those that live on carry it
        if (p && ONE[p.lw] && (c = prev(ws, i - 1)) && /^lets?$/.test(c.lw)) return "v";
        if (!EITHER[x.lw] && p && PREP[p.lw] && n && (n.k === "a" && !DET[n.lw] && !ONE[n.lw] && !ADV[n.lw] || /^(it|them|him|us|me)$/.test(n.lw))) return "v";
        if (p && (p.k === "t" || p.k === "n" && !PRON[p.lw] || p.lw === "other") && !p.own && !plural(p) && (c = prev(ws, i - 1)) && (DET[c.lw] || ONE[c.lw] || c.lw === "that" || c.lw === "one")) {
          d = prev(ws, i - 2);
          if (d && (/^(lets?|makes?|made)$/.test(d.lw) && (p.lw !== "other" || !n || PREP[n.lw]) || d.lw === "and" && !n && p.w !== p.lw && prev(ws, i - 3))) return "v";
          for (d = p, j = i - 1; d && d.k === "a" && !DET[d.lw] && !ADV[d.lw] && !/ly$/.test(d.lw); j--) d = prev(ws, j);
        }
        if (p && p.v && p.v.form === "s" && object(n) && (!WH[n.lw] || n.lw === "that") && (c = prev(ws, i - 1)) && c.lw === "it") return "v";
        if (p && p.lw === "that" && n && n.lw === "no" && (c = next(ws, i + 1)) && c.lw === "longer") return "n";
        if (p && p.lw === "all" && !n && !prev(ws, i - 1)) return "n";
        if (det || d && PREP[d.lw] || p && ONE[p.lw] && !(PAST[x.lw] && n && (PRON[n.lw] || PREP[n.lw] && n.lw !== "of"))) return "n";
        if (EITHER[x.lw] && p && p.k === "v" && !LETS[p.lw] && !(PAST[x.lw] && (BE[p.lw] || AUX[p.lw]))) return "n";
        if (p && p.lw === "that" && (n && n.v && /[sx]/.test(n.v.form) || (c = prev(ws, i - 1)) &&
          ((PREP[c.lw] || /^(along|after|before|past|around|about)$/.test(c.lw)) && !object(n) || c.k === "v" && n && /^(to|between)$/.test(n.lw)))) return "n";
      } else if (f === "s") {
        c = p && prev(ws, i - 1);
        // at which likes come; fungal lines; between animal lines
        if (EITHER[x.v.stem] && p && (p.lw === "which" && c && PREP[c.lw] && n && n.v || p.k === "a" && !ADV[p.lw] && !ONE[p.lw] && !MANY[p.lw] &&
          !/(?:ly|^other|^each|^every|^much)$/.test(p.lw) && !(d && owns(d)) && !(n && object(n) && n.lw !== "each" && !(c && PREP[c.lw])) &&
          !(c && c.v && (c.v.form === "d" || c.v.stem === "stay")) && !(p.lw === "whole" && n && n.lw === "at") ||
          p.lw === "half" || p.k === "n" && c && /^(between|among)$/.test(c.lw) && !n)) return "n";
        // has looks of its own
        if (EITHER[x.v.stem] && p && /^(has|have|had)$/.test(p.lw) && n && n.lw === "of") return "n";
        // takes turns; both across joins it; the one with many stands on the rest; four structural states
        if (EITHER[x.v.stem] && p && /^t(?:akes?|ook|aking)$/.test(p.lw) && !(c && owns(c)) && (!n || n.k === "p")) return "n";
        if (c && object(n) && p.lw === "across" || c && p.lw === "many" && c.lw === "with" && n && n.lw === "on") return "v";
        if (d && d !== p && MANY[d.lw] && !/^(all|both)$/.test(d.lw)) return "n";
        if (c && (p.lw === "other" && (c.lw === "each" || c.lw === "no" && object(n)) || c.lw === "of" && /^[a-z]'s$/.test(p.lw) && n && PREP[n.lw])) return "v";
        if (p && p.lw === "by" && n) {
          if (c && PRON[c.lw] && !DET[c.lw]) return "v";
          if (DET[n.lw] || n.lw === "and" || /ed$/.test(n.lw)) return "n";
        }
        // of the smaller reaches the larger; seven leaves one over, six nests evenly
        if (n && (det && p !== d && DET[n.lw] && (compared(p.lw) || p.lw === "other") ||
          p && MANY[p.lw] && p.w !== p.lw && !prev(ws, i - 1) && (n.lw === "one" || /ly$/.test(n.lw)))) return "v";
        if (!EITHER[x.v.stem] && n && p && (p.lw === "own" && (PREP[n.lw] || DET[n.lw] || n.lw === "to") || p.lw === "less" && d && d.lw === "the" || MANY[p.lw] && (DET[n.lw] ||
          n.lw === "at" && (c = prev(ws, i - 1)) && c.lw === "between") || p.lw === "other" && d && d.lw === "that" ||
          p.lw === "of" && object(n) && (n.lw !== "that" || (c = next(ws, i + 1)) && ONE[c.lw]))) return "v";
        if (det && !(p !== d && d.lw === "the" && /^(first|second|third|last|next|other|same)$/.test(p.lw))) return "n";
        if (p && (MANY[p.lw] || OF[p.lw] || p.lw === "other" && !(d && d.lw === "the"))) return "n";
      } else if (f === "g") {
        // leaves the other standing there
        if (p && p.lw === "other" && (c = prev(ws, i - 1)) && c.lw === "the" && (c = prev(ws, i - 2)) && c.v && /^(leave|find|keep)$/.test(c.v.stem)) return "v";
        if (p && MANY[p.lw] && (c = prev(ws, i - 1)) && DET[c.lw] && (c = prev(ws, i - 2)) && c.lw === "of") return "v";
        if (det || p && (ONE[p.lw] || MANY[p.lw] || p.lw === "that")) {
          if (!det && object(n)) return "v";
          return thing(n) ? "q" : "g";
        }
        if (p && (PREP[p.lw] || p.lw === "to")) return !n || n.k === "p" || n.v && /[sx]/.test(n.v.form) ? "g" : "v";
        if (n && (n.lw === "of" || opens && n.v && /[sx]/.test(n.v.form)) && !(p && BE[p.lw])) return "g";
        return "v";
      } else {
        if ((det || p && (ONE[p.lw] || MANY[p.lw] || PREP[p.lw])) && thing(n) && !object(n)) return "q";
        if (det && x.lw === "thought") return "n";
        // observer and observed are one
        if (n && BE[n.lw] && (!p || p.lw === "and" && (c = prev(ws, i - 1)) && c.k === "n")) return "g";
        if (p && !n && /^an?$/.test(p.lw)) return "q";
        return "v";
      }
      if (!EITHER[x.v.stem]) return "v";
      // a thing, unless it stands where a deed does
      if (!p) return x.gap && f === "s" && x.w === x.lw && n && (object(n) || n.k !== "v" && n.k !== "n" && n.k !== "t") ||
        f === "b" && x.w !== x.lw && n && (object(n) && !WH[n.lw] || /^(at|for|to)$/.test(n.lw)) ||
        f === "b" && x.w === x.lw && n && n.lw === "from" && (c = next(ws, i + 1)) && /^(it|them)$/.test(c.lw) ? "v" : "n";
      if (WHO[p.lw] || AUX[p.lw] || LETS[p.lw]) return "v";
      // levels come: the first of two deeds in a row is a thing
      if (f === "s" && n && n.v && n.v.form === "b" && !EITHER[n.lw] && (!PAST[n.lw] || n.lw === "come") && (!n.both || (c = next(ws, i + 1)) && c.lw === "to")) return "n";
      if (ADV[p.lw] || /ly$/.test(p.lw)) return "v";
      if (f === "b") return plural(p) || opens && object(n) && !WH[n.lw] ? "v" : "n";
      if (PREP[p.lw]) return !n || n.k === "p" || n.v && n.v.form === "x" ? "n" : "v";
      if (n && n.v && /[sx]/.test(n.v.form)) {
        c = prev(ws, i - 1); d = c && prev(ws, i - 2);
        return f === "s" && d && (/^(a|an)$/.test(c.lw) && d.lw === "what" || c.lw === "that" && thing(d)) ? "v" : "n";
      }
      if (p.k === "v") {
        if (p.lw === "are" || n && n.lw === "of" && (c = next(ws, i + 1)) && DET[c.lw]) return "n";
        for (j = i - 1, c = p; c; j--) { d = prev(ws, j); if ((WH[c.lw] || c.lw === "whose") && !(c.lw === "that" && d && PREP[d.lw])) return "v"; c = d; }
        return "n";
      }
      return plural(p) && p.lw !== "leden" && !ONE[p.lw] ? "n" : "v";
    }

    function cap(w) { return w.charAt(0).toUpperCase() + w.slice(1); }

    var L = "A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F";
    var TOKEN = new RegExp("[" + L + "]+(?:['’\u2011-][" + L + "]+)*", "g");
    // Symbols stay as written: one-letter variables (x, y, e), units (nm, eV, kT)
    // and any word touching a subscript, an underscore, a digit, Greek or a math sign.
    var SYMBOLIC = /[_0-9\u0300-\u036F\u0370-\u03FF\u00B2\u00B3\u00B9\u00B7\u1D62-\u1D6A\u2070-\u209F\u2190-\u21FF\u2200-\u22FF\u27C0-\u27FF\u2A00-\u2AFF\u2016^=+\/]/;
    var UNIT = set("nm mm cm km kg mg ml ms ns ps fs kb bp mol kcal ppm");
    function symbolic(w, before, after) {
      var base = w.replace(/['\u2019]s$/, "");
      if (base.length === 1) return !/^[aAI]$/.test(base);
      if (UNIT[w] || /^[a-z]{1,2}[A-Z]/.test(w) || /^[A-Za-z][-\u2011]/.test(w)) return true;
      if (SYMBOLIC.test(before) || SYMBOLIC.test(after)) return true;
      return after === "(" && w === w.toLowerCase() && w.length <= 6;
    }
    // The Speelgoed's own words, read from its Lexicon, stay nouns:
    // Held is not a verb here, nor Signaal an adjective.
    var TERMS = Object.create(null);
    ((window.Speelgoed && window.Speelgoed.terms) || []).forEach(function (w) { TERMS[w.toLowerCase()] = 1; });
    var ENDINGS = ["s", "es", "en", "n", "’s", "'s"];
    function isTerm(w) {
      if (w.charAt(0) === w.charAt(0).toLowerCase()) return false;
      var lw = w.toLowerCase();
      if (TERMS[lw]) return true;
      for (var i = 0; i < ENDINGS.length; i++) {
        var e = ENDINGS[i];
        if (lw.length > e.length + 1 && lw.slice(-e.length) === e && TERMS[lw.slice(0, -e.length)]) return true;
      }
      return false;
    }
    var NOTOWN = /^(it|that|what|there|let|who|he|she|here|where|how)'s$/;
    function word(w, at) {
      var c = classify(w), lw = plain(w);
      // thirty-seven counts as seven does
      if (/^(?:twen|thir|for|fif|six|seven|eigh|nine)ty-/.test(lw)) { c = { k: "n" }; lw = "two"; }
      return { w: w, lw: lw, at: at, k: c.k, v: c.v, both: c.both, own: /'s$/.test(lw) && !NOTOWN.test(lw), gap: true };
    }
    // t: one of its own words, or a symbol, which stay as they are written
    function read(text, lead, tail) {
      var ws = [], last = 0, m, x, between, i;
      if (lead) ws.push(lead);
      TOKEN.lastIndex = 0;
      while ((m = TOKEN.exec(text)) !== null) {
        x = word(m[0], m.index);
        if (symbolic(m[0], text.charAt(m.index - 1), text.charAt(m.index + m[0].length)) || isTerm(m[0])) { x.k = "t"; x.v = null; x.both = false; }
        between = text.slice(last, m.index);
        x.gap = !ws.length || !/^['’]?\s+$/.test(between);
        if (!x.gap && /^['’]/.test(between)) ws[ws.length - 1].own = true;
        // a number stands before it: 12 looks, takes Λ looks
        if (x.gap && (/(^|\s)\d+\s+$/.test(between) || /^\s+[\u0391-\u03A9]\S*\s+$/.test(between) && ws.length && ws[ws.length - 1].lw === "takes")) { ws.push({ w: "two", lw: "two", at: -1, k: "n", gap: true }); x.gap = false; }
        ws.push(x);
        last = m.index + m[0].length;
      }
      if (tail) { tail.gap = !/^\s+$/.test(text.slice(last)); ws.push(tail); }
      for (i = 0; i < ws.length; i++) if (ws[i].at >= 0) ws[i].k = role(ws, i);
      return ws;
    }
    // The word beside a stretch of text, where that stands in an element of its own.
    function beside(node, back) {
      var o = back ? node.previousSibling : node.nextSibling, t, m;
      if (!o || o.nodeType !== 1) return null;
      t = o.textContent.replace(/\s*\([^()]*\)\s*$/, "");
      m = (back ? new RegExp("([" + L + "]+)$") : new RegExp("^([" + L + "]+)")).exec(t);
      return m ? { w: m[1], lw: m[1].toLowerCase(), at: -1, k: "t", gap: true } : null;
    }
    // Plain words gather into one text node; only marked ones get an
    // element of their own.
    function transformText(node) {
      var text = node.nodeValue;
      if (!/[A-Za-z]/.test(text)) return;
      var frag = document.createDocumentFragment();
      var plain = "", last = 0, wrapped = false;
      function wrap(tag, cls, w) {
        if (plain) { frag.appendChild(document.createTextNode(plain)); plain = ""; }
        var e = document.createElement(tag); e.className = cls;
        e.textContent = w; frag.appendChild(e);
        wrapped = true;
      }
      read(text, beside(node, true), beside(node, false)).forEach(function (x) {
        if (x.at < 0) return;
        plain += text.slice(last, x.at);
        if (x.k === "v") wrap("strong", "tu-v", x.w);
        else if (x.k === "g") wrap("strong", "tu-v", cap(x.w));
        else if (x.k === "q") wrap("strong", "tu-v tu-a", x.w);
        else if (x.k === "a") wrap("em", "tu-a", x.w);
        else plain += x.k === "n" ? cap(x.w) : x.w;
        last = x.at + x.w.length;
      });
      plain += text.slice(last);
      if (!wrapped) { if (plain !== text) node.nodeValue = plain; return; }
      if (plain) frag.appendChild(document.createTextNode(plain));
      node.parentNode.replaceChild(frag, node);
    }
    var SKIP = { SCRIPT: 1, STYLE: 1, CODE: 1 };

    /* The Page:
       II.1 the Spark — the first character is light, the first witness
       II.2 binding depth — the more sentences a paragraph binds, the closer
            its lines stand (.unary, .binary, .trinary in styles.css)
       II.3 the Threshold Gap — one uniform blank between paragraphs */
    function sentenceCount(el) {
      // a short line under a paragraph stands by itself and is not counted
      var line = $(".aside", el), t = el.textContent || "";
      if (line) t = t.slice(0, -line.textContent.length);
      var m = t.match(/[.!?…]+(?=[\s'")\]»”’]|$)/g);
      return m && m.length ? m.length : 1;
    }
    function spark(el) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          var p = n.parentNode;
          if (!p || SKIP[p.nodeName]) return NodeFilter.FILTER_REJECT;
          if (p.closest && p.closest(".math,.num,.spark")) return NodeFilter.FILTER_REJECT;
          return n.nodeValue && /\S/.test(n.nodeValue)
            ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      });
      var n = walker.nextNode();
      if (!n) return;
      var text = n.nodeValue, i = text.search(/\S/);
      var ch = String.fromCodePoint(text.codePointAt(i));
      var b = document.createElement("b");
      b.className = "spark";
      b.textContent = ch;
      var parent = n.parentNode;
      if (i > 0) parent.insertBefore(document.createTextNode(text.slice(0, i)), n);
      parent.insertBefore(b, n);
      n.nodeValue = text.slice(i + ch.length);
    }
    function applyPage(el) {
      var c = sentenceCount(el);
      el.classList.add("page-p", c === 1 ? "unary" : c === 2 ? "binary" : "trinary");
      spark(el);
    }

    function processBlock(el) {
      if (!el || el.dataset.tu) return;
      el.dataset.tu = "1";
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          var p = n.parentNode;
          if (!p || SKIP[p.nodeName]) return NodeFilter.FILTER_REJECT;
          if (p.closest && p.closest("a,code,strong,em,b,i,.equation,.math,.num"))
            return NodeFilter.FILTER_REJECT;
          return n.nodeValue && /[A-Za-z]/.test(n.nodeValue)
            ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      });
      var nodes = [], n;
      while ((n = walker.nextNode())) nodes.push(n);
      nodes.forEach(function (nd) { try { transformText(nd); } catch (e) { } });
      // the Page governs answer paragraphs only — stage furniture
      // (tagline, colophon) keeps its own designed geometry
      if (el.tagName === "P" && !el.closest(".oracle-tagline,.charge-peek")) {
        try { applyPage(el); } catch (e) { }
      }
    }

    var main = $("main");
    if (!main) return;
    // The Checks, the short lines, the lines quoted, the heads of tables and
    // the captions keep their words as they are written.
    function eligible() {
      return $$("p,li,blockquote,td,dd", main).filter(function (el) {
        return !el.closest(".copy-panel,.menu,.topbar,.seal,.orb-choices,.scrolls,.vision-name,.overture,#m-sources," +
          ".check,.quoted,.verse") && !el.classList.contains("aside");
      });
    }
    var blocks = eligible();
    // What already stands on the page at once; the closed text a little in every
    // idle moment, and what is left of it when it opens.
    var closed = blocks.filter(function (b) {
      if (revealEl && revealEl.hidden && revealEl.contains(b)) return true;
      processBlock(b);
    }), at = 0;
    function shape(more) { while (at < closed.length && more()) processBlock(closed[at++]); }
    shapeAll = function () { shape(function () { return true; }); };
    var idle = window.requestIdleCallback || function (f) {
      setTimeout(function () {
        var end = Date.now() + 8;
        f({ timeRemaining: function () { return end - Date.now(); } });
      }, 16);
    };
    (function next() {
      idle(function (left) {
        shape(function () { return left.timeRemaining() > 1; });
        if (at < closed.length) next();
      });
    })();

    /* III. the Silence — one extra blank line after each major answer.
       Interior silences hold a Breath (U+200B, remembered rest); the last
       holds a Bond (U+2060, waiting) — the library never closes. */
    var answers = $$("#Speelgoed-reveal > .m-section");
    answers.forEach(function (sec, i) {
      var sil = document.createElement("div");
      sil.className = "silence";
      sil.setAttribute("aria-hidden", "true");
      sil.textContent = i === answers.length - 1 ? "⁠" : "​";
      sec.appendChild(sil);
    });
  }

  /* ---------------------------------------------------------------
     X. The Drift — the same line in many tongues, barely there.
     The lines are the Maxim, read from the text by speelgoed.js.
     --------------------------------------------------------------- */
  var driftEl = $("#quote-drift");
  if (driftEl && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
    textReady.then(function () {
      var dQ = (window.Speelgoed && window.Speelgoed.maxim) || [];
      if (!dQ.length) return;
      var dIdx = 0;
      function dDrift() {
        driftEl.textContent = dQ[dIdx];
        driftEl.style.opacity = ".2";
        dIdx = (dIdx + 1) % dQ.length;
        setTimeout(function () {
          driftEl.style.opacity = "0";
          setTimeout(dDrift, 2600);
        }, 8000);
      }
      setTimeout(dDrift, 3000);
    });
  }
})();
