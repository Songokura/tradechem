/* ============================================================
   TRADECHEM - скрипт страницы.
   Плиты и слой, набирающий толщину · сцена героя · перевод RU/KZ · меню · каталог ·
   цены из таблицы · окно описания товара · кнопки «Оставить заявку» → форма → WhatsApp.
   Плавная прокрутка - Lenis (assets/vendor), только на устройствах с мышью.
   ============================================================ */
(function(){
"use strict";
var WA = "77713203740";                 /* WhatsApp TradeChem */
var RED = matchMedia("(prefers-reduced-motion: reduce)").matches;
var HAS_IO = typeof IntersectionObserver === "function";
var root = document.documentElement;

/* ---------------- ПЛАВНАЯ ПРОКРУТКА ---------------- */
var lenis = null;
if (!RED && typeof window.Lenis === "function" && matchMedia("(hover:hover) and (pointer:fine)").matches) {
  try {
    lenis = new window.Lenis({lerp: 0.11, wheelMultiplier: 1});
    var lraf = function(t){ lenis.raf(t); requestAnimationFrame(lraf); };
    requestAnimationFrame(lraf);
  } catch(e){ lenis = null; }
}
function scrollToY(y, smooth){
  y = Math.max(0, y);
  if (lenis) lenis.scrollTo(y, {immediate: !smooth, force: true});
  else scrollTo({top: y, behavior: smooth && !RED ? "smooth" : "auto"});
}
function lockScroll(on){
  if (lenis) { if (on) lenis.stop(); else lenis.start(); }
  else document.body.classList.toggle("pm-lock", on);
}

/* ---------------- КОНВЕРСИИ GOOGLE ADS ----------------
   Ярлыки заданы в index.html (window.TC_CONV). Основная - отправка заявки,
   клик по кнопке WhatsApp - дополнительная (контакт). */
function conv(key){
  var id = (window.TC_CONV || {})[key];
  if (!id || typeof window.gtag !== "function") return;
  window.gtag("event", "conversion", {send_to: id, value: 1.0, currency: "USD"});
}

/* клик по кнопке WhatsApp; окно после отправки формы открывается через window.open и сюда не попадает */
document.addEventListener("click", function(e){
  var a = e.target.closest ? e.target.closest('a[href*="wa.me/"]') : null;
  if (a) conv("contact");
});
/* клик по номеру телефона - конверсия «Интерактивные номера телефонов» (основная) */
document.addEventListener("click", function(e){
  var a = e.target.closest ? e.target.closest('a[href^="tel:"]') : null;
  if (a) conv("phone");
});

/* ---------------- КАЗАХСКИЙ СЛОВАРЬ ----------------
   Лежит в assets/lang/kk.js и грузится только когда человек сам выбрал KZ
   (или открыл ?lang=kk / выбрал раньше). В разметке и в этом файле казахского текста нет:
   проверка Google Ads («Неподдерживаемый язык») видит только русский сайт.
   Версия файла - из ?v= этого скрипта, бампается вместе с остальными ассетами.
   Ключа нет → строка остаётся русской. */
var ASSET_V = ((document.currentScript && document.currentScript.src.match(/[?&]v=([^&]+)/)) || [])[1] || "";
var KK = null;   /* window.SITE_KK после загрузки */
var KZ = {};
function loadKK(done){
  if (KK) return done();
  var s = document.createElement("script");
  s.src = "assets/lang/kk.js" + (ASSET_V ? "?v=" + ASSET_V : "");
  s.onload = function(){ if (window.SITE_KK){ KK = window.SITE_KK; KZ = KK.dict || {}; } done(); };
  s.onerror = function(){ done(); };
  document.head.appendChild(s);
}

/* тексты заявки, которая уходит в WhatsApp после отправки формы */
var MSG_RU = {hello:"Здравствуйте! Заявка с сайта TradeChem.", reason:"Причина", name:"Имя", phone:"Телефон", note:"Комментарий", item:"Позиция: {n} ({t})", area:"Площадь объекта", city:"Город"};
function MSG(){ return (curLang() === "kk" && KK && KK.msg) ? KK.msg : MSG_RU; }

/* ---------------- ПЕРЕВОД ---------------- */
var RU = {"pm.ask": "По запросу"};
function snapshot(){
  document.querySelectorAll("[data-i]").forEach(function(el){ if (RU[el.dataset.i] === undefined) RU[el.dataset.i] = el.innerHTML; });
  document.querySelectorAll("[data-i-alt]").forEach(function(el){ RU[el.dataset.iAlt] = el.alt; });
  document.querySelectorAll("[data-i-aria]").forEach(function(el){ RU[el.dataset.iAria] = el.getAttribute("aria-label"); });
  document.querySelectorAll("[data-i-c]").forEach(function(el){ RU[el.dataset.iC] = el.getAttribute("content"); });
  document.querySelectorAll("[data-i-ph]").forEach(function(el){ RU[el.dataset.iPh] = el.getAttribute("placeholder"); });
}
function pick(k, kk){ return (kk && KZ[k] !== undefined) ? KZ[k] : RU[k]; }
function curLang(){ return root.lang === "kk" ? "kk" : "ru"; }

function applyLang(lang){
  var kk = lang === "kk" && !!KK;       /* словарь не загрузился - остаёмся на русском */
  root.setAttribute("lang", kk ? "kk" : "ru");
  document.querySelectorAll("[data-i]").forEach(function(el){
    var v = pick(el.dataset.i, kk); if (v !== undefined) el.innerHTML = v;
  });
  document.querySelectorAll("[data-i-alt]").forEach(function(el){
    var v = pick(el.dataset.iAlt, kk); if (v !== undefined) el.alt = v;
  });
  document.querySelectorAll("[data-i-aria]").forEach(function(el){
    var v = pick(el.dataset.iAria, kk); if (v !== undefined) el.setAttribute("aria-label", v);
  });
  document.querySelectorAll("[data-i-c]").forEach(function(el){
    var v = pick(el.dataset.iC, kk); if (v !== undefined) el.setAttribute("content", v);
  });
  document.querySelectorAll("[data-i-ph]").forEach(function(el){
    var v = pick(el.dataset.iPh, kk); if (v !== undefined) el.setAttribute("placeholder", v);
  });
  var og = document.querySelector('meta[property="og:locale"]');
  if (og) og.setAttribute("content", kk ? "kk_KZ" : "ru_RU");
  document.querySelectorAll(".lang button").forEach(function(b){
    var on = b.getAttribute("data-lang") === (kk ? "kk" : "ru");
    b.classList.toggle("is-active", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
  try { localStorage.setItem("tc-lang", kk ? "kk" : "ru"); } catch(e){}
  renderPrices();
  if (pmSku) fillModal(pmSku);
  requestAnimationFrame(fitText);
}
function initLang(){
  var url = new URLSearchParams(location.search).get("lang");
  var saved = null;
  try { saved = localStorage.getItem("tc-lang"); } catch(e){}
  /* ?lang= в адресе главнее сохранённого выбора: русское объявление всегда открывает русский сайт.
     Язык по navigator.language не угадываем - казахский только явным выбором человека. */
  var lang = (url === "kk" || url === "ru") ? url : (saved === "kk" ? "kk" : "ru");
  setLang(lang);
}
function setLang(lang){
  if (lang === "kk") loadKK(function(){ applyLang("kk"); });
  else applyLang("ru");
}
document.querySelectorAll(".lang button").forEach(function(b){
  b.addEventListener("click", function(){ setLang(b.getAttribute("data-lang")); });
});

/* дисплейные строки: казахский длиннее - ужимаем, пока не влезет */
function fitText(){
  document.querySelectorAll(".h1 .l1, .kcity").forEach(function(el){
    el.style.fontSize = "";
    if (getComputedStyle(el).whiteSpace !== "nowrap") return;   /* на телефоне строка переносится сама */
    var box = el.parentElement.clientWidth;
    if (!box) return;
    var size = parseFloat(getComputedStyle(el).fontSize), base = size;
    while (el.scrollWidth > box + 1 && size > base * 0.55) {
      size *= 0.95;
      el.style.fontSize = size + "px";
    }
  });
}
var ftTimer;
addEventListener("resize", function(){ clearTimeout(ftTimer); ftTimer = setTimeout(fitText, 200); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitText);

/* ---------------- МЕНЮ ---------------- */
var burger = document.getElementById("burger");
var mnav = document.getElementById("mnav");
function closeMenu(){
  if (!document.body.classList.contains("menu-open")) return;
  document.body.classList.remove("menu-open");
  if (burger) burger.setAttribute("aria-expanded", "false");
  if (lenis) lenis.start();
}
if (burger) burger.addEventListener("click", function(){
  var open = document.body.classList.toggle("menu-open");
  burger.setAttribute("aria-expanded", open ? "true" : "false");
  if (lenis) { if (open) lenis.stop(); else lenis.start(); }
});
if (mnav) mnav.addEventListener("click", function(e){ if (e.target.closest("a")) closeMenu(); });
addEventListener("keydown", function(e){ if (e.key === "Escape") closeMenu(); });

/* ---------------- ЯКОРЯ ----------------
   Ссылка вида #p-<артикул> (чипы товаров в плитах) ведёт к карточке каталога: см. goCard ниже. */
var HH = function(){ return parseFloat(getComputedStyle(root).getPropertyValue("--hh")) || 64; };
document.addEventListener("click", function(e){
  var a = e.target.closest('a[href^="#"]'); if (!a) return;
  var id = a.getAttribute("href").slice(1); if (!id) return;
  var t = document.getElementById(id); if (!t) return;
  e.preventDefault();
  closeMenu();
  if (id.indexOf("p-") === 0 && t.classList.contains("card")) { goCard(t, true); return; }
  if (a.dataset.cat) setFilter(a.dataset.cat);
  var top = t.getBoundingClientRect().top + scrollY - (t.classList.contains("pw") ? 0 : HH() + 12);
  scrollToY(top, true);
  try { history.pushState(null, "", "#" + id); } catch(err){}
});

/* Чип товара → карточка в каталоге: включаем нужный отдел, если карточка скрыта фильтром,
   раскрываем «весь каталог» на телефоне, плавно едем к карточке и коротко её подсвечиваем. */
var hitTimer;
function goCard(card, smooth){
  if (card.hidden) setFilter(card.dataset.g);
  if (card.classList.contains("more-hide")) expandCatalog();
  card.classList.add("in");
  var r = card.getBoundingClientRect(), H = innerHeight;
  var top = r.top + scrollY - Math.max(HH() + 16, (H - r.height) / 2);
  scrollToY(top, smooth);
  clearTimeout(hitTimer);
  card.classList.remove("hit");
  hitTimer = setTimeout(function(){
    void card.offsetWidth;
    card.classList.add("hit");
    hitTimer = setTimeout(function(){ card.classList.remove("hit"); }, 2200);
  }, smooth ? 650 : 60);
  try { history.replaceState(null, "", "#" + card.id); } catch(err){}
}

/* ---------------- ПЛИТЫ И СЛОЙ ----------------
   Один слушатель scroll через rAF: геометрия всех .pw читается пакетом,
   потом пишутся CSS-переменные --enter / --exit / --stay / --open.
   --open раскрывает кадр плиты из тонкой полосы-слоя в полную высоту (clip-path в CSS). */
var pws = [].slice.call(document.querySelectorAll(".pw"));
var heroPw = document.getElementById("top");
var bar = document.getElementById("bar");
var kont = document.getElementById("kontakty");
function clamp(v){ return v < 0 ? 0 : (v > 1 ? 1 : v); }
function update(){
  var H = innerHeight || root.clientHeight;
  var rects = pws.map(function(pw){ return pw.getBoundingClientRect(); });   /* чтение пакетом */
  var kTop = kont ? kont.getBoundingClientRect().top : Infinity;
  pws.forEach(function(pw, i){
    var r = rects[i];
    if (r.bottom < -H || r.top > 2 * H) return;                 /* далеко за экраном - не считаем */
    var enter = clamp(1 - r.top / H);
    var exit  = clamp(1 - r.bottom / H);
    var stay  = r.height > H + 1 ? clamp(-r.top / (r.height - H)) : enter;
    pw.style.setProperty("--enter", enter.toFixed(3));
    pw.style.setProperty("--exit",  exit.toFixed(3));
    pw.style.setProperty("--stay",  stay.toFixed(3));
    /* слой набирает толщину медленнее, чем въезжает плита: его нижняя кромка всё время в кадре */
    pw.style.setProperty("--open",  Math.pow(clamp(enter / 0.96), 1.9).toFixed(3));
    pw.classList.toggle("gone", exit >= 1);
    if (enter > 0.62) pw.classList.add("on");
  });
  /* липкая панель: видна сразу с первого экрана, прячется на контактах */
  if (bar) bar.classList.toggle("show", !(kTop < H * 0.6));
}
if (RED) {
  root.classList.add("no-plate");
  pws.forEach(function(pw){ pw.classList.add("on"); });
  if (bar) bar.classList.add("show");
} else {
  var tick = false;
  addEventListener("scroll", function(){
    if (tick) return; tick = true;
    requestAnimationFrame(function(){ tick = false; update(); });
  }, {passive:true});
  var lastW = innerWidth;
  addEventListener("resize", function(){ if (innerWidth !== lastW || innerWidth > 900){ lastW = innerWidth; update(); } });
  addEventListener("load", update);
  if (heroPw) heroPw.classList.add("on");
  update();
}
window.plateSync = function(){ update(); };
/* поле в фокусе (открыта клавиатура) - панель не закрывает его снизу */
if (bar) {
  document.addEventListener("focusin", function(e){ if (e.target.matches("input,select,textarea")) document.body.classList.add("typing"); });
  document.addEventListener("focusout", function(){ document.body.classList.remove("typing"); });
}

/* ---------------- СЦЕНА ГЕРОЯ ----------------
   Стальная балка в разрезе с защитным слоем. Три испытания: огонь (слой вспучивается в пену),
   вода (капли собираются бусинами и скатываются), коррозия (участок без покрытия ржавеет).
   Сама проходит по кругу, пока человек не выбрал испытание кнопкой. Вне экрана - пауза. */
(function(){
  var scene = document.getElementById("scene"), ui = document.getElementById("scui");
  if (!scene) return;
  var order = ["fire", "water", "rust"], idx = -1, timer = null, manual = false, visible = true;
  function set(s){
    scene.setAttribute("data-s", s);
    if (!ui) return;
    ui.querySelectorAll(".sc-btns button").forEach(function(b){
      b.setAttribute("aria-pressed", b.getAttribute("data-s") === s ? "true" : "false");
    });
    ui.querySelectorAll(".sc-c").forEach(function(c){ c.classList.toggle("on", c.getAttribute("data-for") === s); });
  }
  function next(){ idx = (idx + 1) % order.length; set(order[idx]); }
  function play(){
    clearInterval(timer); timer = null;
    if (manual || RED || !visible || document.hidden) return;
    timer = setInterval(next, 6500);
  }
  if (ui) ui.addEventListener("click", function(e){
    var b = e.target.closest("button[data-s]"); if (!b) return;
    manual = true; clearInterval(timer);
    idx = order.indexOf(b.getAttribute("data-s"));
    set(order[idx]);
  });
  if (RED) { idx = 0; set("fire"); return; }
  setTimeout(function(){ if (!manual){ next(); play(); } }, 1400);
  if (HAS_IO) new IntersectionObserver(function(es){
    visible = es[0].isIntersecting;
    scene.classList.toggle("off", !visible);
    play();
  }, {threshold: 0.05}).observe(scene);
  document.addEventListener("visibilitychange", play);
})();

/* ---------------- ПОЯВЛЕНИЕ ---------------- */
if (HAS_IO) {
  if (!RED) root.classList.add("js");
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } });
  }, {threshold:.12, rootMargin:"0px 0px -6% 0px"});
  document.querySelectorAll(".grid, .ra-grid, .sgrid, .tlist").forEach(function(g){
    [].forEach.call(g.children, function(el, i){ el.style.setProperty("--i", i % 4); });
  });
  document.querySelectorAll(".rv, .swell").forEach(function(el){ io.observe(el); });
  setTimeout(function(){ document.querySelectorAll(".rv:not(.in), .swell:not(.in)").forEach(function(el){
    if (el.getBoundingClientRect().top < innerHeight) el.classList.add("in");
  }); }, 1500);
} else {
  document.querySelectorAll(".rv, .swell").forEach(function(el){ el.classList.add("in"); });
}

/* ---------------- КАТАЛОГ: фильтр и «показать все» ----------------
   Группы og / gi / po / ak / ra - по data-g карточки. Группа gr («Грунтовки») -
   сборная: показывает карточки с атрибутом data-primer, data-g у них не меняется. */
var setFilter = function(){};
var expandCatalog = function(){};
(function(){
  var fl = document.getElementById("filters"), grid = document.getElementById("grid"), more = document.getElementById("more");
  if (!fl || !grid) return;
  var cards = [].slice.call(grid.querySelectorAll(".card"));
  var expanded = false, MOB = 8, curG = "all";
  function apply(g){
    var shown = 0;
    curG = g;
    cards.forEach(function(c){
      var ok = g === "all" || c.dataset.g === g || (g === "gr" && c.hasAttribute("data-primer"));
      c.hidden = !ok;
      if (ok) { shown++; c.classList.toggle("more-hide", g === "all" && !expanded && shown > MOB); }
      else c.classList.remove("more-hide");
      if (ok) c.classList.add("in");
    });
    if (more) more.parentElement.classList.toggle("done", g !== "all" || expanded);
  }
  setFilter = function(g){
    var b = fl.querySelector('button[data-g="' + g + '"]'); if (!b) return false;
    fl.querySelectorAll("button").forEach(function(x){ x.classList.toggle("is-on", x === b); });
    apply(g);
    return true;
  };
  fl.addEventListener("click", function(e){
    var b = e.target.closest("button[data-g]"); if (!b) return;
    setFilter(b.dataset.g);
  });
  expandCatalog = function(){ expanded = true; apply(curG); };
  if (more) more.addEventListener("click", function(){
    expanded = true; apply("all");
  });
  /* ?cat=og|ak|gr|gi|po|ra|all - объявление ведёт сразу в нужный отдел каталога:
     фильтр включён до первого экрана, а в быстрой форме героя уже выбрано направление. */
  var cat = (new URLSearchParams(location.search).get("cat") || "").toLowerCase().replace(/[^a-z]/g, "");
  if (cat && setFilter(cat)){
    var hf = document.getElementById("zayavka-top");
    var sel = hf && hf.elements["Причина обращения"];
    var opt = sel && sel.querySelector('option[data-k="' + cat + '"]');
    if (opt) sel.value = opt.value;
  } else apply("all");
})();

/* ---------------- КАРТОЧКИ ТОВАРА ИЗ GOOGLE-ТАБЛИЦЫ ----------------
   Клиент правит таблицу, сайт читает её как CSV через gviz.
   Живые колонки - все: B товар · C тара · D цена точная · E единица · F цена «от».
   A (артикул) - технический ключ, по нему карточка находится, его не трогают.
   D заполнена → «4 200 ₸/кг». D пустая, F заполнена → «от 4 200 ₸/кг».
   Обе пустые → блок цены скрыт, в футере остаётся кнопка «Узнать цену».
   Порядок источников: кэш браузера (мгновенно) → таблица → prices.json (запасной
   прайс в репозитории, если Google недоступен). */
var SHEET_ID = "1oupf07NhRrjUnryWf8kb-EU1hyplGj21EeHxFilfAPg";
var SHEET_CSV = "https://docs.google.com/spreadsheets/d/" + SHEET_ID + "/gviz/tq?tqx=out:csv&gid=0";
var PRICES = null;   /* артикул → {n: товар, t: тара, v: цена, u: единица, ot: цена «от»} */
var UNIT_RU = {"за кг":"₸/кг", "за тару":"₸ за тару", "за шт":"₸/шт", "за литр":"₸/л"};

/* CSV с кавычками и переводами строк внутри ячеек */
function csvRows(t){
  var rows = [], row = [], cur = "", q = false;
  t = t.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (var i = 0; i < t.length; i++){
    var c = t.charAt(i);
    if (q){
      if (c === '"'){ if (t.charAt(i + 1) === '"'){ cur += '"'; i++; } else q = false; }
      else cur += c;
    }
    else if (c === '"') q = true;
    else if (c === ","){ row.push(cur); cur = ""; }
    else if (c === "\n"){ row.push(cur); rows.push(row); row = []; cur = ""; }
    else cur += c;
  }
  if (cur !== "" || row.length){ row.push(cur); rows.push(row); }
  return rows;
}
/* Число из человеческого ввода: «4 200», «3850,50», «5100 тг» → 4200 / 3850.5 / 5100.
   Текст без цифр («да», пусто) → 0. */
function num(x){
  var raw = String(x == null ? "" : x).replace(/[\s ]/g, "").replace(",", ".").replace(/[^\d.]/g, "");
  var v = parseFloat(raw);
  return isFinite(v) && v > 0 ? v : 0;
}
/* Строка таблицы → запись товара. Живыми должны быть ВСЕ колонки:
   A артикул (ключ) · B товар · C тара · D цена точная · E единица · F цена «от». */
function parsePrices(rows){
  var map = {};
  rows.forEach(function(r){
    var sku = (r[0] || "").trim();
    if (!sku || /^артикул$/i.test(sku)) return;
    var rec = {
      n: (r[1] || "").trim(),
      t: (r[2] || "").trim(),
      u: ((r[4] || "").trim() || "за кг").toLowerCase(),
      v: 0, ot: false
    };
    var v = num(r[3]), vo = num(r[5]);
    var flag = /^(да|и\u04d9|ия|от|yes|true)$/i.test((r[5] || "").trim());   /* старый формат колонки F */
    if (v > 0){ rec.v = v; rec.ot = flag; }
    else if (vo > 0){ rec.v = vo; rec.ot = true; }
    map[sku] = rec;
  });
  return map;
}
function money(n){
  var r = Math.round(n * 100) / 100;
  var s = (r % 1 ? r.toFixed(2) : r.toFixed(0)).split("."), int = s[0];
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (s[1] ? "," + s[1] : "");
}
/* Тара в казахской версии: «от 175 кг» → «175 кг-нан» (суффикс из kk.js). */
function taraTxt(t, kk){
  return (kk && KK && /^от\s/i.test(t)) ? t.replace(/^от\s*/i, "") + KK.tara : t;
}
/* Строка цены для карточки, чипа и окна описания: «2 600 ₸/кг», «от 2 600 ₸/кг» или пусто. */
function priceStr(p, kk){
  if (!p || !(p.v > 0)) return "";
  var unit = kk ? KK.unit : UNIT_RU;
  var s = money(p.v) + " " + (unit[p.u] || unit["за кг"]);
  return p.ot ? (kk ? s + KK.from : "от " + s) : s;
}
function renderPrices(){
  if (!PRICES) return;
  var kk = curLang() === "kk" && !!KK;
  /* чипы товаров в плитах: цена рядом с названием */
  document.querySelectorAll(".chip[data-sku]").forEach(function(a){
    var el = a.querySelector(".chip-p"); if (!el) return;
    var s = priceStr(PRICES[a.getAttribute("data-sku")], kk).replace(/ /g, "\u00a0");
    el.textContent = s; el.hidden = !s;
  });
  if (pmSku) fillModal(pmSku);
  document.querySelectorAll(".card[data-sku]").forEach(function(c){
    var box = c.querySelector(".pr"), btn = c.querySelector("[data-lead=item]");
    var p = PRICES[c.dataset.sku];
    if (!p){
      if (box) box.hidden = true;
      if (btn) btn.innerHTML = pick("b.price", kk);
      return;
    }
    /* B - название товара */
    var h3 = c.querySelector(".card-t");
    if (p.n){
      if (h3 && h3.textContent !== p.n) h3.textContent = p.n;
      if (c.dataset.name !== p.n) c.dataset.name = p.n;
    }
    /* C - тара */
    if (p.t){
      var tEl = c.querySelector(".tara"), tv = taraTxt(p.t, kk);
      if (tEl && tEl.textContent !== tv) tEl.textContent = tv;
      if (c.dataset.tara !== p.t) c.dataset.tara = p.t;
    }
    /* D + E + F - цена */
    if (!box) return;
    if (!(p.v > 0)){
      box.hidden = true;
      if (btn) btn.innerHTML = pick("b.price", kk);
      return;
    }
    box.textContent = priceStr(p, kk);
    box.hidden = false;
    if (btn) btn.textContent = kk ? KK.order : "Заказать";
  });
}
function setPrices(map, save){
  PRICES = map || {};
  renderPrices();
  if (save) try { localStorage.setItem("tc-prices2", JSON.stringify({t: Date.now(), d: PRICES})); } catch(e){}
}
function loadPrices(){
  if (!window.fetch) return;
  try {
    var c = JSON.parse(localStorage.getItem("tc-prices2") || "null");
    if (c && c.d && Date.now() - c.t < 7 * 864e5) setPrices(c.d, false);
  } catch(e){}
  fetch(SHEET_CSV, {cache: "no-store"})
    .then(function(r){ if (!r.ok) throw 0; return r.text(); })
    .then(function(t){ setPrices(parsePrices(csvRows(t)), true); })
    .catch(function(){
      if (PRICES) return;                                  /* кэш уже показан */
      fetch("prices.json", {cache: "no-store"}).then(function(r){ return r.json(); })
        .then(function(d){ setPrices(d, false); }).catch(function(){});
    });
}

/* ---------------- КНОПКИ «ОСТАВИТЬ ЗАЯВКУ» → ФОРМА ----------------
   Все обращения идут через форму: кнопки ведут на #zayavka и подставляют
   причину обращения (блок) и позицию (карточка каталога). Прокрутку делает обработчик якорей. */
var form = document.getElementById("zayavka");
var lastAuto = "";   /* текст, который подставили сами: чужой ввод не затираем */
document.addEventListener("click", function(e){
  var a = e.target.closest ? e.target.closest("a[data-lead]") : null;
  if (!a || !form) return;
  var kind = a.getAttribute("data-lead"), card = null;
  if (kind === "item") {
    card = a.getAttribute("data-sku") ? document.getElementById("p-" + a.getAttribute("data-sku")) : a.closest(".card");
    kind = card ? card.dataset.g : "";
  }
  var opt = kind && form.reason.querySelector('option[data-k="' + kind + '"]');
  if (opt) { form.reason.value = opt.value; form.reason.classList.remove("is-bad"); }
  if (card) {
    var tara = taraTxt(card.dataset.tara || "", curLang() === "kk");
    var pre = MSG().item.replace("{n}", card.dataset.name).replace("{t}", tara);
    if (!form.msg.value.trim() || form.msg.value === lastAuto) { form.msg.value = pre; lastAuto = pre; }
  }
  /* на десктопе курсор в первое пустое поле, когда прокрутка доедет */
  if (matchMedia("(hover:hover)").matches) setTimeout(function(){
    var f = !form.name.value.trim() ? form.name : (!normPhone(form.phone.value) ? form.phone : null);
    if (f) try { f.focus({preventScroll: true}); } catch(x){}
  }, 800);
});

/* ---------------- ОКНО ОПИСАНИЯ ТОВАРА ----------------
   Клик по фото, названию или «Описание» в карточке каталога. Русские описания - assets/products.js
   (window.TC_DESC), казахские - ключи desc.<артикул> в assets/lang/kk.js. Цена и тара - из таблицы цен.
   «Заказать» ведёт в форму заявки с подставленной позицией (тот же обработчик data-lead="item"). */
var pm = document.getElementById("pm"), pmSku = "", pmFrom = null, pmHide;
function fillModal(sku){
  var card = document.getElementById("p-" + sku); if (!card || !pm) return;
  var kk = curLang() === "kk" && !!KK;
  var q = function(id){ return document.getElementById(id); };
  var img = card.querySelector(".im img");
  if (img && q("pmImg").getAttribute("src") !== img.getAttribute("src")) q("pmImg").setAttribute("src", img.getAttribute("src"));
  q("pmGroup").textContent = (card.querySelector(".cg") || {}).textContent || "";
  q("pmName").textContent = card.dataset.name || "";
  q("pmShort").textContent = (card.querySelector(".cb > p") || {}).textContent || "";
  q("pmTara").textContent = taraTxt(card.dataset.tara || "", kk);
  var ps = priceStr(PRICES && PRICES[sku], kk), pe = q("pmPrice");
  pe.textContent = ps || pick("pm.ask", kk);
  pe.classList.toggle("ask", !ps);
  var txt = (kk && KZ["desc." + sku]) || ((window.TC_DESC || {})[sku] || {}).ru || "";
  var box = q("pmDesc"); box.textContent = "";
  txt.split("\n").forEach(function(par){
    if (!par.trim()) return;
    var p = document.createElement("p"); p.textContent = par; box.appendChild(p);
  });
  q("pmOrder").setAttribute("data-sku", sku);
}
function openModal(sku, from){
  if (!pm || !document.getElementById("p-" + sku)) return;
  clearTimeout(pmHide);
  pmSku = sku; pmFrom = from || document.activeElement;
  fillModal(sku);
  pm.hidden = false;
  void pm.offsetWidth;
  pm.classList.add("open");
  document.body.classList.add("pm-open");
  lockScroll(true);
  var b = pm.querySelector(".pm-b"); if (b) b.scrollTop = 0;
  var box = pm.querySelector(".pm-box");
  try { box.focus({preventScroll: true}); } catch(e){ box.focus(); }
}
function closeModal(keepFocus){
  if (!pm || !pmSku) return;
  pmSku = "";
  pm.classList.remove("open");
  document.body.classList.remove("pm-open");
  lockScroll(false);
  pmHide = setTimeout(function(){ pm.hidden = true; }, RED ? 0 : 320);
  if (!keepFocus && pmFrom && pmFrom.focus) try { pmFrom.focus({preventScroll: true}); } catch(e){}
  pmFrom = null;
}
document.addEventListener("click", function(e){
  var o = e.target.closest ? e.target.closest("[data-open]") : null;
  if (!o) return;
  var card = o.closest(".card"); if (!card) return;
  openModal(card.dataset.sku, card.querySelector(".card-t"));
});
if (pm) {
  /* «Заказать» в окне: закрываем окно раньше общих обработчиков, чтобы прокрутка к форме не упёрлась в блокировку */
  pm.addEventListener("click", function(e){
    if (e.target.closest("[data-close]")) { closeModal(); return; }
    if (e.target.closest("#pmOrder")) closeModal(true);
  }, true);
  pm.addEventListener("keydown", function(e){
    if (e.key !== "Tab") return;
    var f = [].filter.call(pm.querySelectorAll("button, a[href]"), function(el){ return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1], act = document.activeElement;
    if (e.shiftKey && (act === first || act === pm.querySelector(".pm-box"))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && act === last) { e.preventDefault(); first.focus(); }
  });
}
addEventListener("keydown", function(e){ if (e.key === "Escape" && pmSku) closeModal(); });

/* ---------------- ФОРМА: обязателен только телефон ----------------
   Форм на странице две: быстрая в герое (телефон + направление) и полная в контактах.
   Обе - настоящие <form> с submit, обе шлют конверсию и открывают WhatsApp,
   поэтому LeadBot видит их одинаково и склеивает с перепиской. */
function normPhone(v){
  var d = String(v || "").replace(/\D/g, "");
  if (d.length === 11 && d.charAt(0) === "8") d = "7" + d.slice(1);
  if (d.length === 10) d = "7" + d;
  if (d.length !== 11 || d.charAt(0) !== "7") return "";
  return "+7 " + d.slice(1, 4) + " " + d.slice(4, 7) + " " + d.slice(7, 9) + " " + d.slice(9, 11);
}
function fld(f, n){ return f.elements[n] || null; }

function wireForm(f, okEl, errEl, errCity){
  if (!f) return;
  var phone = fld(f, "phone"), city = fld(f, "Город");
  if (!phone) return;
  function good(){ return !!normPhone(phone.value); }
  function cityOk(){ return !city || city.value.trim().length >= 2; }
  phone.addEventListener("input", function(){
    var v = phone.value.replace(/[^\d+()\-\s]/g, "");
    if (v !== phone.value) phone.value = v;
    if (good()){ phone.classList.remove("is-bad"); if (errEl) errEl.hidden = true; }
  });
  if (city) city.addEventListener("input", function(){
    if (cityOk()){ city.classList.remove("is-bad"); if (errCity) errCity.hidden = true; }
  });
  /* Проверка на window в фазе захвата - раньше трекера LeadBot (он слушает submit на document).
     Незаполненная заявка и бот-ловушка не доходят ни до бота, ни до Google Ads. */
  window.addEventListener("submit", function(e){
    if (e.target !== f) return;
    var hp = fld(f, "hp_extra");
    if (hp && hp.value) { e.preventDefault(); e.stopPropagation(); return; }
    var badPhone = !good(), badCity = !cityOk();
    if (badPhone || badCity){
      e.preventDefault(); e.stopPropagation();
      phone.classList.toggle("is-bad", badPhone);
      if (city) city.classList.toggle("is-bad", badCity);
      if (errEl) errEl.hidden = !badPhone;
      if (errCity) errCity.hidden = !badCity;
      if (okEl) okEl.hidden = true;
      (badCity ? city : phone).focus();
      return;
    }
    if (city) city.value = city.value.trim();
    var nm = fld(f, "name");
    if (nm) nm.value = nm.value.trim();
    phone.value = normPhone(phone.value);   /* в бот уходит номер в едином виде */
  }, true);

  f.addEventListener("submit", function(e){
    e.preventDefault();
    var M = MSG(), parts = [M.hello];
    [[fld(f, "Причина обращения"), M.reason], [fld(f, "Площадь объекта"), M.area || "Площадь объекта"]].forEach(function(x){
      if (x[0] && x[0].value) parts.push(x[1] + ": " + x[0].options[x[0].selectedIndex].textContent.trim());
    });
    if (city && city.value) parts.push(M.city + ": " + city.value);
    var msg = fld(f, "msg"), nm = fld(f, "name");
    if (msg && msg.value.trim()) parts.push(M.note + ": " + msg.value.trim());
    if (nm && nm.value) parts.push(M.name + ": " + nm.value);
    parts.push(M.phone + ": " + phone.value);
    if (errEl) errEl.hidden = true;
    if (errCity) errCity.hidden = true;
    if (okEl) okEl.hidden = false;
    /* Google Ads: конверсия «Отправка формы для потенциальных клиентов» */
    conv("lead");
    /* WhatsApp сразу после отправки - LeadBot склеивает форму и WhatsApp в одно обращение */
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(parts.join("\n")), "_blank", "noopener");
  });
}
wireForm(form, document.getElementById("fmok"), document.getElementById("fmerr"), document.getElementById("fmerrc"));
wireForm(document.getElementById("zayavka-top"), document.getElementById("hfok"), document.getElementById("hferr"), document.getElementById("hferrc"));

/* ---------------- СТАРТ ---------------- */
snapshot();
initLang();
loadPrices();
/* прямой заход по ссылке на товар (#p-<артикул>) */
if (/^#p-/.test(location.hash)) addEventListener("load", function(){
  var c = document.getElementById(location.hash.slice(1));
  if (c && c.classList.contains("card")) setTimeout(function(){ goCard(c, false); }, 80);
});
})();
