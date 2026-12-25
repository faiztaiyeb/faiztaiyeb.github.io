(function () {
  "use strict";
  var PAGE = 60, $ = function (id) { return document.getElementById(id); };
  var data = { press: [], facebook: [] }, texts = {}, tab = "press", topic = "", shown = PAGE, months =
    ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var TOPICS = [["economy", "Economy & finance"], ["politics", "Politics & governance"], ["technology", "Technology & digital policy"],
    ["energy", "Energy & power"], ["environment", "Environment, transport & cities"], ["foreign", "Foreign relations"],
    ["society", "Education, jobs & society"], ["books", "Books, faith & personal"], ["none", "Short notes & photos"]], names = {};
  TOPICS.forEach(function (t) { names[t[0]] = t[1]; });
  // Bangla letters such as য় can be stored two ways; normalise so search matches both.
  function norm(s) { return (s || "").normalize("NFC").toLowerCase(); }
  function el(tag, cls, text) {
    var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n;
  }
  function getJSON(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function safe(u) { return /^https?:\/\//.test(u || "") ? u : null; }
  function loadYear(y) {
    if (!texts[y]) texts[y] = getJSON("data/facebook/" + y + ".json").catch(function (e) { delete texts[y]; throw e; });
    return texts[y];
  }
  function link(url, text, cls) {
    var a = el("a", cls, text); a.href = url; a.target = "_blank"; a.rel = "noopener"; return a;
  }

  function item(x) {
    var li = el("li", "wr-item"), t = el("time", "", +x.date.slice(8) + " " + months[+x.date.slice(5, 7) - 1]);
    t.dateTime = x.date; li.appendChild(t);
    var body = el("div"), meta = el("p", "wr-meta"); li.appendChild(body);
    if (tab === "press") {
      var a = link(x.url, x.title, "wr-title"); a.lang = x.lang; body.appendChild(a);
      meta.textContent = x.outlet + (x.note ? " (" + x.note + ")" : "") + (x.topic && !topic ? " · " + names[x.topic] : ""); body.appendChild(meta); return li;
    }
    var p = el("p", "wr-text", x.head || (x.link ? "Shared a link" : x.shared ? "Shared a post" : "Photo post")); p.lang = x.lang || "en"; body.appendChild(p);
    if (x.len > 170) {
      var b = el("button", "", "Read full post"); b.type = "button"; b.setAttribute("aria-expanded", "false");
      b.addEventListener("click", function () {
        if (b.getAttribute("aria-expanded") === "true") {
          p.textContent = x.head; b.textContent = "Read full post"; b.setAttribute("aria-expanded", "false"); return;
        }
        loadYear(x.date.slice(0, 4)).then(function (d) {
          p.textContent = d[x.id]; b.textContent = "Show less"; b.setAttribute("aria-expanded", "true");
        }, function () { b.textContent = "Could not load. Try again"; });
      });
      meta.appendChild(b);
    }
    if (safe(x.url)) meta.appendChild(link(x.url, "View on Facebook"));
    if (x.photos) meta.appendChild(document.createTextNode(" · " + x.photos + (x.photos > 1 ? " photos" : " photo")));
    if (x.shared) {
      meta.appendChild(document.createTextNode(" · shared from "));
      var who = x.shared.author || "another post";
      meta.appendChild(safe(x.shared.url) ? link(x.shared.url, who) : document.createTextNode(who));
    }
    if (x.topic && !topic) meta.appendChild(document.createTextNode(" · " + names[x.topic]));
    if (x.link && safe(x.link.url)) { meta.appendChild(document.createTextNode(" · ")); meta.appendChild(link(x.link.url, x.link.title)); }
    body.appendChild(meta); return li;
  }

  // Topic buttons, with counts that follow the other filters.
  function topicButtons(list) {
    var n = {}, box = $("topics"); list.forEach(function (x) { var t = x.topic || "none"; n[t] = (n[t] || 0) + 1; });
    var focus = document.activeElement && document.activeElement.getAttribute("data-topic");
    var left = box.scrollLeft; box.textContent = "";
    [["", "All topics"]].concat(TOPICS).forEach(function (t) {
      if (t[0] && !has[t[0]]) return;
      var b = el("button", "", t[1]); b.type = "button"; b.setAttribute("data-topic", t[0]);
      b.setAttribute("aria-pressed", topic === t[0] ? "true" : "false");
      b.appendChild(el("span", "wr-count", String(t[0] ? n[t[0]] || 0 : list.length)));
      b.addEventListener("click", function () { topic = t[0]; shown = PAGE; render(); });
      box.appendChild(b); if (focus === t[0]) b.focus({ preventScroll: true });
    });
    box.scrollLeft = left;
  }
  var has = {};
  function matches() {
    var words = norm($("q").value).split(/\s+/).filter(Boolean), o = $("outlet").value, y = $("year").value, l = $("lang").value;
    return data[tab].filter(function (x) {
      if (y && x.date.slice(0, 4) !== y) return false;
      if (l && x.lang !== l) return false;
      if (tab === "press" && o && x.outlet !== o) return false;
      return words.every(function (w) { return x.hay.indexOf(w) !== -1; });
    });
  }
  function render() {
    var all = matches(), m = topic ? all.filter(function (x) { return (x.topic || "none") === topic; }) : all;
    topicButtons(all);
    var out = $("results"), year = null, ul; out.textContent = "";
    m.slice(0, shown).forEach(function (x) {
      var y = x.date.slice(0, 4);
      if (y !== year) { year = y; out.appendChild(el("h2", "wr-year", y)); ul = el("ul", "wr-list"); out.appendChild(ul); }
      ul.appendChild(item(x));
    });
    $("status").textContent = m.length ? m.length + (m.length === 1 ? " result" : " results") : "Nothing matches. Try fewer words or clear a filter.";
    $("more").hidden = m.length <= shown;
  }
  function options(sel, first, vals) {
    sel.textContent = ""; sel.appendChild(new Option(first, ""));
    vals.forEach(function (v) { sel.appendChild(new Option(v[1], v[0])); });
  }
  function setTab(t) {
    tab = t; shown = PAGE;
    ["press", "facebook"].forEach(function (k) { $("tab-" + k).setAttribute("aria-selected", k === t ? "true" : "false"); });
    $("results").setAttribute("aria-labelledby", "tab-" + t);
    var ys = {}, os = {};
    has = {}; data[t].forEach(function (x) { has[x.topic || "none"] = 1; }); if (!has[topic]) topic = "";
    data[t].forEach(function (x) { ys[x.date.slice(0, 4)] = 1; if (x.outlet) os[x.outlet] = (os[x.outlet] || 0) + 1; });
    options($("year"), "All years", Object.keys(ys).sort().reverse().map(function (y) { return [y, y]; }));
    options($("outlet"), "All publications", Object.keys(os).sort(function (a, b) { return os[b] - os[a]; }).map(function (o) { return [o, o + " (" + os[o] + ")"]; }));
    $("outlet").hidden = t !== "press"; render();
    if (t === "facebook") indexFull();
  }
  // Full post text joins the search index in the background, a year at a time.
  var indexed = false;
  function indexFull() {
    if (indexed) return; indexed = true;
    var by = {}; data.facebook.forEach(function (x) { (by[x.date.slice(0, 4)] = by[x.date.slice(0, 4)] || []).push(x); });
    Object.keys(by).sort().reverse().reduce(function (p, y) {
      return p.then(function () { return loadYear(y); }).then(function (d) {
        by[y].forEach(function (x) { x.hay = norm((d[x.id] || "") + " " + ((x.shared && x.shared.author) || "") + " " + ((x.link && x.link.title) || "")); });
        if (tab === "facebook" && $("q").value) render();
      }).catch(function () {});
    }, Promise.resolve());
  }

  var timer;
  $("q").addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(function () { shown = PAGE; render(); }, 150); });
  ["outlet", "year", "lang"].forEach(function (i) { $(i).addEventListener("change", function () { shown = PAGE; render(); }); });
  $("more").addEventListener("click", function () { shown += PAGE; render(); });
  ["press", "facebook"].forEach(function (k) { $("tab-" + k).addEventListener("click", function () { setTab(k); }); });
  var nav = $("main-nav"), tog = $("nav-toggle");
  tog.addEventListener("click", function () { tog.setAttribute("aria-expanded", nav.classList.toggle("is-open") ? "true" : "false"); });

  getJSON("data/press.json").then(function (d) {
    d.forEach(function (x) { x.hay = norm(x.title + " " + x.outlet); });
    data.press = d; $("n-press").textContent = d.length; if (tab === "press") setTab("press");
  }, function () { $("status").textContent = "The catalog could not be loaded. Please refresh the page."; });
  getJSON("data/facebook/index.json").then(function (d) {
    d.forEach(function (x) { x.hay = norm(x.head + " " + ((x.shared && x.shared.author) || "") + " " + ((x.link && x.link.title) || "")); });
    data.facebook = d; $("n-facebook").textContent = d.length; $("tab-facebook").hidden = false;
    if (location.hash === "#facebook") setTab("facebook");
  }, function () { /* Facebook data not published: only the press tab shows. */ });
})();
