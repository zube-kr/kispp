// KISPP 과학실 · 탐구 학습 흐름 키트 (중1 워크시트)
// ------------------------------------------------------------------
// 워크시트(ws-kit.js) 위에 '질문에서 시작하는 학습 과정'을 덧씌웁니다.
//   STEP 1 주제 만나기·질문 만들기 → STEP 2 예측·사전 진단 → STEP 3 탐구·개념 활동(기존 카드)
//   → 중간 점검 → STEP 4 과학적 논증(CER) → STEP 5 돌아보기 → STEP 6 나의 다음 질문 → 제출
// 그리고 정답 대신 힌트만 주는 'AI 힌트 도우미'와, 단계별 생각을 선생님 대시보드로 보내는 학습 기록을 붙입니다.
// 워크시트별 내용은 data/inquiry-g1.js 의 KISPP_INQUIRY["g1-1/tamgu-bangbeop"] 처럼 넣습니다.
// 기록·AI 요청은 js/config.js 의 LMS_URL(그 학년 시트 주소)로만 보내며, 서버가 준비되지 않았으면
// 이 기기에만 임시 저장했다가 나중에 보냅니다.
(function () {
  var params = new URLSearchParams(location.search);
  var PART = params.get("part"), EMBED = params.get("embed") === "1";
  var m = location.pathname.match(/materials\/([a-z0-9]+-\d+)\/([\w-]+)\.html/);
  var SLUG = m ? m[1] + "/" + m[2] : "";
  var DATA = (window.KISPP_INQUIRY || {})[SLUG];
  // 차시 설계(차시 유형·학습 모델·핵심 아이디어)가 있으면 단계 이름과 추가 활동을 그 모델에 맞춤 (data/inquiry-g1.js 의 design)
  var DES = (DATA && DATA.design) || null;
  var CFG = window.KISPP_CONFIG || {};
  var URL_ = CFG.LMS_URL || "";
  var GRADE_NO = (CFG.GRADE_TAB || "").replace(/[^0-9]/g, "") || "1";
  var SKEY = "kispp-student", QKEY = "kispp-lms-queue", AKEY = "kispp-ai-count:" + SLUG, IKEY = "kispp-iq:" + SLUG;
  var NAMES = (DATA && DATA.names) || ["지호", "서아"];
  var server = { checked: false, lms: false, ai: false };
  var state = load(IKEY) || {};

  function load(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function wsName() { return (window.WS && WS.worksheet) || document.title; }
  function student() { return load(SKEY) || {}; }
  function persist() { save(IKEY, state); }
  function dev() {
    var d = load("kispp-dev");
    if (!d) { d = Math.random().toString(36).slice(2, 8); save("kispp-dev", d); }
    return d;
  }

  // ── 서버(학년 시트) 연결 ─────────────────────────────
  function checkServer() {
    if (!URL_) { server.checked = true; return Promise.resolve(server); }
    return fetch(URL_ + (URL_.indexOf("?") < 0 ? "?" : "&") + "action=status", { cache: "no-store" })
      .then(function (r) { return r.text(); })
      .then(function (t) { var j = JSON.parse(t); server.lms = !!j.lms; server.ai = !!j.ai; })
      .catch(function () {})
      .then(function () { server.checked = true; paintLink(); paintAi(); if (server.lms) flush(); return server; });
  }

  function queue() { return load(QKEY) || []; }
  function log(step, item, value, extra) {
    var s = student();
    var row = { t: Date.now(), ws: wsName(), cls: s.cls || "", num: s.num || "", name: s.name || "", step: step, item: item,
      value: String(value == null ? "" : value).slice(0, 3000), result: (extra && extra.result) || "", conf: (extra && extra.conf) || "", dev: dev() };
    var q = queue(); q.push(row); save(QKEY, q.slice(-300));
    flush();
  }
  var flushing = false;
  function flush() {
    if (!server.lms || flushing) return;
    var s = student();
    if (!s.name) return;
    var q = queue();
    if (!q.length) return;
    // 이름을 나중에 적었다면 그 전에 쌓인 기록에도 채워 넣음
    q.forEach(function (r) { if (!r.name) { r.cls = s.cls; r.num = s.num; r.name = s.name; } });
    var batch = q.slice(0, 50);
    flushing = true;
    fetch(URL_, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "log", rows: batch }) })
      .then(function () { save(QKEY, queue().slice(batch.length)); })
      .catch(function () {})
      .then(function () { flushing = false; paintLink(); if (queue().length && queue().length < q.length) flush(); });
  }

  // ── 화면 조각 ─────────────────────────────────────
  var STEPS = [
    { id: "iq-s1", n: 1, name: "질문 만들기" },
    { id: "iq-s2", n: 2, name: "예측하기" },
    { id: "iq-act", n: 3, name: "탐구·개념" },
    { id: "iq-s4", n: 4, name: "논증하기" },
    { id: "iq-s5", n: 5, name: "돌아보기" },
    { id: "iq-s6", n: 6, name: "다음 질문" }
  ];
  if (DES && DES.rail) STEPS.forEach(function (s, i) { if (DES.rail[i]) s.name = DES.rail[i]; });
  var ALIAS = {};
  function done(id) { state.done = state.done || {}; state.done[id] = 1; if (ALIAS[id]) state.done[ALIAS[id]] = 1; persist(); paintRail(); }

  function rail() {
    var r = el("nav", "iq-rail");
    r.innerHTML = '<div class="iq-rail-in">' + STEPS.map(function (s) {
      return '<a href="#' + s.id + '" data-step="' + s.id + '"' + (s.st ? ' class="st-' + s.st + '"' : '') + '><b>' + s.n + '</b><span>' + esc(s.name) + '</span></a>';
    }).join('<i></i>') + '<a href="#iq-submit" class="iq-go" data-step="iq-submit"><b>' + (STEPS.length + 1) + '</b><span>제출</span></a></div>';
    return r;
  }
  function paintRail() {
    var d = state.done || {};
    document.querySelectorAll(".iq-rail a[data-step]").forEach(function (a) {
      var id = a.dataset.step;
      var pr = actProgress();
      var ok = id === "iq-act" ? (pr.total ? pr.done >= Math.max(1, Math.ceil(pr.total * 0.6)) : !!(d["iq-mid"] || d["iq-s4"])) : !!d[id];
      a.classList.toggle("ok", ok);
    });
    var p = actProgress(), lab = document.querySelector('.iq-rail a[data-step="iq-act"] span');
    var actStep = STEPS.find(function (s) { return s.id === "iq-act"; });
    if (lab && p.total && actStep) lab.textContent = actStep.name + " " + p.done + "/" + p.total;
  }
  function actCards() {
    return Array.prototype.filter.call(document.querySelectorAll("section.card"), function (s) {
      return !s.classList.contains("iq-card") && s.dataset.part !== "submit" && s.querySelector(".check-row");
    });
  }
  function actProgress() {
    var cs = actCards(), d = (state.checked || {});
    return { total: cs.length, done: cs.filter(function (c) { return d[cardName(c)]; }).length };
  }
  function cardName(sec) {
    var t = sec.querySelector(".card-title") || sec.querySelector("h2, h3");
    if (!t) return "활동";
    t = t.cloneNode(true);
    t.querySelectorAll(".pg").forEach(function (b) { b.remove(); });
    var b = t.querySelector(".badge"), bt = b ? b.textContent.trim() : "";
    if (b) b.remove();
    return ((/^\d+$/.test(bt) ? bt + ". " : bt ? "[" + bt + "] " : "") + t.textContent.replace(/\s+/g, " ").trim()).slice(0, 80);
  }

  function linkBar() {
    var s = student();
    var b = el("div", "iq-link");
    b.innerHTML = '<div class="iq-link-t"><b>🔗 내 학습 기록 연결</b><span id="iq-link-st"></span></div>' +
      '<div class="iq-link-f"><label>학년<input value="' + esc(CFG.GRADE_TAB && CFG.GRADE_TAB !== "기타" ? CFG.GRADE_TAB : GRADE_NO) + '" disabled></label>' +
      '<label>반<input id="iq-cls" inputmode="numeric" maxlength="2" value="' + esc(s.cls || "") + '"></label>' +
      '<label>번호<input id="iq-num" inputmode="numeric" maxlength="2" value="' + esc(s.num || "") + '"></label>' +
      '<label class="nm">이름<input id="iq-name" maxlength="10" value="' + esc(s.name || "") + '"></label>' +
      '<button type="button" class="btn main small" id="iq-link-btn">연결하기</button></div>';
    b.querySelector("#iq-link-btn").addEventListener("click", function () {
      var v = function (id) { return b.querySelector(id).value.trim(); };
      if (!v("#iq-cls") || !v("#iq-num") || !v("#iq-name")) { alert("반, 번호, 이름을 모두 적어 주세요."); return; }
      save(SKEY, { cls: v("#iq-cls"), num: v("#iq-num"), name: v("#iq-name") });
      syncSubmitFields(); flush(); paintLink();
    });
    return b;
  }
  function paintLink() {
    var st = document.getElementById("iq-link-st");
    if (!st) return;
    var s = student(), q = queue().length;
    var txt = !s.name ? "반·번호·이름을 적으면 내 생각이 선생님께 전달돼요."
      : !server.checked ? "연결 확인 중…"
      : server.lms ? "✅ " + s.cls + "반 " + s.num + "번 " + s.name + " · 단계별 생각이 선생님 대시보드에 기록돼요" + (q ? " (보내는 중 " + q + ")" : "")
      : "💾 " + s.name + " · 선생님 기록 서버 준비 전이라 이 기기에 저장해 둘게요" + (q ? " (" + q + "개)" : "");
    st.textContent = txt;
    st.className = s.name && server.lms ? "ok" : "";
  }
  function syncSubmitFields() {
    var s = student(), set = function (id, v) { var e = document.getElementById(id); if (e && v && !e.value) e.value = v; };
    set("ws-class", s.cls); set("ws-number", s.num); set("ws-name", s.name);
  }
  function needStudent() {
    if (student().name) return true;
    var b = document.querySelector(".iq-link");
    if (b) { b.scrollIntoView({ behavior: "smooth", block: "center" }); b.classList.add("flash"); setTimeout(function () { b.classList.remove("flash"); }, 1600); }
    var n = document.getElementById("iq-cls"); if (n) n.focus();
    return false;
  }

  function card(id, step, title, sub) {
    var tt = DES && DES.titles && DES.titles[id.replace("iq-", "")];
    if (tt) { title = tt[0] || title; sub = tt[1] || sub; }
    var c = el("section", "card iq-card");
    c.id = id; c.setAttribute("data-nocheck", "");
    c.innerHTML = '<div class="iq-head"><span class="iq-step">STEP ' + step + '</span><div><h2>' + title + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div></div>';
    return c;
  }
  function ta(key, ph, rows, val) {
    return '<textarea class="free iq-ta" data-key="' + key + '" rows="' + (rows || 2) + '" placeholder="' + esc(ph) + '">' + esc(val || state[key] || "") + '</textarea>';
  }
  function conf(name, cur) {
    var L = [["1", "😕 잘 모르겠어요"], ["2", "🙂 조금 알아요"], ["3", "😀 대부분 알아요"], ["4", "🤩 설명할 수 있어요"]];
    return '<div class="iq-conf" data-conf="' + name + '">' + L.map(function (x) {
      return '<button type="button" data-v="' + x[0] + '" class="' + (String(cur) === x[0] ? "on" : "") + '">' + x[1] + '</button>';
    }).join("") + '</div>';
  }
  function wireConf(root) {
    root.querySelectorAll(".iq-conf").forEach(function (g) {
      g.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        g.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
        state[g.dataset.conf] = b.dataset.v; persist();
      });
    });
  }
  function keep(root) {
    root.querySelectorAll("textarea.iq-ta, input.iq-in").forEach(function (t) {
      t.addEventListener("input", function () { state[t.dataset.key || t.id] = t.value; persist(); });
    });
  }
  function confLabel(v) { return { 1: "잘 모르겠어요", 2: "조금 알아요", 3: "대부분 알아요", 4: "설명할 수 있어요" }[v] || ""; }
  function saveRow(c, label, fn) {
    var r = el("div", "iq-save");
    r.innerHTML = '<button type="button" class="btn main">' + label + '</button><span class="iq-msg"></span>';
    r.querySelector("button").addEventListener("click", function () {
      var msg = r.querySelector(".iq-msg");
      var out = fn(msg);
      if (out === false) return;
      if (!student().name) { msg.textContent = "💡 위의 '내 학습 기록 연결'에 반·번호·이름을 적으면 선생님께도 전달돼요."; needStudent(); }
      else msg.textContent = "✅ 기록했어요.";
    });
    c.appendChild(r);
    return r;
  }

  // STEP 1 · 주제 만나기, 질문 만들기
  function step1() {
    var c = card("iq-s1", 1, "주제 만나기 · 질문 만들기", "답을 배우기 전에, 먼저 궁금해지는 것부터 시작해요.");
    var sc = DATA.scene || [];
    c.insertAdjacentHTML("beforeend",
      (DATA.hook ? '<div class="iq-hook"><b>🔭 오늘의 현상</b>' + DATA.hook + '</div>' : '') +
      '<div class="iq-talk">' + sc.map(function (x, i) {
        return '<div class="iq-say ' + (i ? "r" : "l") + '"><span class="who">' + esc(NAMES[i] || "친구") + '</span><p>' + x + '</p></div>';
      }).join("") + '</div>' +
      '<div class="iq-q"><div class="iq-qt">🗳️ 누구의 생각에 더 가까운가요? 지금 내 생각을 골라 보세요. <small>(맞고 틀림은 나중에 함께 확인해요)</small></div>' +
      '<div class="iq-pick" data-pick="side">' + [NAMES[0], NAMES[1], "둘 다 일리 있어요", "아직 모르겠어요"].map(function (n) {
        return '<button type="button" data-v="' + esc(n) + '" class="' + (state.side === n ? "on" : "") + '">' + esc(n) + '</button>';
      }).join("") + '</div>' + ta("IQ_첫생각", "그렇게 생각한 까닭을 한 줄로 적어 보세요.", 1) + '</div>' +
      (DATA.tryit ? '<div class="iq-try"><b>✋ 지금 바로 해 보기</b><p>' + DATA.tryit + '</p></div>' : '') +
      '<div class="iq-q"><div class="iq-qt">❓ 이 현상을 보고 떠오르는 <b>나의 질문</b>을 1~3개 만들어 보세요.</div>' +
      '<div class="iq-stems">' + ["왜 ~할까?", "만약 ~라면 어떻게 될까?", "~와 ~은 무엇이 다를까?", "~을 어떻게 측정할 수 있을까?"].map(function (s) {
        return '<button type="button">' + s + '</button>';
      }).join("") + '</div>' +
      [1, 2, 3].map(function (i) { return '<input class="iq-in" id="IQ_질문' + i + '" placeholder="나의 질문 ' + i + (i > 1 ? " (선택)" : "") + '" value="' + esc(state["IQ_질문" + i] || "") + '">'; }).join("") + '</div>' +
      '<div class="iq-reveal" ' + (state.done && state.done["iq-s1"] ? "" : "hidden") + '>' +
      '<div class="iq-dq"><span>이번 시간의 핵심 질문</span><b>' + esc(DATA.dq) + '</b></div>' +
      '<div class="iq-goals"><b>🎯 학습 목표와 성공 기준</b><ol>' + (DATA.goals || []).map(function (g) { return "<li>" + g + "</li>"; }).join("") + '</ol>' +
      '<div class="iq-path">학습 순서 · ' + (DES && DES.rail ? esc(DES.rail.slice(1).join(" → ")) : "예측하기 → 탐구·개념 활동 → 중간 점검 → 주장·근거·이유로 설명하기 → 돌아보기 → 나의 다음 질문") + '</div></div></div>');
    c.querySelector('[data-pick="side"]').addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      this.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
      state.side = b.dataset.v; persist();
    });
    var last = null;
    c.querySelectorAll(".iq-in").forEach(function (i) { i.addEventListener("focus", function () { last = i; }); });
    c.querySelector(".iq-stems").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var t = last || Array.prototype.find.call(c.querySelectorAll(".iq-in"), function (i) { return !i.value; }) || c.querySelector(".iq-in");
      if (!t.value) t.value = b.textContent; t.focus(); state[t.id] = t.value; persist();
    });
    saveRow(c, "질문 등록하고 학습 목표 보기 →", function (msg) {
      var qs = [1, 2, 3].map(function (i) { return (state["IQ_질문" + i] || "").trim(); }).filter(function (x) { return x && !/^(왜 ~할까\?|만약 ~라면 어떻게 될까\?|~와 ~은 무엇이 다를까\?|~을 어떻게 측정할 수 있을까\?)$/.test(x); });
      if (!state.side) { msg.textContent = "먼저 누구의 생각에 가까운지 골라 주세요."; return false; }
      if (!qs.length) { msg.textContent = "나의 질문을 하나 이상 적어 주세요. 틀이 필요하면 위 단추를 눌러 보세요."; return false; }
      log("1 질문 만들기", "첫 생각", state.side + (state["IQ_첫생각"] ? " · " + state["IQ_첫생각"] : ""));
      qs.forEach(function (q, i) { log("1 질문 만들기", "나의 질문 " + (i + 1), q); });
      c.querySelector(".iq-reveal").hidden = false;
      done("iq-s1");
    });
    return c;
  }

  // STEP 2 · 예측, 사전 진단
  function step2() {
    var p = DATA.predict || {};
    var c = card("iq-s2", 2, "예측하기 · 사전 진단", "정답을 맞히는 시간이 아니에요. 지금의 내 생각을 기록해 두고, 탐구 뒤에 다시 비교해요.");
    c.insertAdjacentHTML("beforeend",
      '<div class="iq-q"><div class="iq-qt">🔮 ' + p.q + '</div><div class="iq-pick col" data-pick="pred">' + (p.opts || []).map(function (o, i) {
        return '<button type="button" data-v="' + i + '" class="' + (String(state.pred) === String(i) ? "on" : "") + '"><b>' + "ABCDE"[i] + '</b>' + o + '</button>';
      }).join("") + '</div>' + ta("IQ_예측이유", "왜 그렇게 예측했나요? 내가 이미 알고 있는 것이나 경험을 근거로 적어 보세요.", 2) + '</div>' +
      '<div class="iq-q"><div class="iq-qt">📏 이 주제를 지금 얼마나 알고 있나요?</div>' + conf("conf0", state.conf0) + '</div>');
    c.querySelector('[data-pick="pred"]').addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      this.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
      state.pred = b.dataset.v; persist();
    });
    saveRow(c, "예측 기록하고 탐구 시작 →", function (msg) {
      if (state.pred == null) { msg.textContent = "예측을 하나 골라 주세요."; return false; }
      log("2 예측", "예측", "ABCDE"[state.pred] + ". " + (p.opts || [])[state.pred] + (state["IQ_예측이유"] ? " · 이유: " + state["IQ_예측이유"] : ""), { conf: confLabel(state.conf0) });
      done("iq-s2");
      var first = actCards()[0]; if (first) setTimeout(function () { first.scrollIntoView({ behavior: "smooth" }); }, 400);
    });
    return c;
  }

  // 중간 점검 (메타인지)
  function midCheck() {
    var c = card("iq-mid", "3+", "중간 점검 · 내 생각 들여다보기", "지금까지의 탐구를 잠깐 멈추고 스스로 점검해요.");
    c.classList.add("iq-mini");
    c.insertAdjacentHTML("beforeend",
      '<div class="iq-grid2"><div class="iq-q"><div class="iq-qt">💡 지금까지 새롭게 알게 된 것 한 가지</div>' + ta("IQ_알게된것", "예) ~하면 ~해진다는 것을 실험 결과로 알게 되었다.", 2) + '</div>' +
      '<div class="iq-q"><div class="iq-qt">🌀 아직 헷갈리거나 더 알고 싶은 것</div>' + ta("IQ_헷갈림", "예) ~와 ~의 차이가 아직 헷갈린다.", 2) + '</div></div>' +
      '<div class="iq-q"><div class="iq-qt">📏 지금 나의 이해 정도</div>' + conf("conf1", state.conf1) + '</div>');
    saveRow(c, "점검 기록하기", function (msg) {
      if (!(state["IQ_알게된것"] || "").trim() && !(state["IQ_헷갈림"] || "").trim()) { msg.textContent = "한 칸 이상 적어 주세요."; return false; }
      done("iq-mid");
      log("3 중간 점검", "알게 된 것", state["IQ_알게된것"] || "", { conf: confLabel(state.conf1) });
      if ((state["IQ_헷갈림"] || "").trim()) log("3 중간 점검", "헷갈리는 것", state["IQ_헷갈림"]);
    });
    return c;
  }

  // STEP 4 · 과학적 논증 CER
  function step4() {
    var cer = DATA.cer || {};
    var c = card("iq-s4", 4, "과학적 논증 · 주장-근거-이유", "핵심 질문에 대한 나의 답을 과학자처럼 설명해 보세요.");
    c.insertAdjacentHTML("beforeend",
      '<div class="iq-dq small"><span>핵심 질문</span><b>' + esc(cer.q || DATA.dq) + '</b></div>' +
      '<div class="iq-cer"><div><span class="c">C</span><b>주장</b><small>핵심 질문에 대한 나의 답 한 문장</small>' + ta("IQ_주장", "나는 ~라고 생각한다.", 2) + '</div>' +
      '<div><span class="e">E</span><b>근거</b><small>' + esc(cer.ev || "실험·관찰·자료에서 얻은 사실이나 측정값") + '</small>' + ta("IQ_근거", "실험(자료)에서 ~일 때 ~였다.", 3) + '</div>' +
      '<div><span class="r">R</span><b>이유</b><small>' + esc(cer.re || "근거가 주장을 뒷받침하는 까닭을 과학 개념으로") + '</small>' + ta("IQ_이유", "왜냐하면 ~이기 때문이다.", 3) + '</div></div>' +
      '<div class="iq-self"><b>✅ 스스로 점검</b>' + ["주장이 핵심 질문에 직접 답하고 있다.", "근거에 실험·관찰·자료의 구체적인 내용(숫자, 관찰 결과)이 들어 있다.", "이유에서 오늘 배운 과학 개념(용어)을 사용했다.", "다른 사람이 읽어도 이해할 수 있게 썼다."].map(function (t, i) {
        return '<label><input type="checkbox" data-sc="' + i + '"' + ((state.sc || [])[i] ? " checked" : "") + '> ' + t + '</label>';
      }).join("") + '</div>' +
      '<div class="iq-aifb" hidden></div>');
    c.querySelectorAll(".iq-self input").forEach(function (x) {
      x.addEventListener("change", function () { state.sc = state.sc || []; state.sc[x.dataset.sc] = x.checked; persist(); });
    });
    var row = saveRow(c, "논증 기록하기", function (msg) {
      var C = (state["IQ_주장"] || "").trim(), E = (state["IQ_근거"] || "").trim(), R = (state["IQ_이유"] || "").trim();
      if (!C || !E || !R) { msg.textContent = "주장·근거·이유를 모두 적어 주세요."; return false; }
      var sc = (state.sc || []).filter(Boolean).length;
      log("4 논증", "주장", C); log("4 논증", "근거", E); log("4 논증", "이유", R, { result: "자기 점검 " + sc + "/4" });
      done("iq-s4");
    });
    var fbBtn = el("button", "btn ghost", "🤖 AI 도우미에게 피드백 받기");
    fbBtn.type = "button";
    row.insertBefore(fbBtn, row.querySelector(".iq-msg"));
    fbBtn.addEventListener("click", function () {
      var C = (state["IQ_주장"] || "").trim(), E = (state["IQ_근거"] || "").trim(), R = (state["IQ_이유"] || "").trim();
      var box = c.querySelector(".iq-aifb");
      if (!C || !E || !R) { box.hidden = false; box.innerHTML = "주장·근거·이유를 먼저 모두 적어 주세요."; return; }
      if (!needStudent()) return;
      box.hidden = false; box.innerHTML = '<span class="iq-dots">AI 도우미가 읽는 중</span>';
      ask("feedback", "주장: " + C + "\n근거: " + E + "\n이유: " + R, {}).then(function (t) { box.innerHTML = fmt(t); });
    });
    return c;
  }

  // STEP 5 · 돌아보기
  function step5() {
    var p = DATA.predict || {};
    var c = card("iq-s5", 5, "돌아보기 · 처음 생각과 지금 생각", "탐구 전의 내 생각이 어떻게 바뀌었는지 비교해요.");
    c.insertAdjacentHTML("beforeend",
      '<div class="iq-then"></div>' +
      '<div class="iq-check"><button type="button" class="btn ghost small" id="iq-reveal-pred">처음 예측 확인하기</button><div class="iq-ans" hidden></div></div>' +
      '<div class="iq-q"><div class="iq-qt">🔄 처음 생각과 지금 생각은 어떻게 달라졌나요? 무엇 때문에 달라졌나요(또는 그대로인가요)?</div>' + ta("IQ_변화", "처음에는 ~라고 생각했는데, ~을 보고 ~라고 생각이 바뀌었다.", 3) + '</div>' +
      '<div class="iq-q"><div class="iq-qt">🧭 오늘 가장 도움이 된 학습 방법은?</div><div class="iq-pick" data-pick="strat">' +
      ["실험·시뮬레이션 직접 해 보기", "그림·그래프 해석하기", "친구와 토의하기", "AI 힌트 도우미에게 묻기", "개념 정리 다시 읽기"].map(function (x) {
        return '<button type="button" data-v="' + x + '" class="' + (state.strat === x ? "on" : "") + '">' + x + '</button>';
      }).join("") + '</div></div>' +
      (DES ? '<div class="iq-q"><div class="iq-qt">🧩 핵심 아이디어와 잇기: 오늘 배운 것은 맨 위 \'단원의 큰 생각\'의 어느 부분을 설명해 주나요? <small>(선택)</small></div>' + ta("IQ_아이디어", "예) 오늘 배운 ~는 큰 생각 중 '~' 부분을 설명해 준다. 왜냐하면 ~", 2) + '</div>' : '') +
      '<div class="iq-q"><div class="iq-qt">📏 학습을 마친 지금, 나의 이해 정도</div>' + conf("conf2", state.conf2) + '</div>');
    var paintThen = function () {
      var o = (p.opts || [])[state.pred];
      c.querySelector(".iq-then").innerHTML = '<div><span>처음 고른 편</span><b>' + esc(state.side || "—") + '</b>' + (state["IQ_첫생각"] ? '<small>' + esc(state["IQ_첫생각"]) + '</small>' : '') + '</div>' +
        '<div><span>처음 예측</span><b>' + (o ? "ABCDE"[state.pred] + ". " + esc(o) : "—") + '</b><small>이해도: ' + (confLabel(state.conf0) || "—") + '</small></div>';
    };
    paintThen();
    c.addEventListener("mouseenter", paintThen);
    document.addEventListener("iq:changed", paintThen);
    c.querySelector("#iq-reveal-pred").addEventListener("click", function () {
      var a = c.querySelector(".iq-ans");
      if (p.ans == null) return;
      var mine = state.pred, hit = String(mine) === String(p.ans);
      a.hidden = false;
      a.className = "iq-ans " + (mine == null ? "" : hit ? "ok" : "no");
      a.innerHTML = (mine == null ? "" : hit ? "🎯 처음 예측이 과학적 설명과 같았어요. " : "🔍 처음 예측과 과학적 설명이 달랐어요 — 생각이 자란 순간이에요! ") +
        "<b>" + "ABCDE"[p.ans] + ". " + esc(p.opts[p.ans]) + "</b>" + (p.why ? "<span>" + p.why + "</span>" : "");
      log("5 돌아보기", "예측 확인", hit ? "처음 예측과 같음" : "처음 예측과 다름", { result: hit ? "O" : "X" });
    });
    c.querySelector('[data-pick="strat"]').addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      this.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
      state.strat = b.dataset.v; persist();
    });
    saveRow(c, "돌아보기 기록하기", function (msg) {
      if (!(state["IQ_변화"] || "").trim()) { msg.textContent = "생각의 변화를 적어 주세요."; return false; }
      log("5 돌아보기", "생각의 변화", state["IQ_변화"], { conf: confLabel(state.conf2) });
      if (state.strat) log("5 돌아보기", "도움이 된 방법", state.strat);
      if ((state["IQ_아이디어"] || "").trim()) log("5 돌아보기", "핵심 아이디어 잇기", state["IQ_아이디어"]);
      done("iq-s5");
    });
    return c;
  }

  // STEP 6 · 나의 다음 질문
  function step6() {
    var c = card("iq-s6", 6, "나의 다음 질문", "배운 것을 넘어, 더 알고 싶은 것을 질문으로 남겨요. 좋은 질문은 다음 탐구의 시작이에요.");
    c.insertAdjacentHTML("beforeend",
      (DATA.next ? '<div class="iq-try"><b>🌱 이런 질문도 가능해요</b><p>' + DATA.next + '</p></div>' : '') +
      '<div class="iq-q">' + ta("IQ_다음질문", "오늘 배운 것을 바탕으로 더 탐구해 보고 싶은 질문은?", 2) + '</div>' +
      '<div class="iq-q"><div class="iq-qt">🙋 이 질문을 해결하려면 어떻게 탐구하면 좋을까요? (선택)</div>' + ta("IQ_탐구방법", "예) ~을 다르게 하고 ~을 측정해 본다.", 2) + '</div>');
    saveRow(c, "다음 질문 남기기", function (msg) {
      if (!(state["IQ_다음질문"] || "").trim()) { msg.textContent = "다음 질문을 적어 주세요."; return false; }
      log("6 다음 질문", "다음 질문", state["IQ_다음질문"] + ((state["IQ_탐구방법"] || "").trim() ? " · 탐구 방법: " + state["IQ_탐구방법"] : ""));
      done("iq-s6");
    });
    return c;
  }

  // ── 차시 설계 카드 · 모델별 추가 활동 ─────────────────────
  function listHtml(a) { return (Array.isArray(a) ? a : a ? [a] : []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join(""); }
  function planCard() {
    var c = el("section", "card iq-card iq-plan");
    c.id = "iq-plan"; c.setAttribute("data-nocheck", "");
    var f = DES.focus || {}, m = DES.model || {};
    c.innerHTML = '<div class="iq-head"><span class="iq-step">큰 생각</span><div><h2>이 차시는 단원의 어떤 큰 생각과 이어질까?</h2>' +
      '<p>2022 개정 교육과정의 핵심 아이디어와 성취기준이에요. 차시를 마칠 때 다시 돌아와 확인해요.</p></div></div>' +
      '<div class="iq-idea"><span>핵심 아이디어 · ' + esc(DES.domain || "지구와 우주") + ' <em>교육과정 원문</em></span><ul>' + listHtml(DES.idea) + '</ul>' +
      (DES.ideaNote ? '<small>' + esc(DES.ideaNote) + '</small>' : '') + '</div>' +
      (DES.unit ? '<div class="iq-unit"><b>단원의 큰 생각 <em>선생님이 쉬운 말로 풀어 쓴 문장 · 교육과정 원문 아님</em></b>' + esc(DES.unit) + '</div>' : '') +
      '<div class="iq-std"><b>📜 성취기준 <em>교육과정 원문</em></b>' + ((DES.std || []).length ? '<ul>' + listHtml(DES.std) + '</ul>' : '<p>이 차시에 딸린 성취기준 없음</p>') +
      (DES.inq ? '<p class="iq-inq">🔬 단원 탐구 활동: ' + esc(DES.inq) + '</p>' : '') + (DES.stdNote ? '<small>' + esc(DES.stdNote) + '</small>' : '') + '</div>' +
      '<div class="iq-focus">' +
      '<div><span>지식·이해 · 내용 요소</span>' + esc(f.know || "") + '</div>' +
      '<div><span>과정·기능</span>' + esc(f.skill || "") + '</div>' +
      '<div><span>가치·태도</span>' + esc(f.value || "") + '</div></div>' +
      '<small class="iq-note" style="margin:-4px 0 8px">세 칸은 2022 개정 과학과 교육과정 내용 체계(' + esc(DES.domain || "지구와 우주") + ')의 ' + esc(DES.band || "중학교 1~3학년") + ' 항목 원문이에요. 지식·이해에 맞는 내용 요소가 없는 차시는 그렇다고 적었어요.</small>' +
      '<details class="iq-design"><summary>수업 설계 보기 · 차시 유형 ' + esc((DES.type || [])[0]) + ' ' + esc((DES.type || [])[1]) + ' · ' + esc(m.name || "") + '</summary>' +
      '<div class="iq-design-in"><div class="iq-tags"><span class="t1">차시 유형 ' + esc((DES.type || [])[0]) + ' · ' + esc((DES.type || [])[1]) + '</span>' +
      '<span class="t2">학습 모델 · ' + esc(m.name || "") + '</span>' + (m.sub ? '<span class="t3">보조 · ' + esc(m.sub) + '</span>' : '') + '</div>' +
      (m.flow ? '<div class="iq-flow">' + m.flow.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("<i>→</i>") + '</div>' : '') +
      (DES.why ? '<p>' + esc(DES.why) + '</p>' : '') +
      (DES.intro ? '<div class="iq-3st">' + [["도입", DES.introName, (DES.intro || []).map(norm), DES.introWhy], ["전개", DES.devName, null, DES.devWhy], ["평가", DES.closeName, (DES.close || []).map(norm), DES.closeWhy]].map(function (x) {
        return '<div><span>' + x[0] + '</span><b>' + esc(x[1] || "") + '</b>' + (x[2] ? '<em>' + x[2].map(function (m) { return esc(modName(m)); }).join(" → ") + '</em>' : '') + (x[3] ? '<small>' + esc(x[3]) + '</small>' : '') + '</div>';
      }).join("") + '</div>' : '') + '</div></details>';
    return c;
  }
  var EXTRA_STEP = { afterS2: "2+", beforeMid: "3+", beforeS4: "3+", afterS4: "4+", afterS5: "5+" };
  var EXTRA_LOG = { afterS2: "2", beforeMid: "3", beforeS4: "3", afterS4: "4", afterS5: "5" };
  function extraCard(x, i, cid) {
    var id = cid || ("iq-x" + i), c = card(id, x.step || EXTRA_STEP[x.at] || "+", esc(x.title || ""), esc(x.sub || ""));
    c.classList.add("iq-extra");
    var stepLog = (x.log || EXTRA_LOG[x.at] || "3") + " " + (x.step || "활동");
    var html = "";
    if (x.kind === "jigsaw") {
      html += '<div class="iq-q"><div class="iq-qt">👥 내가 맡은 전문가 모둠</div><div class="iq-pick col" data-pick="jig">' + (x.groups || []).map(function (g, k) {
        return '<button type="button" data-v="' + k + '" class="' + (String(state["JIG_" + i]) === String(k) ? "on" : "") + '"><b>' + esc(g.name) + '</b>' + esc(g.task) + '</button>';
      }).join("") + '</div></div>';
    }
    if (x.kind === "sketch") {
      var ref = x.ref ? state["SK_" + x.ref] : null;
      html += '<div class="iq-try"><b>✏️ 그리기 과제</b><p>' + esc(x.prompt || "") + '</p></div>' +
        (x.ref ? '<div class="iq-sk-ref"><span>처음 모형</span>' + (ref ? '<img alt="처음 그린 모형" src="' + ref + '">' : '<em>처음 모형을 아직 그리지 않았어요.</em>') +
          (state["IQ_" + x.ref] ? '<small>' + esc(state["IQ_" + x.ref]) + '</small>' : '') + '</div>' : '') +
        '<div class="iq-sk"><div class="iq-sk-bar">' + (x.ref ? '<button type="button" data-pen="#dc2626" class="on">빨강</button><button type="button" data-pen="#1f2937">검정</button>'
          : '<button type="button" data-pen="#1f2937" class="on">검정</button><button type="button" data-pen="#f59e0b">노랑(빛)</button><button type="button" data-pen="#2563eb">파랑</button>') +
        '<button type="button" data-clear>모두 지우기</button></div><canvas width="760" height="340"></canvas></div>' +
        ta("IQ_" + x.key, x.ref ? "맞은 점: ~ / 고친 점: ~ / 고치게 만든 증거: ~" : "내 모형 설명: ~이기 때문에 ~처럼 보인다.", 3);
    }
    // 카드 하나씩 공개 (개념 획득의 예·아니오 카드, 탐구훈련의 단서, 선생님 시범 단계)
    if (x.reveal) html += '<div class="iq-rv"><ol></ol><div class="iq-rv-bar"><button type="button" class="btn ghost small" data-rv-next></button><button type="button" class="btn ghost small" data-rv-reset>처음부터</button></div></div>';
    if (x.chips) html += '<div class="iq-stems" data-chips>' + x.chips.map(function (w) { return '<button type="button">' + esc(w) + '</button>'; }).join("") + '</div>';
    if (x.checks) html += '<div class="iq-self">' + x.checks.map(function (t, k) {
      return '<label><input type="checkbox" data-xc="' + k + '"' + ((state["XC_" + i] || [])[k] ? " checked" : "") + '> ' + esc(t) + '</label>';
    }).join("") + '</div>';
    (x.qs || []).forEach(function (q) {
      html += '<div class="iq-q"><div class="iq-qt">' + esc(q.q) + '</div>' + ta("IQ_" + q.key, q.ph || "", q.rows || 2) + '</div>';
    });
    c.insertAdjacentHTML("beforeend", html);
    var jp = c.querySelector('[data-pick="jig"]');
    if (jp) jp.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      jp.querySelectorAll("button").forEach(function (y) { y.classList.toggle("on", y === b); });
      state["JIG_" + i] = b.dataset.v; persist();
    });
    c.querySelectorAll("[data-xc]").forEach(function (cb) {
      cb.addEventListener("change", function () { var a = state["XC_" + i] = state["XC_" + i] || []; a[cb.dataset.xc] = cb.checked; persist(); });
    });
    if (x.reveal) {
      var rvItems = x.reveal.items || [], rvNext = c.querySelector("[data-rv-next]"), rvReset = c.querySelector("[data-rv-reset]"), rvList = c.querySelector(".iq-rv ol");
      var paintRv = function () {
        var n = Math.min(state["RV_" + i] || 0, rvItems.length);
        rvList.innerHTML = rvItems.slice(0, n).map(function (it) {
          return '<li class="' + (it[0] === "예" ? "y" : it[0] === "아니오" ? "n" : "") + '"><b>' + esc(it[0]) + '</b><span>' + esc(it[1]) + '</span></li>';
        }).join("");
        rvNext.textContent = (x.reveal.label || "다음 카드 열기") + " (" + n + "/" + rvItems.length + ")";
        rvNext.disabled = n >= rvItems.length; rvReset.hidden = !n;
      };
      rvNext.addEventListener("click", function () { state["RV_" + i] = (state["RV_" + i] || 0) + 1; persist(); paintRv(); });
      rvReset.addEventListener("click", function () { state["RV_" + i] = 0; persist(); paintRv(); });
      paintRv();
    }
    var chips = c.querySelector("[data-chips]");
    if (chips) {
      var tgt = c.querySelector("textarea");
      c.querySelectorAll("textarea").forEach(function (t) { t.addEventListener("focus", function () { tgt = t; }); });
      chips.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b || !tgt) return;
        var v = tgt.value, add = b.textContent;
        tgt.value = v + (v && !/[\s\n]$/.test(v) ? " " : "") + add; tgt.focus();
        state[tgt.dataset.key] = tgt.value; persist();
      });
    }
    if (x.kind === "sketch") wireSketch(c, x);
    keep(c); c.dataset.kept = 1;
    saveRow(c, "기록하기", function (msg) {
      var texts = (x.qs || []).map(function (q) { return [q.q, (state["IQ_" + q.key] || "").trim()]; });
      if (x.kind === "sketch") texts.push([x.title, (state["IQ_" + x.key] || "").trim()]);
      if (x.kind === "jigsaw" && state["JIG_" + i] == null) { msg.textContent = "먼저 맡은 전문가 모둠을 골라 주세요."; return false; }
      if (!texts.some(function (t) { return t[1]; })) { msg.textContent = "한 칸 이상 적어 주세요."; return false; }
      if (x.kind === "jigsaw") log(stepLog, "전문가 모둠", (x.groups[state["JIG_" + i]] || {}).name || "");
      if (x.checks) log(stepLog, x.title + " 체크", (state["XC_" + i] || []).filter(Boolean).length + "/" + x.checks.length);
      texts.forEach(function (t) { if (t[1]) log(stepLog, String(t[0]).replace(/^[^\w가-힣\[]+/, "").slice(0, 80), t[1]); });
      done(id);
    });
    return c;
  }
  function wireSketch(c, x) {
    var cv = c.querySelector("canvas"), g = cv.getContext("2d"), pen = c.querySelector("[data-pen].on").dataset.pen, drawing = false, key = "SK_" + x.key;
    var paintBg = function () { g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); };
    paintBg();
    if (state[key]) { var im = new Image(); im.onload = function () { g.drawImage(im, 0, 0); }; im.src = state[key]; }
    else if (x.ref && state["SK_" + x.ref]) { var im2 = new Image(); im2.onload = function () { g.globalAlpha = 0.45; g.drawImage(im2, 0, 0); g.globalAlpha = 1; }; im2.src = state["SK_" + x.ref]; }
    var pos = function (e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.addEventListener("pointerdown", function (e) { drawing = true; cv.setPointerCapture(e.pointerId); var p = pos(e); g.beginPath(); g.moveTo(p[0], p[1]); e.preventDefault(); });
    cv.addEventListener("pointermove", function (e) {
      if (!drawing) return; var p = pos(e);
      g.strokeStyle = pen; g.lineWidth = pen === "#f59e0b" ? 6 : 3; g.lineCap = "round"; g.lineJoin = "round"; g.lineTo(p[0], p[1]); g.stroke();
    });
    var end = function () { if (!drawing) return; drawing = false; try { state[key] = cv.toDataURL("image/jpeg", 0.7); persist(); } catch (e) {} };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    c.querySelector(".iq-sk-bar").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-clear")) { paintBg(); delete state[key]; persist(); return; }
      c.querySelectorAll("[data-pen]").forEach(function (y) { y.classList.toggle("on", y === b); });
      pen = b.dataset.pen;
    });
  }

  // ── 차시별 도입·평가 모듈 (design.intro / design.close 가 있을 때) ─────────────
  // 고정된 6단계 대신, 차시 주제에 맞춰 고른 도입 모듈 → 전개(기존 활동 카드) → 평가 모듈 순서로 조립합니다.
  var MOD_NAME = { phenomenon: "현상 만나기", cartoon: "누구 생각이 맞을까", cloud: "워드 클라우드", questions: "질문 만들기", predict: "예측하기",
    vote: "오개념 투표", goal: "오늘의 목표", cer: "주장-근거-이유", explain: "설명하기", exit: "출구 티켓", summary3: "3줄 요약",
    check: "생각 바뀜 확인", reflect: "성찰", idea: "핵심 아이디어 잇기", next: "다음 질문", apply: "실생활 적용" };
  function modName(m) { return m.name || MOD_NAME[m.k] || (m.k === "x" && DES.extras[m.i] ? (DES.extras[m.i].rail || DES.extras[m.i].title) : "활동"); }
  function norm(m) { return typeof m === "string" ? { k: m } : m; }
  function stageCard(id, stage, n, m, title, sub) {
    var c = card(id, stage + " " + n, m.title || title, m.sub || sub);
    c.querySelector(".iq-step").textContent = stage + " " + n;
    c.classList.add("iq-st-" + (stage === "도입" ? "in" : "out"));
    return c;
  }
  function pickWire(c, sel, key) {
    var g = c.querySelector(sel); if (!g) return;
    g.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      g.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
      state[key] = b.dataset.v; persist();
    });
  }
  function confLog(v) { return { conf: confLabel(v) }; }
  var MODS = {
    phenomenon: function (id, st, n, m) {
      var c = stageCard(id, st, n, m, "현상 만나기", "먼저 현상을 보고, 무엇이 이상하거나 놀라운지 적어요.");
      c.insertAdjacentHTML("beforeend", (DATA.hook ? '<div class="iq-hook"><b>🔭 오늘의 현상</b>' + DATA.hook + '</div>' : '') +
        (m.see ? '<div class="iq-try"><b>👀 바로 아래에서 볼 것</b><p>' + esc(m.see) + '</p></div>' : '') +
        (m.tryit !== false && DATA.tryit ? '<div class="iq-try"><b>✋ 지금 바로 해 보기</b><p>' + DATA.tryit + '</p></div>' : '') +
        '<div class="iq-q"><div class="iq-qt">🤔 ' + esc(m.q || "무엇이 이상하거나 놀라운가요? 왜 그럴 것 같나요?") + '</div>' + ta("IQ_현상", "예) ~인데 ~라서 이상하다. 아마 ~ 때문일 것 같다.", 2) + '</div>');
      saveRow(c, "기록하기", function (msg) {
        if (!(state["IQ_현상"] || "").trim()) { msg.textContent = "한 줄이라도 적어 주세요."; return false; }
        log("1 도입", "현상 반응", state["IQ_현상"]); done(id);
      });
      return c;
    },
    cartoon: function (id, st, n, m) {
      var c = stageCard(id, st, n, m, "누구 생각이 맞을까?", "두 친구의 생각 가운데 지금 내 생각에 가까운 쪽을 골라요. 맞고 틀림은 나중에 확인해요.");
      var sc = DATA.scene || [];
      c.insertAdjacentHTML("beforeend", (m.hook && DATA.hook ? '<div class="iq-hook"><b>🔭 오늘의 현상</b>' + DATA.hook + '</div>' : '') +
        '<div class="iq-talk">' + sc.map(function (x, i) {
          return '<div class="iq-say ' + (i ? "r" : "l") + '"><span class="who">' + esc(NAMES[i] || "친구") + '</span><p>' + x + '</p></div>';
        }).join("") + '</div>' +
        '<div class="iq-pick" data-pick="side">' + [NAMES[0], NAMES[1], "둘 다 일리 있어요", "아직 모르겠어요"].map(function (x) {
          return '<button type="button" data-v="' + esc(x) + '" class="' + (state.side === x ? "on" : "") + '">' + esc(x) + '</button>';
        }).join("") + '</div>' + ta("IQ_첫생각", "그렇게 생각한 까닭을 한 줄로 적어 보세요.", 1));
      pickWire(c, '[data-pick="side"]', "side");
      saveRow(c, "내 생각 기록하기", function (msg) {
        if (!state.side) { msg.textContent = "먼저 한쪽을 골라 주세요."; return false; }
        log("1 질문 만들기", "첫 생각", state.side + (state["IQ_첫생각"] ? " · " + state["IQ_첫생각"] : "")); done(id);
      });
      return c;
    },
    cloud: function (id, st, n, m) {
      var c = stageCard(id, st, n, m, "워드 클라우드 · 지금 떠오르는 낱말", "정답을 쓰는 게 아니에요. 떠오르는 낱말을 모아 반 전체의 생각을 한눈에 봐요.");
      var w = state.cloud || [];
      c.insertAdjacentHTML("beforeend", '<div class="iq-q"><div class="iq-qt">☁️ ' + esc(m.q || "이 주제를 들으면 떠오르는 낱말 3개") + '</div>' +
        '<div class="iq-cloud-in">' + [0, 1, 2].map(function (i) { return '<input class="iq-in" data-cw="' + i + '" maxlength="12" placeholder="낱말 ' + (i + 1) + '" value="' + esc(w[i] || "") + '">'; }).join("") + '</div>' +
        '<div class="iq-cloud-me"></div><small class="iq-note">반 친구들의 낱말은 선생님 대시보드의 \'학생 생각 모아보기\'에 워드 클라우드로 모여요.</small></div>');
      var paint = function () { c.querySelector(".iq-cloud-me").innerHTML = (state.cloud || []).filter(Boolean).map(function (x, i) { return '<span class="s' + i + '">' + esc(x) + '</span>'; }).join(""); };
      c.querySelectorAll("[data-cw]").forEach(function (x) { x.addEventListener("input", function () { state.cloud = state.cloud || []; state.cloud[x.dataset.cw] = x.value.trim(); persist(); paint(); }); });
      paint();
      saveRow(c, "낱말 보내기", function (msg) {
        var ws = (state.cloud || []).filter(Boolean);
        if (!ws.length) { msg.textContent = "낱말을 하나 이상 적어 주세요."; return false; }
        log("1 도입", "워드 클라우드", ws.join(", ")); done(id);
      });
      return c;
    },
    questions: function (id, st, n, m) {
      var c = stageCard(id, st, n, m, "질문 만들기", "이 현상을 보고 떠오르는 나의 질문을 만들어요.");
      c.insertAdjacentHTML("beforeend", (m.hook && DATA.hook ? '<div class="iq-hook"><b>🔭 오늘의 현상</b>' + DATA.hook + '</div>' : '') +
        '<div class="iq-q"><div class="iq-stems">' + ["왜 ~할까?", "만약 ~라면 어떻게 될까?", "~와 ~은 무엇이 다를까?", "~을 어떻게 측정할 수 있을까?"].map(function (s) {
          return '<button type="button">' + s + '</button>';
        }).join("") + '</div>' +
        [1, 2, 3].map(function (i) { return '<input class="iq-in" id="IQ_질문' + i + '" placeholder="나의 질문 ' + i + (i > 1 ? " (선택)" : "") + '" value="' + esc(state["IQ_질문" + i] || "") + '">'; }).join("") + '</div>');
      var last = null;
      c.querySelectorAll(".iq-in").forEach(function (i) { i.addEventListener("focus", function () { last = i; }); });
      c.querySelector(".iq-stems").addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        var t = last || Array.prototype.find.call(c.querySelectorAll(".iq-in"), function (i) { return !i.value; }) || c.querySelector(".iq-in");
        if (!t.value) t.value = b.textContent; t.focus(); state[t.id] = t.value; persist();
      });
      saveRow(c, "질문 등록하기", function (msg) {
        var qs = [1, 2, 3].map(function (i) { return (state["IQ_질문" + i] || "").trim(); }).filter(function (x) { return x && !/^(왜 ~할까\?|만약 ~라면 어떻게 될까\?|~와 ~은 무엇이 다를까\?|~을 어떻게 측정할 수 있을까\?)$/.test(x); });
        if (!qs.length) { msg.textContent = "나의 질문을 하나 이상 적어 주세요."; return false; }
        qs.forEach(function (q, i) { log("1 질문 만들기", "나의 질문 " + (i + 1), q); }); done(id);
      });
      return c;
    },
    predict: function (id, st, n, m) {
      var p = m.k === "vote" ? (DES.vote || {}) : (DATA.predict || {});
      var c = stageCard(id, st, n, m, m.k === "vote" ? "오개념 투표" : "예측하기", m.k === "vote" ? "가장 그럴듯한 답에 한 표! 반 전체 투표 결과는 선생님 화면에 모이고, 정답은 수업 끝에 함께 확인해요." : "정답을 맞히는 시간이 아니에요. 지금의 내 생각을 기록해 두고 나중에 비교해요.");
      c.insertAdjacentHTML("beforeend",
        '<div class="iq-q"><div class="iq-qt">' + (m.k === "vote" ? "🗳️ " : "🔮 ") + p.q + '</div><div class="iq-pick col" data-pick="pred">' + (p.opts || []).map(function (o, i) {
          return '<button type="button" data-v="' + i + '" class="' + (String(state.pred) === String(i) ? "on" : "") + '"><b>' + "ABCDE"[i] + '</b>' + o + '</button>';
        }).join("") + '</div>' + ta("IQ_예측이유", "왜 그렇게 생각했나요? 경험이나 알고 있는 것을 근거로 적어 보세요.", 2) + '</div>' +
        '<div class="iq-q"><div class="iq-qt">📏 이 주제를 지금 얼마나 알고 있나요?</div>' + conf("conf0", state.conf0) + '</div>');
      pickWire(c, '[data-pick="pred"]', "pred");
      saveRow(c, m.k === "vote" ? "투표하기" : "예측 기록하기", function (msg) {
        if (state.pred == null) { msg.textContent = "하나를 골라 주세요."; return false; }
        log("2 예측", "예측", "ABCDE"[state.pred] + ". " + (p.opts || [])[state.pred] + (state["IQ_예측이유"] ? " · 이유: " + state["IQ_예측이유"] : ""), confLog(state.conf0));
        done(id);
      });
      return c;
    },
    goal: function (id, st, n, m) {
      var c = stageCard(id, st, n, m, "오늘의 핵심 질문과 목표", m.prev ? "" : "이 질문에 답할 수 있으면 오늘 수업을 해낸 거예요.");
      c.insertAdjacentHTML("beforeend", (m.prev ? '<div class="iq-try"><b>🔗 지난 시간과 잇기</b><p>' + esc(m.prev) + '</p></div>' : '') +
        '<div class="iq-dq"><span>이번 시간의 핵심 질문</span><b>' + esc(DATA.dq) + '</b></div>' +
        '<div class="iq-goals"><b>🎯 오늘 수업이 끝나면 우리는</b><ol>' + (DATA.goals || []).map(function (g) { return "<li>" + g + "</li>"; }).join("") + '</ol></div>');
      done(id);
      return c;
    },
    cer: function (id, st, n, m) {
      var c = step4(); c.id = id; ALIAS["iq-s4"] = id;
      c.querySelector(".iq-step").textContent = st + " " + n;
      c.classList.add("iq-st-out");
      return c;
    },
    explain: function (id, st, n, m) {
      var c = stageCard(id, st, n, m, "설명하기", "관찰한 것을 근거로, 처음 현상이 왜 그렇게 보였는지 내 말로 설명해요.");
      c.insertAdjacentHTML("beforeend", '<div class="iq-dq small"><span>핵심 질문</span><b>' + esc(DATA.dq) + '</b></div>' +
        '<div class="iq-q"><div class="iq-qt">💬 ' + esc(m.q || "관찰한 것을 근거로 설명해 보세요.") + '</div>' + ta("IQ_설명", m.ph || "~을 관찰했더니 ~였다. 그 까닭은 ~ 때문이다.", 3) + '</div>');
      saveRow(c, "설명 기록하기", function (msg) {
        if (!(state["IQ_설명"] || "").trim()) { msg.textContent = "설명을 적어 주세요."; return false; }
        log("4 설명", "설명", state["IQ_설명"]); done(id);
      });
      return c;
    },
    exit: function (id, st, n, m) {
      var c = stageCard(id, st, n, m, "출구 티켓", "교실을 나가기 전, 한 문장으로 답해요.");
      c.insertAdjacentHTML("beforeend", '<div class="iq-q"><div class="iq-qt">🎟️ ' + esc(m.q || DATA.dq) + '</div>' + ta("IQ_출구", m.ph || "한 문장으로 답해요.", 2) + '</div>' +
        '<div class="iq-q"><div class="iq-qt">📏 학습을 마친 지금, 나의 이해 정도</div>' + conf("conf2", state.conf2) + '</div>');
      saveRow(c, "출구 티켓 내기", function (msg) {
        if (!(state["IQ_출구"] || "").trim()) { msg.textContent = "한 문장을 적어 주세요."; return false; }
        log("5 출구 티켓", "출구 티켓", state["IQ_출구"], confLog(state.conf2)); done(id);
      });
      return c;
    },
    summary3: function (id, st, n, m) {
      var c = stageCard(id, st, n, m, "3줄 요약", "오늘 배운 것을 세 줄로 정리해요.");
      var L = m.lines || ["1) 오늘 알게 된 사실", "2) 그 까닭(원리)", "3) 생활이나 다른 현상에 적용하면"];
      c.insertAdjacentHTML("beforeend", L.map(function (t, i) { return '<div class="iq-q"><div class="iq-qt">' + esc(t) + '</div>' + ta("IQ_요약" + i, "", 1) + '</div>'; }).join("") +
        '<div class="iq-q"><div class="iq-qt">📏 학습을 마친 지금, 나의 이해 정도</div>' + conf("conf2", state.conf2) + '</div>');
      saveRow(c, "요약 기록하기", function (msg) {
        var v = L.map(function (t, i) { return (state["IQ_요약" + i] || "").trim(); });
        if (!v.some(Boolean)) { msg.textContent = "한 줄 이상 적어 주세요."; return false; }
        log("5 3줄 요약", "3줄 요약", v.join(" / "), confLog(state.conf2)); done(id);
      });
      return c;
    },
    check: function (id, st, n, m) {
      var p = m.vote ? (DES.vote || {}) : (DATA.predict || {});
      var c = stageCard(id, st, n, m, "처음 생각 다시 보기", "도입에서 고른 내 생각과 과학적 설명을 비교하고, 생각이 어떻게 바뀌었는지 적어요.");
      c.insertAdjacentHTML("beforeend", '<div class="iq-then"></div>' +
        '<div class="iq-check"><button type="button" class="btn ghost small" data-reveal>정답과 설명 확인하기</button><div class="iq-ans" hidden></div></div>' +
        '<div class="iq-q"><div class="iq-qt">🔄 처음 생각과 지금 생각은 어떻게 달라졌나요? 무엇을 보고 달라졌나요?</div>' + ta("IQ_변화", "처음에는 ~라고 생각했는데, ~을 보고 ~라고 생각이 바뀌었다.", 3) + '</div>' +
        '<div class="iq-q"><div class="iq-qt">📏 학습을 마친 지금, 나의 이해 정도</div>' + conf("conf2", state.conf2) + '</div>');
      var paintThen = function () {
        var o = (p.opts || [])[state.pred];
        c.querySelector(".iq-then").innerHTML = (state.side ? '<div><span>처음 고른 편</span><b>' + esc(state.side) + '</b>' + (state["IQ_첫생각"] ? '<small>' + esc(state["IQ_첫생각"]) + '</small>' : '') + '</div>' : '') +
          '<div><span>' + (m.vote ? "처음 투표" : "처음 예측") + '</span><b>' + (o ? "ABCDE"[state.pred] + ". " + esc(o) : "—") + '</b><small>이해도: ' + (confLabel(state.conf0) || "—") + '</small></div>';
      };
      paintThen(); c.addEventListener("mouseenter", paintThen);
      c.querySelector("[data-reveal]").addEventListener("click", function () {
        var a = c.querySelector(".iq-ans"); if (p.ans == null) return;
        var hit = String(state.pred) === String(p.ans);
        a.hidden = false; a.className = "iq-ans " + (state.pred == null ? "" : hit ? "ok" : "no");
        a.innerHTML = (state.pred == null ? "" : hit ? "🎯 처음 생각이 과학적 설명과 같았어요. " : "🔍 처음 생각과 과학적 설명이 달랐어요. 생각이 자란 순간이에요! ") +
          "<b>" + "ABCDE"[p.ans] + ". " + esc(p.opts[p.ans]) + "</b>" + (p.why ? "<span>" + p.why + "</span>" : "");
        log("5 돌아보기", "예측 확인", hit ? "처음 예측과 같음" : "처음 예측과 다름", { result: hit ? "O" : "X" });
      });
      saveRow(c, "생각의 변화 기록하기", function (msg) {
        if (!(state["IQ_변화"] || "").trim()) { msg.textContent = "생각의 변화를 적어 주세요."; return false; }
        log("5 돌아보기", "생각의 변화", state["IQ_변화"], confLog(state.conf2)); done(id);
      });
      return c;
    },
    reflect: function (id, st, n, m) {
      var c = stageCard(id, st, n, m, "자기·동료 성찰", "새로 알게 된 것, 헷갈리는 것, 모둠에서 내가 한 일을 돌아봐요.");
      var Q = [["IQ_알게된것", "💡 새롭게 알게 된 것"], ["IQ_헷갈림", "🌀 아직 헷갈리는 것"]].concat(m.team ? [["IQ_기여", "🤝 모둠에서 내가 맡은 일과 친구에게 고마운 점"]] : []);
      c.insertAdjacentHTML("beforeend", Q.map(function (q) { return '<div class="iq-q"><div class="iq-qt">' + q[1] + '</div>' + ta(q[0], "", 2) + '</div>'; }).join("") +
        '<div class="iq-q"><div class="iq-qt">📏 학습을 마친 지금, 나의 이해 정도</div>' + conf("conf2", state.conf2) + '</div>');
      saveRow(c, "성찰 기록하기", function (msg) {
        if (!Q.some(function (q) { return (state[q[0]] || "").trim(); })) { msg.textContent = "한 칸 이상 적어 주세요."; return false; }
        Q.forEach(function (q, i) { if ((state[q[0]] || "").trim()) log("5 성찰", q[1].replace(/^\S+\s/, ""), state[q[0]], i === 0 ? confLog(state.conf2) : null); });
        done(id);
      });
      return c;
    },
    idea: function (id, st, n, m) {
      var c = stageCard(id, st, n, m, "핵심 아이디어와 잇기", "맨 위 '큰 생각' 카드를 다시 보고, 오늘 배운 것이 어느 부분을 설명하는지 적어요.");
      c.insertAdjacentHTML("beforeend", '<div class="iq-q">' + ta("IQ_아이디어", "예) 오늘 배운 ~는 큰 생각 중 '~' 부분을 설명해 준다. 왜냐하면 ~", 2) + '</div>');
      saveRow(c, "기록하기", function (msg) {
        if (!(state["IQ_아이디어"] || "").trim()) { msg.textContent = "한 줄 이상 적어 주세요."; return false; }
        log("5 돌아보기", "핵심 아이디어 잇기", state["IQ_아이디어"]); done(id);
      });
      return c;
    },
    next: function (id, st, n, m) {
      var c = step6(); c.id = id; ALIAS["iq-s6"] = id;
      c.querySelector(".iq-step").textContent = st + " " + n;
      c.classList.add("iq-st-out");
      return c;
    },
    x: function (id, st, n, m) {
      var c = extraCard(DES.extras[m.i], m.i, id);
      c.querySelector(".iq-step").textContent = st + " " + n;
      c.classList.add(st === "도입" ? "iq-st-in" : "iq-st-out");
      return c;
    }
  };
  MODS.vote = MODS.predict;

  function startFlow(wrap, kids, hero) {
    var intro = (DES.intro || []).map(norm), close = (DES.close || []).map(norm);
    // 단계 막대: 도입 모듈 · 전개 · 평가 모듈
    STEPS.length = 0;
    intro.forEach(function (m, i) { m.id = "iq-m" + i; STEPS.push({ id: m.id, n: STEPS.length + 1, name: modName(m), st: "in" }); });
    STEPS.push({ id: "iq-act", n: STEPS.length + 1, name: DES.devName || "전개 활동", st: "dev" });
    close.forEach(function (m, i) { m.id = "iq-c" + i; STEPS.push({ id: m.id, n: STEPS.length + 1, name: modName(m), st: "out" }); });
    var r = rail(), lb = linkBar(), plan = planCard();
    if (hero) hero.after(r); else wrap.insertBefore(r, wrap.firstChild);
    r.after(lb); lb.after(plan);
    var at = plan;
    var head = function (label, title, sub) { var d = el("div", "iq-divider iq-stage", '<span>' + label + '</span><b>' + title + '</b><small>' + sub + '</small>'); return d; };
    var h1 = head("도입", DES.introName || "생각 깨우기", esc(DES.introWhy || "")); at.after(h1); at = h1;
    intro.forEach(function (m, i) { var c = MODS[m.k](m.id, "도입", i + 1, m); at.after(c); at = c; });
    var acts = actCards();
    var secs = acts.length ? acts : kids("section").filter(function (x) { return !x.classList.contains("iq-card") && x.dataset.part !== "submit"; });
    var subs = wrap.querySelectorAll('[data-part="submit"]');
    var sub = subs.length ? subs[subs.length - 1] : null;
    if (sub) sub.id = sub.id || "iq-submit";
    var first = secs.find(function (x) { return x.compareDocumentPosition(at) & Node.DOCUMENT_POSITION_PRECEDING; }) || secs[0];
    var actHead = head("전개", esc(DES.devName || "전개 활동"), esc(DES.devWhy || "아래 활동을 차례로 하고, 막히면 🤖 AI 힌트 도우미에게 물어보세요."));
    actHead.id = "iq-act";
    if (first) first.before(actHead); else at.after(actHead);
    (DES.extras || []).forEach(function (x, i) { if (x.at === "dev" || x.at === "afterS2") x._c = extraCard(x, i); });
    var devX = (DES.extras || []).filter(function (x) { return x._c; });
    devX.reduce(function (prev, x) { prev.after(x._c); return x._c; }, actHead);
    devX.forEach(function (x) { x._c.querySelector(".iq-step").textContent = "전개 · " + (x.step || "활동"); });
    if (DES.mid !== false) {
      var later = secs.slice(1);
      var anchor = later.find(function (x) { return /스스로 확인|5분 테스트|결과 정리|스스로 점검|확인 문제|문제 풀이|워크시트/.test(cardName(x)); }) || null;
      if (anchor) { var mc = midCheck(); mc.querySelector(".iq-step").textContent = "전개 · 점검"; anchor.before(mc); }
    }
    (DES.extras || []).forEach(function (x, i) { if (x.at === "beforeQuiz" && anchorQuiz()) anchorQuiz().before(extraCard(x, i)); });
    // at:"before" + card: 이름에 그 글자가 들어 있는 활동 카드 바로 앞에 놓음
    (DES.extras || []).forEach(function (x, i) {
      if (x.at !== "before") return;
      var t = secs.find(function (y) { return cardName(y).indexOf(x.card) >= 0; }) || null, c = extraCard(x, i);
      c.querySelector(".iq-step").textContent = "전개 · " + (x.step || "활동");
      if (t) t.before(c); else devTail().after(c);
    });
    function devTail() { return secs[secs.length - 1] || actHead; }
    function anchorQuiz() { return secs.find(function (x) { return /스스로 확인|5분 테스트|결과 정리/.test(cardName(x)); }); }
    var endAt = sub || kids("footer")[0] || null;
    var h3 = head("평가", DES.closeName || "정리하고 확인하기", esc(DES.closeWhy || ""));
    var outs = [h3].concat(close.map(function (m, i) { return MODS[m.k](m.id, "평가", i + 1, m); }));
    outs.forEach(function (x) { if (endAt) endAt.before(x); else wrap.appendChild(x); });
    document.querySelectorAll(".iq-card").forEach(function (c) { if (!c.dataset.kept) { wireConf(c); keep(c); c.dataset.kept = 1; } });
  }

  // ── AI 힌트 도우미 ─────────────────────────────────
  var chat = [];
  function aiCount() { return Number(load(AKEY) || 0); }
  var MAX_Q = 15;
  function fmt(t) {
    return esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^\s*[-*•]\s+/gm, "· ").replace(/\n{2,}/g, "<br><br>").replace(/\n/g, "<br>");
  }
  function qText(q) {
    if (!q) return "";
    var c = q.cloneNode(true);
    c.querySelectorAll(".fb, .iq-hintbtn, textarea, script, style").forEach(function (x) { x.remove(); });
    c.querySelectorAll(".choice-group, .multi-group").forEach(function (g) {
      g.replaceWith(" [선택지: " + Array.prototype.map.call(g.querySelectorAll("button"), function (b) { return b.textContent.trim(); }).join(" / ") + "] ");
    });
    c.querySelectorAll("input").forEach(function (i) { i.replaceWith(" (빈칸) "); });
    return c.textContent.replace(/\s+/g, " ").trim().slice(0, 900);
  }
  function mineOf(q) {
    if (!q || !window.WS || !WS.collect) return "";
    return WS.collect(q).map(function (x) { return x.value; }).filter(Boolean).join(" / ").slice(0, 400);
  }
  function offlineHint(level, q) {
    var h = q && q.dataset.hint;
    var gen = [
      "문제가 무엇을 묻고 있는지 내 말로 한 문장으로 바꿔 말해 볼까요? 묻는 것이 '까닭'인지, '변화'인지, '비교'인지 먼저 정해 보세요.",
      "바로 위의 그림·표·실험 결과에서 이 문제와 관련된 부분을 찾아보세요. 무엇이 달라졌고, 무엇이 그대로였나요?",
      "핵심 질문 '" + (DATA ? DATA.dq : "") + "'과 이 문제는 어떻게 이어질까요? 오늘 배운 용어 하나를 넣어 설명해 보세요."
    ];
    return (level === 1 && h ? "💡 " + h + "\n\n" : "") + gen[Math.min(level, 3) - 1] + "\n\n(선생님이 AI 도우미를 켜기 전이라 기본 힌트를 보여 줘요.)";
  }
  function ask(mode, question, o) {
    var s = student();
    if (!server.ai) return Promise.resolve(mode === "feedback"
      ? "👍 주장·근거·이유를 모두 적었어요.\n🔍 근거에 실험이나 자료에서 얻은 구체적인 숫자·관찰 결과가 들어 있나요? 이유에 오늘 배운 과학 용어가 있나요?\n➡️ 스스로 점검 네 가지를 하나씩 확인하며 다듬어 보세요.\n\n(선생님이 AI 도우미를 켜기 전이라 기본 피드백을 보여 줘요.)"
      : offlineHint(o.level || 1, o.q));
    var n = aiCount();
    if (n >= MAX_Q) return Promise.resolve("이 워크시트에서 질문을 " + MAX_Q + "번 했어요. 지금까지 받은 힌트로 생각을 정리해 보고, 더 궁금한 것은 선생님께 물어보세요. 🙂");
    save(AKEY, n + 1);
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 60000);
    return fetch(URL_, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, signal: ctl.signal,
      body: JSON.stringify({ action: "ai", mode: mode, ws: wsName(), dq: DATA ? DATA.dq : "", ctx: DATA ? DATA.ctx : "",
        item: o.item || "", mine: o.mine || "", level: o.level || 1, question: question,
        history: mode === "hint" ? chat.slice(-6) : [], cls: s.cls || "", num: s.num || "", name: s.name || "" }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { return j.ok ? j.text : "⚠️ " + (j.message || "AI 응답을 받지 못했어요."); })
      .catch(function () { return "⚠️ AI 도우미와 연결하지 못했어요. 잠시 뒤에 다시 물어보세요."; })
      .then(function (t) { clearTimeout(timer); return t; });
  }

  var panel, ctxQ = null, level = 1;
  function aiPanel() {
    var fab = el("button", "iq-fab", "🤖<span>AI 힌트 도우미</span>");
    fab.type = "button";
    panel = el("div", "iq-ai");
    panel.innerHTML = '<div class="iq-ai-h"><b>🤖 AI 힌트 도우미</b><button type="button" class="x" aria-label="닫기">✕</button></div>' +
      '<div class="iq-ai-note">정답은 알려 주지 않아요. 생각의 실마리(힌트)와 되묻는 질문으로 스스로 답을 찾게 도와줘요. <span id="iq-ai-st"></span></div>' +
      '<div class="iq-ai-ctx" hidden></div>' +
      '<div class="iq-ai-log"></div>' +
      '<div class="iq-ai-starters"></div>' +
      '<div class="iq-ai-in"><textarea rows="2" placeholder="어디서 막혔는지, 내 생각은 무엇인지 함께 적으면 더 좋은 힌트를 받아요."></textarea><button type="button" class="btn main small">보내기</button></div>' +
      '<div class="iq-ai-foot">AI의 힌트도 틀릴 수 있어요. 질문은 선생님 기록에 남아요.</div>';
    document.body.appendChild(fab); document.body.appendChild(panel);
    var open = function () { panel.classList.add("on"); fab.classList.add("hide"); paintAi(); panel.querySelector("textarea").focus(); };
    fab.addEventListener("click", function () { setCtx(null); open(); });
    panel.querySelector(".x").addEventListener("click", function () { panel.classList.remove("on"); fab.classList.remove("hide"); });
    var starters = (DATA && DATA.starters) || ["이 활동에서 무엇을 알아내야 하나요?", "어디서부터 생각해야 할지 모르겠어요.", "제 생각이 맞는 방향인지 힌트를 주세요."];
    panel.querySelector(".iq-ai-starters").innerHTML = starters.map(function (s) { return '<button type="button">' + esc(s) + '</button>'; }).join("");
    panel.querySelector(".iq-ai-starters").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (b) send(b.textContent);
    });
    var ta_ = panel.querySelector("textarea");
    panel.querySelector(".iq-ai-in button").addEventListener("click", function () { send(ta_.value); });
    ta_.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(ta_.value); } });
    window.kisppHint = function (q) { setCtx(q); open(); };
  }
  function setCtx(q) {
    ctxQ = q; level = 1;
    var box = panel.querySelector(".iq-ai-ctx");
    if (!q) { box.hidden = true; return; }
    var t = qText(q);
    box.hidden = false;
    box.innerHTML = '<span>📌 지금 보고 있는 문항</span>' + esc(t.slice(0, 140)) + (t.length > 140 ? "…" : "") +
      '<button type="button" class="lv">힌트 1단계 받기</button>';
    box.querySelector(".lv").addEventListener("click", function () {
      send(level === 1 ? "이 문항을 어떻게 생각해야 할지 첫 번째 힌트를 주세요." : level === 2 ? "조금 더 구체적인 힌트를 주세요." : "생각의 첫 단계를 함께 밟아 주세요. 결론은 제가 내릴게요.", true);
    });
  }
  function bubble(r, html) {
    var lg = panel.querySelector(".iq-ai-log");
    var b = el("div", "b " + r, html);
    lg.appendChild(b); lg.scrollTop = lg.scrollHeight;
    return b;
  }
  var busy = false;
  function send(text, isLevel) {
    text = String(text || "").trim();
    if (!text || busy) return;
    if (!needStudent()) { panel.classList.remove("on"); document.querySelector(".iq-fab").classList.remove("hide"); return; }
    panel.querySelector("textarea").value = "";
    bubble("me", esc(text));
    panel.classList.add("talked");
    var wait = bubble("ai", '<span class="iq-dots">생각 중</span>');
    busy = true;
    var lv = ctxQ ? level : 1;
    ask("hint", text, { item: ctxQ ? qText(ctxQ) : "", mine: ctxQ ? mineOf(ctxQ) : "", level: lv, q: ctxQ }).then(function (t) {
      wait.innerHTML = fmt(t);
      chat.push({ r: "me", t: text }, { r: "ai", t: t });
      if (!server.ai) log("AI 힌트", ctxQ ? qText(ctxQ).slice(0, 120) : "자유 질문", text, { result: "기본 힌트" });
      if (isLevel || ctxQ) {
        level = Math.min(3, lv + 1);
        var lb = panel.querySelector(".iq-ai-ctx .lv");
        if (lb) lb.textContent = level === 3 && lv === 3 ? "힌트를 모두 받았어요 · 이제 직접 답해 보세요" : "힌트 " + level + "단계 받기";
        if (lb && lv === 3) lb.disabled = true;
      }
      paintAi();
    }).then(function () { busy = false; });
  }
  function paintAi() {
    var st = document.getElementById("iq-ai-st");
    if (!st) return;
    var left = Math.max(0, MAX_Q - aiCount());
    st.textContent = server.ai ? "남은 질문 " + left + "개" : server.checked ? "· 지금은 기본 힌트 모드예요" : "";
  }
  function hintButtons() {
    document.querySelectorAll("section.card:not(.iq-card) .q").forEach(function (q) {
      if (!q.querySelector("[data-key]") || q.querySelector(".iq-hintbtn")) return;
      var b = el("button", "iq-hintbtn", "🤖 힌트");
      b.type = "button"; b.title = "AI 힌트 도우미에게 이 문항의 힌트 받기";
      b.addEventListener("click", function () { window.kisppHint(q); });
      var qt = q.querySelector(".q-text");
      (qt || q).appendChild(b);
    });
  }

  // ── 기존 활동 카드 기록 ──────────────────────────────
  function wireActivity() {
    document.addEventListener("ws:checked", function (e) {
      var sec = e.detail.section, r = e.detail.result;
      if (!sec || sec.classList.contains("iq-card")) return;
      var name = cardName(sec);
      state.checked = state.checked || {};
      var tries = (state.tries = state.tries || {});
      tries[name] = (tries[name] || 0) + 1;
      state.checked[name] = 1; persist(); paintRail();
      var vals = (WS.collect ? WS.collect(sec) : []).map(function (x) {
        return x.key + "=" + (x.value || "(빈칸)") + (x.ok === true ? "(O)" : x.ok === false ? "(X)" : "");
      }).join(" | ");
      log("3 탐구·개념", name, vals, { result: r.total ? r.score + "/" + r.total + " · " + tries[name] + "회째" : tries[name] + "회째" });
    });
    document.addEventListener("ws:submitted", function (e) {
      var d = e.detail;
      if (d.name && !student().name) { save(SKEY, { cls: d.classNum, num: d.number, name: d.name }); paintLink(); }
      log("제출", "최종 제출", "", { result: d.result.score + "/" + d.result.total });
      done("iq-submit");
    });
  }

  // ── 조립 ──────────────────────────────────────────
  function start() {
    if (EMBED) return;
    if (window.WS) WS.hintFirst = true;
    // 워크시트 본문 상자: ws-kit 워크시트는 .wrap, 다른 형식은 main 이나 body
    var wrap = document.querySelector(".wrap") || document.querySelector("main") || document.body;
    aiPanel();
    hintButtons();
    wireActivity();
    if (PART || !DATA) { checkServer(); return; }
    document.body.classList.add("iq-on");
    var kids = function (sel) { return Array.prototype.filter.call(wrap.querySelectorAll(sel), function (x) { return x.parentNode === wrap; }); };
    var hero = wrap.querySelector(".lb-hero") || kids("header")[0] || kids(".kispp-back")[0] || null;
    if (DES && DES.intro) { startFlow(wrap, kids, hero); return finish(); }
    var r = rail(), lb = linkBar(), s1 = step1(), s2 = step2();
    if (hero) hero.after(r); else wrap.insertBefore(r, wrap.firstChild);
    r.after(lb);
    var plan = DES ? planCard() : null;
    if (plan) { lb.after(plan); plan.after(s1); } else lb.after(s1);
    s1.after(s2);
    // 기존 활동: [확인하기]가 있는 카드(ws-kit), 없으면 본문의 구간(section)들
    var acts = actCards();
    var secs = acts.length ? acts : kids("section").filter(function (x) { return !x.classList.contains("iq-card") && x.dataset.part !== "submit"; });
    var subs = wrap.querySelectorAll('[data-part="submit"]');
    var sub = subs.length ? subs[subs.length - 1] : null;
    if (sub) sub.id = sub.id || "iq-submit";
    var first = secs.find(function (x) { return x.compareDocumentPosition(s2) & Node.DOCUMENT_POSITION_PRECEDING; }) || secs[0];
    var actHead = el("div", "iq-divider", '<span>STEP 3</span><b>' + (DES ? esc(STEPS[2].name) + ' 활동' : '탐구·개념 활동') + '</b><small>' + (acts.length
      ? "각 활동 끝의 [확인하기]로 스스로 점검해요. 처음 틀리면 힌트가, 한 번 더 확인하면 해설이 열려요."
      : "아래 활동을 차례로 해 보고, 막히면 🤖 AI 힌트 도우미에게 물어보세요.") + '</small>');
    actHead.id = "iq-act";
    if (first) first.before(actHead); else s2.after(actHead);
    // 중간 점검: '스스로 확인하기·5분 테스트·스스로 점검·확인 문제' 앞(없으면 활동의 2/3 지점)
    var later = secs.slice(1);
    var anchor = later.find(function (x) { return /스스로 확인|5분 테스트|결과 정리|스스로 점검|확인 문제|문제 풀이|워크시트/.test(cardName(x)); }) ||
      later.find(function (x) { return /quiz/.test(x.dataset.part || ""); }) || secs[Math.max(1, Math.round(secs.length * 0.66))] || null;
    var mid = midCheck();
    if (anchor) anchor.before(mid);
    var s4 = step4(), s5 = step5(), s6 = step6();
    var endHead = el("div", "iq-divider", '<span>마무리</span><b>설명하고 돌아보기</b><small>배운 것을 내 말로 설명하고, 생각의 변화를 기록해요.</small>');
    var endAt = sub || kids("footer")[0] || null;
    [endHead, s4, s5, s6].forEach(function (x) { if (endAt) endAt.before(x); else wrap.appendChild(x); });
    // 모델별 추가 활동
    ((DES && DES.extras) || []).forEach(function (x, i) {
      var c = extraCard(x, i);
      if (x.at === "afterS2") actHead.before(c);
      else if (x.at === "beforeMid" && mid.parentNode) mid.before(c);
      else if (x.at === "beforeS4") s4.before(c);
      else if (x.at === "afterS4") s4.after(c);
      else if (x.at === "afterS5") s5.after(c);
      else s4.before(c);
    });
    document.querySelectorAll(".iq-card").forEach(function (c) { wireConf(c); keep(c); });
    document.addEventListener("input", function (e) { if (e.target.closest && e.target.closest("#iq-s1, #iq-s2")) document.dispatchEvent(new Event("iq:changed")); });
    document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#iq-s1 .iq-pick, #iq-s2 .iq-pick")) setTimeout(function () { document.dispatchEvent(new Event("iq:changed")); }, 0); });
    finish();
  }
  function finish() {
    syncSubmitFields();
    paintRail(); paintLink();
    // 레일: 화면에 보이는 단계 표시
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) {
          if (!en.isIntersecting) return;
          var id = en.target.id;
          document.querySelectorAll(".iq-rail a").forEach(function (a) { a.classList.toggle("now", a.dataset.step === id); });
        });
      }, { rootMargin: "-40% 0px -55% 0px" });
      STEPS.concat([{ id: "iq-submit" }]).forEach(function (s) { var t = document.getElementById(s.id); if (t) io.observe(t); });
    }
    checkServer();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
