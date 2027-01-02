// KISPP 과학실 · 개인 확인과 피드백 (워크시트 끝의 카드와 growth.html 이 함께 씀)
// ------------------------------------------------------------------
// 모둠이 태블릿 한 대를 돌려 쓰므로, 번호 + 확인번호로 한 명씩 들어와 혼자 답합니다.
// 답과 확인번호는 기기에 저장하지 않고, 다 쓰면 화면에서 지웁니다.
// 문항은 data/assess-<학년>.js, 저장은 그 학년 시트의 '성장기록' 탭(apps-script/code-<학년>.gs 의 lvAnswer·lvMine).
// 문항 모양은 두 가지: 중2는 고르기·까닭·도전 3문항(pick, why, up), 중1·중3·고1은 고르기 3·단답 1·서술 2의 6문항(mc, sa, why, up).
// 6문항의 고르기와 단답은 시트의 '고른 답' 칸에 "1.C 2.A 3.B 4.단답" 한 줄로 저장합니다.
(function () {
  var A = window.KISPP_ASSESS || {}, CFG = window.KISPP_CONFIG || {};
  var NAMES = ["시작", "발달 중", "도달", "전이"];
  var CONF = ["잘 모르겠어요", "조금 알아요", "대부분 알아요", "설명할 수 있어요"];
  var IDLE = 5 * 60 * 1000; // 5분 동안 쓰지 않으면 저절로 나감
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function post(url, body) {
    return fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) })
      .then(function (r) { return r.text(); }).then(function (t) { return JSON.parse(t); });
  }
  function ready(url) {
    if (!url) return Promise.resolve(false);
    return fetch(url + (url.indexOf("?") < 0 ? "?" : "&") + "action=status", { cache: "no-store" })
      .then(function (r) { return r.text(); }).then(function (t) { return !!JSON.parse(t).lv; }).catch(function () { return false; });
  }
  function inUnit(s, u) { return s.split("/")[0] === u || s.indexOf(u + "-") === 0; }
  function goalHTML(q) { return q.goals ? '<ol class="lv-goals">' + q.goals.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join("") + '</ol>' : '<br>' + esc(q.goal); }
  // 6문항의 '고른 답' 한 줄 ↔ 고른 번호 세 개와 단답
  function packPick(a, sa) { return a.map(function (v, i) { return (i + 1) + "." + "ABCD"[v]; }).join(" ") + " 4." + String(sa).replace(/\s+/g, " ").trim(); }
  function readPick(s) {
    var m = String(s || "").match(/^1\.([A-D]) 2\.([A-D]) 3\.([A-D]) 4\.([^]*)$/);
    return m ? { mc: [1, 2, 3].map(function (i) { return "ABCD".indexOf(m[i]); }), sa: m[4] } : null;
  }
  function uid() { return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10); }
  // 한 차시의 기록에서 마지막 판정과 그 앞의 레벨, 아직 판정을 기다리는 답이 있는지
  function summary(rows, slug) {
    var r = rows.filter(function (x) { return x.slug === slug; }).sort(function (a, b) { return a.t - b.t; });
    var j = r.filter(function (x) { return x.level; }), a = r.filter(function (x) { return !x.level; });
    var last = j[j.length - 1] || null, ans = a[a.length - 1] || null;
    return { rows: r, judge: last, levels: j.map(function (x) { return x.level; }), answer: ans, wait: !!ans && (!last || ans.t > last.t) };
  }
  function ladder(levels) {
    var now = levels[levels.length - 1] || 0;
    return '<ol class="lv-steps" aria-label="내 단계">' + NAMES.map(function (n, i) {
      var k = i + 1; return '<li class="' + (k === now ? "on" : levels.indexOf(k) >= 0 ? "was" : "") + '"' + (k === now ? ' aria-current="step"' : "") + '>' + n + '</li>';
    }).join("") + '</ol>';
  }

  // slugs 가 한 개면 워크시트 카드, 여러 개면 단원 전체 화면
  function mount(box, url, slugs, units) {
    var who = null, rows = [], open = "", draft = {}, timer = 0, online = false, single = slugs.length === 1;
    function touch() { clearTimeout(timer); if (who) timer = setTimeout(function () { leave("한동안 쓰지 않아 화면을 비웠어요."); }, IDLE); }
    box.addEventListener("input", touch); box.addEventListener("click", touch);
    function msg(t, cls) { var m = box.querySelector(".lv-msg"); if (m) { m.textContent = t; m.className = "lv-msg " + (cls || ""); } }
    function solo(on) { document.body.classList.toggle("lv-solo", on); }
    function leave(t) { who = null; rows = []; draft = {}; open = ""; clearTimeout(timer); solo(false); login(t); }

    function login(note) {
      var q = A[slugs[0]];
      box.innerHTML = '<h2>' + (single ? "이제 혼자 · 개인 확인" : "내 번호로 들어가기") + '</h2>' +
        '<p class="lv-sub">' + (single ? "모둠 활동은 여기까지예요. 한 명씩 들어와 도움 없이 답해요. 기다리는 친구는 종이에 먼저 써 두세요." : "선생님이 알려 준 확인번호 4자리를 써요. 내 번호는 친구에게 알려 주지 않아요.") + '</p>' +
        (single ? '<div class="lv-goal"><b>' + (q.goals ? "오늘의 학습 목표" : "오늘의 핵심 목표") + '</b>' + goalHTML(q) + '</div>' : "") +
        '<form class="lv-row"><label>번호<input name="n" inputmode="numeric" autocomplete="off" maxlength="3"></label><label>확인번호<input name="p" type="password" inputmode="numeric" autocomplete="off" maxlength="4"></label><button class="lv-btn" type="submit"' + (online ? "" : " disabled") + '>들어가기</button></form>' +
        '<p class="lv-msg" role="status"></p>';
      if (note) msg(note, "ok"); else if (!online) msg(online === null ? "" : "아직 선생님의 시트와 연결되지 않았어요. 오늘은 종이에 써서 내 주세요.");
      box.querySelector("form").addEventListener("submit", function (e) {
        e.preventDefault();
        var n = this.n.value.trim(), p = this.p.value.trim(), b = this.querySelector("button");
        if (!n || !p) { msg("번호와 확인번호를 모두 써 주세요.", "bad"); return; }
        b.disabled = true; msg("확인하는 중…");
        post(url, { action: "lvMine", num: n, pin: p }).then(function (j) {
          if (!j.ok) { b.disabled = false; msg(j.message || "들어가지 못했어요.", "bad"); return; }
          who = { num: n, pin: p, name: j.name }; rows = j.rows || []; solo(true); touch(); home();
        }).catch(function () { b.disabled = false; msg("연결이 되지 않았어요. 잠시 뒤 다시 눌러 주세요.", "bad"); });
      });
    }
    function head(t) { return '<div class="lv-row" style="justify-content:space-between;align-items:center"><h2>' + esc(t) + '</h2><button class="lv-btn line" type="button" data-out>다 했어요 · 나가기</button></div>'; }
    function bindOut() { box.querySelector("[data-out]").addEventListener("click", function () { leave("화면을 비웠어요. 다음 친구가 들어와요."); }); }

    function home() {
      if (single) { open = slugs[0]; return lesson(); }
      box.innerHTML = head(who.name + "의 배움 기록") + '<p class="lv-sub">차시를 눌러 피드백을 읽고 다시 답해요.</p>' + groups();
      bindOut();
      box.querySelectorAll("[data-s]").forEach(function (b) { b.addEventListener("click", function () { open = b.dataset.s; draft = {}; lesson(); box.scrollIntoView({ block: "start" }); }); });
    }
    // 피드백이 온 차시를 맨 위에, 나머지는 단원별로 접어서
    function groups() {
      var news = slugs.filter(function (s) { var x = summary(rows, s); return x.judge && !x.wait; }).sort(function (a, b) { return summary(rows, b).judge.t - summary(rows, a).judge.t; });
      return (news.length ? '<h3>읽을 피드백</h3>' + list(news.slice(0, 5)) : '<p>아직 새 피드백이 없어요.</p>') + '<h3 style="margin-top:18px">단원별로 보기</h3>' + units.map(function (u) {
        var k = slugs.filter(function (s) { return inUnit(s, u[0]); }), n = k.filter(function (s) { return summary(rows, s).rows.length; }).length;
        return '<details class="lv-unit"><summary>' + esc(u[1]) + ' <span class="lv-sub">' + k.length + '차시 중 ' + n + '차시 기록</span></summary>' + list(k) + '</details>';
      }).join("");
    }
    function list(k) {
      return '<div class="lv-opts">' + k.map(function (s) {
        var x = summary(rows, s), st = x.judge ? NAMES[x.judge.level - 1] + (x.wait ? " · 다시 쓴 답을 선생님이 보는 중" : x.judge.next ? " · 피드백 있음" : "") : x.wait ? "선생님이 보는 중" : "아직 답하지 않음";
        return '<button type="button" data-s="' + esc(s) + '"><b>' + esc(A[s].title) + '</b><br><span class="lv-sub">' + esc(st) + '</span></button>';
      }).join("") + '</div>';
    }

    function lesson() {
      var q = A[open], x = summary(rows, open), h = head(who.name + " · " + q.title);
      if (!single) h += '<button class="lv-btn line" type="button" data-back>← 차시 목록</button>';
      h += '<div class="lv-goal"><b>' + (q.goals ? "학습 목표" : "핵심 목표") + '</b>' + goalHTML(q) + '</div>';
      if (x.judge) {
        h += ladder(x.levels);
        if (x.judge.fb) h += '<div class="lv-fb"><b>선생님의 피드백</b>' + esc(x.judge.fb) + '</div>';
        if (x.wait) h += '<p>다시 쓴 답을 보냈어요. 선생님이 읽고 있어요.</p><p class="lv-old">' + esc(x.answer.why) + '</p>';
        else h += '<div class="lv-q"><h3>다음 한 걸음</h3><p class="lv-next">' + esc(x.judge.next || "피드백을 읽고 내 설명을 고쳐 써요.") + '</p>' +
          (x.answer ? '<p class="lv-old">지난번 답: ' + esc(x.answer.why) + '</p>' : "") + area("why", "피드백을 읽고 새로 쓰거나 고친 답", 4) + '</div>' + confQ() + sendBtn("다시 답 보내기");
      } else if (x.wait) {
        h += '<p>답을 보냈어요. 선생님이 읽고 피드백을 줄 거예요.</p><p class="lv-old">' + (q.mc ? esc(mine(q, x.answer)) : '내가 고른 답: ' + esc(x.answer.pick) + "\n까닭: " + esc(x.answer.why) + (x.answer.up ? "\n도전: " + esc(x.answer.up) : "")) + '</p>';
      } else if (q.mc) {
        h += '<p class="lv-sub">모두 6문항이에요. 모르는 문항은 짐작해 고르거나 "모르겠어요"라고 써도 괜찮아요.</p>' +
          q.mc.map(function (m, i) { return '<div class="lv-q"><h3>' + (i + 1) + '. 고르기</h3><p>' + esc(m.q) + '</p><div class="lv-opts" data-g="m' + i + '">' + m.opts.map(function (o, j) { return opt("m" + i, String(j), "ABCD"[j] + ". " + o); }).join("") + '</div></div>'; }).join("") +
          '<div class="lv-q"><h3>4. 짧게 쓰기</h3><p>' + esc(q.sa.q) + '</p><input class="lv-in" name="sa" maxlength="60" autocomplete="off" aria-label="4번 답" value="' + esc(draft.sa || "") + '"></div>' +
          '<div class="lv-q"><h3>5. 설명하기</h3><p>' + esc(q.why.q) + '</p>' + area("why", "", 4) + '</div>' +
          '<div class="lv-q"><h3>6. 적용하기</h3><p>' + esc(q.up.q) + '</p>' + area("up", "", 4) + '</div>' + confQ() + sendBtn("답 보내기");
      } else {
        h += '<div class="lv-q"><h3>1. 고르기</h3>' + (q.table ? '<table class="lv-tb">' + q.table.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join("") + '</tr>'; }).join("") + '</table>' : "") +
          '<p>' + esc(q.pick.q) + '</p><div class="lv-opts" data-g="pick">' + q.pick.opts.map(function (o, i) { return opt("pick", String(i), "ABCD"[i] + ". " + o); }).join("") + '</div></div>' +
          '<div class="lv-q"><h3>2. 까닭 쓰기</h3><p>' + esc(q.why.q) + '</p>' + area("why", q.why.ph, 4) + '</div>' +
          '<div class="lv-q"><h3>3. 도전 <span class="lv-sub">(할 수 있으면 써요)</span></h3><p>' + esc(q.up.q) + '</p>' + area("up", "", 3) + '</div>' + confQ() + sendBtn("답 보내기");
      }
      box.innerHTML = h + '<p class="lv-msg" role="status"></p>';
      bindOut();
      var bk = box.querySelector("[data-back]"); if (bk) bk.addEventListener("click", home);
      box.querySelectorAll("[data-g] button").forEach(function (b) {
        b.addEventListener("click", function () { var g = b.parentNode; draft[g.dataset.g] = b.dataset.v; g.querySelectorAll("button").forEach(function (o) { o.setAttribute("aria-pressed", o === b); }); });
      });
      box.querySelectorAll("textarea, .lv-in").forEach(function (t) { t.addEventListener("input", function () { draft[t.name] = t.value; }); });
      var sb = box.querySelector("[data-send]"); if (sb) sb.addEventListener("click", function () { send(sb, q, !!x.judge); });
    }
    function mine(q, r) {
      var p = readPick(r.pick); if (!p) return r.why;
      return p.mc.map(function (v, i) { return (i + 1) + "번: " + "ABCD"[v] + ". " + q.mc[i].opts[v]; }).concat("4번: " + p.sa, "5번: " + r.why, "6번: " + r.up).join("\n");
    }
    // 6문항에서 아직 답하지 않은 번호들
    function left(q) {
      return q.mc.map(function (_, i) { return draft["m" + i] == null ? i + 1 : 0; }).concat(["sa", "why", "up"].map(function (k, i) { return String(draft[k] || "").trim() ? 0 : i + 4; })).filter(Boolean);
    }
    function opt(g, v, t) { return '<button type="button" data-v="' + esc(v) + '" aria-pressed="' + (draft[g] === v) + '">' + esc(t) + '</button>'; }
    function area(n, ph, r) { return '<textarea name="' + n + '" rows="' + r + '" maxlength="1900" placeholder="' + esc(ph) + '">' + esc(draft[n] || "") + '</textarea>'; }
    function confQ() { return '<div class="lv-q"><h3>얼마나 자신 있나요?</h3><div class="lv-opts row" data-g="conf">' + CONF.map(function (c) { return opt("conf", c, c); }).join("") + '</div></div>'; }
    function sendBtn(t) { return '<p style="margin-top:16px"><button class="lv-btn" type="button" data-send>' + t + '</button></p>'; }
    function send(btn, q, retry) {
      var six = q.mc && !retry, no = six ? left(q) : [], pick = "";
      if (no.length) { msg(no.join(", ") + "번에 아직 답하지 않았어요.", "bad"); return; }
      if (!six && !retry && draft.pick == null) { msg("1번의 답을 골라 주세요.", "bad"); return; }
      if (!String(draft.why || "").trim()) { msg(retry ? "답을 써 주세요." : "2번의 까닭을 써 주세요.", "bad"); return; }
      if (!draft.conf) { msg("얼마나 자신 있는지 골라 주세요.", "bad"); return; }
      btn.disabled = true; msg("보내는 중…"); draft.id = draft.id || uid();
      if (six) pick = packPick(q.mc.map(function (_, i) { return +draft["m" + i]; }), draft.sa); else if (!retry) pick = "ABCD"[+draft.pick] + ". " + q.pick.opts[+draft.pick];
      post(url, { action: "lvAnswer", num: who.num, pin: who.pin, id: draft.id, slug: open, ws: q.title, retry: retry, pick: pick, why: draft.why, up: draft.up || "", conf: draft.conf })
        .then(function (j) {
          if (!j.ok) { btn.disabled = false; msg(j.message || "보내지 못했어요.", "bad"); return; }
          rows = j.rows || []; draft = {};
          if (single) return leave(j.name + " 학생의 답을 보냈어요. 다음 친구가 들어와요.");
          lesson(); msg("답을 보냈어요.", "ok");
        }).catch(function () { btn.disabled = false; msg("보내지 못했어요. 쓴 답은 그대로 있으니 잠시 뒤 다시 눌러 주세요.", "bad"); });
    }
    online = null; login();
    ready(url).then(function (ok) { online = ok; if (!who) login(); });
  }

  window.KISPP_LEVEL = { mount: mount, summary: summary, post: post, ready: ready, uid: uid, esc: esc, inUnit: inUnit, goalHTML: goalHTML, packPick: packPick, readPick: readPick, NAMES: NAMES, CONF: CONF };

  // 워크시트 안에서는 제출 카드 바로 앞에 놓음 (일부만 보기·끼워 넣기에서는 나오지 않음)
  function auto() {
    var m = location.pathname.match(/materials\/([a-z0-9]+-\d+\/[\w-]+?)(?:\.html)?$/), p = new URLSearchParams(location.search);
    if (!m || !A[m[1]] || p.get("part") || p.get("embed") === "1") return;
    var subs = document.querySelectorAll('[data-part="submit"]'), sub = subs[subs.length - 1], box = document.createElement("div");
    box.className = "lv-box"; box.id = "lv-check";
    var foot = document.querySelector(".wrap > footer");
    if (sub) sub.before(box); else if (foot) foot.before(box); else (document.querySelector(".wrap") || document.body).appendChild(box);
    mount(box, CFG.LMS_URL || "", [m[1]]);
    var a = document.createElement("p"); a.className = "lv-sub"; a.style.margin = "-10px 0 22px"; a.innerHTML = '지난 차시의 피드백은 <a href="../../growth.html' + (/^g2/.test(m[1]) ? "" : "?g=" + (/^g\d/.test(m[1]) ? m[1].charAt(1) : "h1")) + '">내 배움 기록</a>에서 봐요.'; box.after(a);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", auto); else auto();
})();
