// Zarif dev platform: web app for @zarifdevbot.
// News feed (preview for everyone, full text for @zarifdev subscribers), useful / not useful
// votes, pre-moderated comments, channel statistics, guides and ad slots.
(function () {
  "use strict";
  var API = (window.ZD_API || "").replace(/\/+$/, "");
  var tg = window.Telegram && window.Telegram.WebApp;
  var inTelegram = !!(tg && tg.initData);
  var app = document.getElementById("app");
  var CHANNEL = "https://t.me/zarifdev";
  var BOT = "https://t.me/zarifdevbot";
  var state = { feed: null, guides: null, stats: null };

  if (tg) {
    if (inTelegram) document.documentElement.classList.add("tg");
    tg.ready(); tg.expand();
    if (tg.BackButton) tg.BackButton.onClick(function () { history.length > 1 ? history.back() : go("feed"); });
  }

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function safeUrl(u) { return /^(https?:\/\/|guides\/|img\/)[^\s"]*$/i.test(u) ? u : "#"; }
  function inline(s) {
    return s
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (_, alt, u) { return '<img alt="' + alt + '" src="' + safeUrl(u) + '">'; })
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, t, u) { return '<a href="' + safeUrl(u) + '">' + t + "</a>"; })
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  }
  function markdown(md) {
    var lines = esc(md).replace(/\r/g, "").split("\n"), html = [], para = [], list = null, code = null;
    function flush() {
      if (para.length) { html.push("<p>" + inline(para.join(" ")) + "</p>"); para = []; }
      if (list) { html.push("<" + list.tag + ">" + list.items.map(function (i) { return "<li>" + inline(i) + "</li>"; }).join("") + "</" + list.tag + ">"); list = null; }
    }
    lines.forEach(function (raw) {
      if (code !== null) {
        if (/^```/.test(raw)) { html.push("<pre><code>" + code.join("\n") + "</code></pre>"); code = null; } else code.push(raw);
        return;
      }
      var line = raw.trim(), m;
      if (/^```/.test(line)) { flush(); code = []; }
      else if (!line) flush();
      else if ((m = line.match(/^(#{1,3})\s+(.*)$/))) { flush(); var n = Math.min(m[1].length + 1, 3); html.push("<h" + n + ">" + inline(m[2]) + "</h" + n + ">"); }
      else if ((m = line.match(/^&gt;\s?(.*)$/))) { flush(); html.push("<blockquote>" + inline(m[1]) + "</blockquote>"); }
      else if ((m = line.match(/^([-*]|\d+[.)])\s+(.*)$/))) {
        var tag = /\d/.test(m[1]) ? "ol" : "ul";
        if (para.length || (list && list.tag !== tag)) flush();
        if (!list) list = { tag: tag, items: [] };
        list.items.push(m[2]);
      } else { if (list) flush(); para.push(line); }
    });
    if (code !== null) html.push("<pre><code>" + code.join("\n") + "</code></pre>");
    flush();
    return html.join("\n");
  }
  var MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
  function fmtDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || "");
    return m ? (+m[3]) + "-" + MONTHS[+m[2] - 1] + ", " + m[1] : "";
  }
  function num(n) { return n == null ? "—" : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function haptic(kind) { try { tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred(kind || "light"); } catch (e) {} }

  function api(path, opts) {
    opts = opts || {};
    var headers = { "content-type": "application/json" };
    if (inTelegram) headers["x-init-data"] = tg.initData;
    return fetch(API + path, { method: opts.method || "GET", headers: headers, body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          if (!r.ok) { var e = new Error(data.error || ("HTTP " + r.status)); e.status = r.status; throw e; }
          return data;
        });
      });
  }

  // ---------- layout ----------
  function shell(active, inner) {
    var tabs = [["feed", "📰 Yangiliklar"], ["guides", "📖 Qo\u2018llanmalar"], ["stats", "📊 Statistika"]];
    return '<header class="top"><div class="logo">Zd</div><div><h1>Zarif dev</h1><p>AI yangiliklari · IT darslar</p></div></header>' +
      '<nav class="tabs">' + tabs.map(function (t) {
        return '<a href="#' + t[0] + '" class="' + (t[0] === active ? "on" : "") + '">' + t[1] + "</a>";
      }).join("") + "</nav>" + inner;
  }
  function adHtml(ad, big) {
    if (!ad) return "";
    return '<a class="ad' + (big ? " big" : "") + '" href="' + esc(safeUrl(ad.link)) + '">' +
      (ad.image_url ? '<img src="' + esc(safeUrl(ad.image_url)) + '" alt="">' : "") +
      '<span class="ad-body"><span class="ad-label">Reklama</span>' + (ad.title ? "<b>" + esc(ad.title) + "</b>" : "") + "</span></a>";
  }
  function setBack(show) { if (inTelegram && tg.BackButton) show ? tg.BackButton.show() : tg.BackButton.hide(); }
  function loading(active) { app.innerHTML = shell(active, '<div class="empty">Yuklanmoqda…</div>'); }
  function failed(active, msg) { app.innerHTML = shell(active, '<div class="error">' + esc(msg) + "</div>"); }

  // ---------- feed ----------
  function renderFeed() {
    setBack(false);
    if (!API) { failed("feed", "Yangiliklar bo\u2018limi tez orada ishga tushadi."); return; }
    if (!state.feed) loading("feed");
    api("/api/feed").then(function (data) {
      state.feed = data;
      var ads = data.ads || { top: [], feed: [] };
      var rows = [], k = 0;
      (data.posts || []).forEach(function (p, i) {
        rows.push(
          '<a class="card post-card" href="#post=' + esc(p.id) + '">' +
          (p.image_url ? '<img class="thumb" src="' + esc(safeUrl(p.image_url)) + '" alt="" loading="lazy">' : "") +
          "<h2>" + esc(p.title) + "</h2>" + (p.preview ? "<p>" + esc(p.preview) + "</p>" : "") +
          '<div class="meta"><span class="date">' + esc(fmtDate(p.published_at)) + "</span>" +
          '<span class="pill">👍 ' + num(p.useful) + "</span><span class=\"pill\">💬 " + num(p.comments) + "</span></div></a>");
        if ((i + 1) % 4 === 0 && ads.feed && ads.feed.length) rows.push(adHtml(ads.feed[k++ % ads.feed.length]));
      });
      var banner = "";
      if (data.me && data.me.subscribed === false) {
        banner = '<div class="notice">To\u2018liq o\u2018qish uchun <b>@zarifdev</b> kanaliga obuna bo\u2018ling. ' +
          '<a href="' + CHANNEL + '">Obuna bo\u2018lish</a></div>';
      } else if (!inTelegram) {
        banner = '<div class="notice">To\u2018liq o\u2018qish uchun platformani <a href="' + BOT + '">@zarifdevbot</a> orqali Telegram ichida oching.</div>';
      }
      app.innerHTML = shell("feed", adHtml((ads.top || [])[0], true) + banner +
        '<div class="list">' + (rows.length ? rows.join("") : '<div class="empty">Hozircha yangilik yo\u2018q.</div>') + "</div>");
    }).catch(function () { failed("feed", "Yangiliklarni yuklab bo\u2018lmadi. Internetni tekshiring."); });
  }

  // ---------- post ----------
  function renderPost(id) {
    setBack(true);
    loading("feed");
    api("/api/post/" + encodeURIComponent(id)).then(function (data) { drawPost(data); })
      .catch(function (e) { failed("feed", e.status === 404 ? "Bu yangilik topilmadi." : "Yangilikni ochib bo\u2018lmadi."); });
  }

  function drawPost(data) {
    var p = data.post, me = data.me;
    var head = (p.image_url ? '<img class="cover" src="' + esc(safeUrl(p.image_url)) + '" alt="">' : "") +
      "<h1>" + esc(p.title) + '</h1><span class="date">' + esc(fmtDate(p.published_at)) + "</span>";
    var body;
    if (p.locked) {
      var why = !inTelegram
        ? 'To\u2018liq matnni o\u2018qish uchun platformani <a href="' + BOT + '">@zarifdevbot</a> orqali Telegram ichida oching.'
        : me && me.subscribed === null
          ? "Obunani tekshirib bo\u2018lmadi. Birozdan keyin qayta urinib ko\u2018ring."
          : "Davomini o\u2018qish uchun <b>@zarifdev</b> kanaliga obuna bo\u2018ling.";
      body = "<p>" + esc(p.preview) + '</p><div class="fade"></div><div class="lock"><div class="lock-icon">🔒</div><p>' + why + "</p>" +
        (inTelegram ? '<a class="btn" href="' + CHANNEL + '">📢 Kanalga obuna bo\u2018lish</a><button class="btn ghost" data-act="recheck">✅ Obuna bo\u2018ldim, tekshirish</button>' : "") +
        "</div>";
    } else {
      body = '<div class="body">' + markdown(p.body || p.preview) + "</div>" +
        (p.guide_id ? '<a class="btn ghost" href="#g=' + esc(p.guide_id) + '">📖 Qo\u2018llanmani ochish</a>' : "") +
        adHtml((data.ads || [])[0]) +
        '<div class="votes"><span>Bu yangilik foydali bo\u2018ldimi?</span><div>' +
        '<button class="vote' + (p.my_vote === 1 ? " on" : "") + '" data-vote="1">👍 Foydali <b>' + num(p.useful) + "</b></button>" +
        '<button class="vote' + (p.my_vote === -1 ? " on" : "") + '" data-vote="-1">👎 Foydali emas <b>' + num(p.not_useful) + "</b></button></div></div>" +
        (p.channel_url ? '<a class="link" href="' + esc(safeUrl(p.channel_url)) + '">Kanalda ko\u2018rish →</a>' : "") +
        '<section class="comments"><h2>Izohlar (' + data.comments.length + ")</h2>" +
        (data.comments.length ? data.comments.map(function (c) {
          return '<div class="comment"><b>' + esc(c.user_name) + '</b><span class="date">' + esc(fmtDate(c.created_at)) + "</span><p>" + esc(c.text) + "</p></div>";
        }).join("") : '<p class="hint">Hali izoh yo\u2018q. Birinchi bo\u2018lib yozing.</p>') +
        '<form class="add-comment"><textarea maxlength="1000" placeholder="Izohingizni yozing…" required></textarea>' +
        '<button class="btn" type="submit">Yuborish</button><p class="hint">Izohlar tekshiruvdan keyin chiqadi.</p></form></section>';
    }
    app.innerHTML = '<button class="back">← Yangiliklar</button><article data-id="' + esc(p.id) + '">' + head + body + "</article>";
    window.scrollTo(0, 0);
  }

  function onVote(btn) {
    var art = btn.closest("article"), id = art.getAttribute("data-id");
    var v = Number(btn.getAttribute("data-vote"));
    var value = btn.classList.contains("on") ? 0 : v;
    haptic("light");
    api("/api/post/" + encodeURIComponent(id) + "/vote", { method: "POST", body: { value: value } }).then(function (r) {
      art.querySelectorAll(".vote").forEach(function (b) {
        var bv = Number(b.getAttribute("data-vote"));
        b.classList.toggle("on", r.my_vote === bv);
        b.querySelector("b").textContent = num(bv === 1 ? r.useful : r.not_useful);
      });
    }).catch(function (e) { toast(e.message === "subscribe to the channel first" ? "Avval kanalga obuna bo\u2018ling." : "Ovoz berib bo\u2018lmadi."); });
  }

  function onComment(form) {
    var art = form.closest("article"), id = art.getAttribute("data-id");
    var ta = form.querySelector("textarea"), btn = form.querySelector("button");
    var text = ta.value.trim();
    if (text.length < 2) return;
    btn.disabled = true;
    api("/api/post/" + encodeURIComponent(id) + "/comment", { method: "POST", body: { text: text } }).then(function () {
      ta.value = ""; haptic("medium");
      form.querySelector(".hint").textContent = "Rahmat! Izohingiz tekshiruvdan keyin chiqadi.";
    }).catch(function (e) {
      toast(e.status === 429 ? "Juda ko\u2018p izoh yozdingiz, birozdan keyin urinib ko\u2018ring." : "Izohni yuborib bo\u2018lmadi.");
    }).then(function () { btn.disabled = false; });
  }

  // ---------- guides ----------
  function loadGuides() {
    if (state.guides) return Promise.resolve(state.guides);
    return fetch("guides/index.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (d) {
      state.guides = d.guides || []; return state.guides;
    });
  }
  function renderGuides() {
    setBack(false);
    loading("guides");
    loadGuides().then(function (all) {
      var shown = all.filter(function (g) { return !g.hidden; }).sort(function (a, b) { return (b.date || "").localeCompare(a.date || ""); });
      app.innerHTML = shell("guides", '<div class="list">' + (shown.length ? shown.map(function (g) {
        return '<a class="card" href="#g=' + esc(g.id) + '"><h2>' + esc(g.title) + "</h2>" + (g.summary ? "<p>" + esc(g.summary) + "</p>" : "") +
          '<div class="meta"><span class="date">' + esc(fmtDate(g.date)) + "</span>" +
          (g.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + "</span>"; }).join("") + "</div></a>";
      }).join("") : '<div class="empty">Hozircha qo\u2018llanma yo\u2018q.</div>') + "</div>");
    }).catch(function () { failed("guides", "Qo\u2018llanmalarni yuklab bo\u2018lmadi."); });
  }
  function renderGuide(id) {
    setBack(true);
    loading("guides");
    loadGuides().then(function (all) {
      var g = all.filter(function (x) { return x.id === id; })[0];
      if (!g) { failed("guides", "Bu qo\u2018llanma topilmadi."); return; }
      return fetch("guides/" + encodeURIComponent(id) + ".md", { cache: "no-cache" }).then(function (r) { return r.text(); }).then(function (md) {
        app.innerHTML = '<button class="back">← Qo\u2018llanmalar</button><article><h1>' + esc(g.title) + '</h1><span class="date">' + esc(fmtDate(g.date)) +
          '</span><div class="body">' + markdown(md) + '</div><a class="btn" href="' + CHANNEL + '">📢 Boshqa yangiliklar: @zarifdev</a></article>';
        window.scrollTo(0, 0);
      });
    }).catch(function () { failed("guides", "Qo\u2018llanmani ochib bo\u2018lmadi."); });
  }

  // ---------- stats ----------
  function renderStats() {
    setBack(false);
    if (!API) { failed("stats", "Statistika tez orada ishga tushadi."); return; }
    loading("stats");
    api("/api/stats").then(function (s) {
      var t = s.totals || {}, ch = s.channel || {};
      var views = ch.views_last_10 || [];
      var max = Math.max.apply(null, views.concat([1]));
      app.innerHTML = shell("stats",
        '<div class="hero-stat"><span>@zarifdev obunachilari</span><b>' + num(s.subscribers) + "</b></div>" +
        '<div class="grid">' +
        [["Yangiliklar", t.posts], ["Platforma a\u2018zolari", t.app_users], ["👍 Foydali", t.useful], ["💬 Izohlar", t.comments]]
          .map(function (x) { return '<div class="tile"><b>' + num(x[1]) + "</b><span>" + x[0] + "</span></div>"; }).join("") + "</div>" +
        (ch.avg_views != null ? '<div class="tile wide"><b>' + num(ch.avg_views) + "</b><span>O\u2018rtacha ko\u2018rishlar (oxirgi postlar)</span></div>" : "") +
        (views.length ? '<h2 class="sub">Oxirgi postlar ko\u2018rishlari</h2><div class="bars">' + views.map(function (v) {
          return '<div class="bar" title="' + v + '"><i style="height:' + Math.max(4, Math.round(v / max * 100)) + '%"></i><span>' + num(v) + "</span></div>";
        }).join("") + "</div>" : "") +
        ((s.top_useful || []).length ? '<h2 class="sub">Eng foydali deb topilganlar</h2><div class="list">' + s.top_useful.map(function (p) {
          return '<a class="card" href="#post=' + esc(p.id) + '"><h2>' + esc(p.title) + '</h2><div class="meta"><span class="pill">👍 ' + num(p.useful) + "</span></div></a>";
        }).join("") + "</div>" : "") +
        (ch.updated_at ? '<p class="hint center">Kanal ma\u2018lumoti yangilangan: ' + esc(fmtDate(ch.updated_at)) + "</p>" : ""));
    }).catch(function () { failed("stats", "Statistikani yuklab bo\u2018lmadi."); });
  }

  // ---------- small UI bits ----------
  var toastTimer;
  function toast(msg) {
    var el = document.getElementById("toast");
    el.textContent = msg; el.className = "show";
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.className = ""; }, 2600);
  }

  // ---------- routing ----------
  function route() {
    var h = location.hash.replace(/^#/, ""), m;
    if ((m = /^post=([A-Za-z0-9_-]+)$/.exec(h))) renderPost(m[1]);
    else if ((m = /^g=([A-Za-z0-9_-]+)$/.exec(h))) renderGuide(m[1]);
    else if (h === "guides") renderGuides();
    else if (h === "stats") renderStats();
    else renderFeed();
  }
  function go(h) { location.hash = h; }

  app.addEventListener("click", function (e) {
    var t = e.target;
    var vote = t.closest(".vote"); if (vote) { onVote(vote); return; }
    if (t.closest(".back")) { history.length > 1 ? history.back() : go("feed"); return; }
    if (t.closest('[data-act="recheck"]')) { var id = t.closest("article").getAttribute("data-id"); renderPost(id); return; }
    var a = t.closest("a");
    if (a) {
      var href = a.getAttribute("href") || "";
      if (inTelegram && /^https?:\/\/t\.me\//i.test(href)) { e.preventDefault(); tg.openTelegramLink(href); }
      else if (inTelegram && /^https?:\/\//i.test(href)) { e.preventDefault(); tg.openLink(href); }
      else if (/^https?:\/\//i.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
    }
  });
  app.addEventListener("submit", function (e) {
    if (e.target.classList.contains("add-comment")) { e.preventDefault(); onComment(e.target); }
  });
  window.addEventListener("hashchange", route);

  // deep links: startapp=post_<id> opens a post, startapp=<guide id> (or guide_<id>) opens a guide
  var start = (inTelegram && tg.initDataUnsafe && tg.initDataUnsafe.start_param) ||
    new URLSearchParams(location.search).get("tgWebAppStartParam") || "";
  // Telegram opens the app with its own data in the hash (#tgWebAppData=...), so only our own
  // routes count as "already somewhere".
  var ownRoute = /^#(post=|g=|guides$|stats$|feed$)/.test(location.hash);
  if (start && /^[A-Za-z0-9_-]+$/.test(start) && !ownRoute) {
    if (/^post_/.test(start)) location.hash = "post=" + start.slice(5);
    else location.hash = "g=" + start.replace(/^guide_/, "");
  }
  route();
})();
