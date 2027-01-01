/**
 * KISPP 과학실 · 중3 스프레드시트용 Apps Script
 * ------------------------------------------------------------------
 * ★ 이 코드는 '중3' 스프레드시트에 붙여넣으세요. (다른 학년 시트에는 그 학년 파일을 쓰세요)
 *
 * 학생이 중3 워크시트에서 [제출]을 누르면 이 스프레드시트의 '답안' 탭에 한 줄씩 쌓입니다.
 * '답안' 탭은 첫 제출 때 자동으로 생깁니다.
 * 중학교 정보 워크시트(?tab=정보)로 보낸 답안은 같은 시트의 '정보' 탭에 따로 쌓입니다(첫 제출 때 자동 생성).
 *
 *   제출 시각 | 워크시트 | 학년 | 반 | 번호 | 이름 | 점수 | 답안 | 교사 피드백
 *
 * ▣ 설치 방법
 * 1) 중3 스프레드시트를 열고, 메뉴에서 확장 프로그램 → Apps Script 를 누릅니다.
 * 2) 원래 있던 코드를 모두 지우고 이 파일 내용을 전부 붙여넣은 뒤 저장(💾)합니다.
 * 3) 오른쪽 위 [배포] → [새 배포] → 톱니바퀴에서 '웹 앱' 선택
 *      - 실행 사용자: 나
 *      - 액세스 권한이 있는 사용자: 모든 사용자
 *    → [배포] → (처음이면) 액세스 승인 → 내 계정 선택 → 허용
 * 4) 나오는 '웹 앱 URL'(https://script.google.com/macros/s/.../exec)을 복사해 두세요.
 *    이 주소를 홈페이지에 연결하면 중3 학생 답안이 이 시트로 들어옵니다.
 *
 * ▣ 탐구 학습 기록 · AI 힌트 도우미 · 교사 대시보드 (2026-11 추가)
 *   중3 워크시트는 '질문 만들기 → 예측 → 탐구 → 논증(CER) → 돌아보기 → 다음 질문' 흐름으로
 *   학생의 생각을 단계마다 '학습기록' 탭에, AI 힌트 도우미 질문을 'AI질문' 탭에 남깁니다.
 *   교사 대시보드(kispp.vercel.app/teacher.html)에서 교사 키로 모아 볼 수 있습니다.
 *
 *   ① 이 코드로 바꿔 붙여넣고 저장한 뒤 [배포] → [배포 관리] → ✏️(수정) → 버전: '새 버전' → [배포]
 *      (‘새 배포’가 아니라 ‘배포 관리’에서 새 버전으로 올려야 주소가 그대로 유지됩니다.)
 *   ② 왼쪽 ⚙️ [프로젝트 설정] → 맨 아래 [스크립트 속성] → [스크립트 속성 추가]
 *        TEACHER_KEY     : 대시보드에 들어갈 때 쓸 교사 키(아무 문장이나, 학생에게 알려 주지 마세요)
 *        GEMINI_API_KEY  : (선택) Google AI Studio에서 만든 Gemini API 키 → AI 힌트 도우미가 켜집니다
 *      키는 코드에 적지 말고 반드시 스크립트 속성에만 넣으세요(코드는 저장소에 공개됩니다).
 *   ③ (AI를 켰다면) 위쪽 함수 목록에서 testGemini 를 골라 [실행] → 권한 승인 → 실행 로그에서 ✅ 확인
 *   AI 도우미는 정답을 알려 주지 않고, 생각을 이끄는 질문과 단서(힌트)만 줍니다.
 *
 * ▣ 명단 · 중간저장 · 이어하기
 *   ① 배포하고 홈페이지에 연결한 뒤 kispp.vercel.app/level.html 에서 중3을 고르고 교사 키로 [불러오기]를 누르면 '명단' 탭이 생깁니다(1~13번 줄).
 *   ② '명단' 탭에 이름을 적고 다시 [불러오기]를 누르면 확인번호 4자리와 학생ID가 채워집니다. 학생마다 자기 번호만 알려 주세요.
 *      (홈페이지에 연결하기 전이라면 위쪽 함수 목록에서 makeRoster 를 골라 [실행]해도 똑같이 됩니다.)
 *      - 학생이 늘면 맨 아래에 새 줄을 더하고, 떠나면 재적 칸을 X로 바꿉니다. 다른 학생 이름으로 덮어쓰지 마세요(기록이 섞입니다).
 *   ③ 학생이 워크시트 위쪽에서 번호와 확인번호로 연결하면 [중간저장]한 내용이 '중간저장' 탭에 남아 다음 시간에 이어서 할 수 있습니다.
 *      '중간저장' 탭의 내용 칸은 고치지 마세요. 학생×워크시트마다 한 줄이며 새로 저장하면 바뀝니다.
 *   개인 확인 · 학습 레벨(L1~L4) · 피드백 기능도 들어 있습니다. 중3 문항이 홈페이지에 준비되면 그때부터 쓰입니다.
 */

var GRADE = "중3"; // 이 스프레드시트의 학년

var HEADERS = ["제출 시각", "워크시트", "학년", "반", "번호", "이름", "점수", "답안", "교사 피드백"];
// 답안 칸에 다시 적지 않을 정보
var META_KEYS = ["tab", "worksheet", "grade", "classNum", "number", "name", "score", "total", "점수", "submittedAt"];

function doPost(e) {
  // 탐구 학습 기록·AI 힌트 요청은 {"action": "..."} JSON으로 옵니다. 답안 제출과 따로 처리합니다.
  var act = actionBody_(e);
  if (act && act.action === "ai") return handleAi_(act);
  if (act && act.action === "log") return handleLog_(act);
  if (act && String(act.action).indexOf("sv") === 0) return handleSv_(act); // 중간저장·이어하기
  if (act && String(act.action).indexOf("lv") === 0) return handleLv_(act); // 개인 확인·레벨·피드백

  var lock = LockService.getScriptLock();
  lock.waitLock(20000); // 여러 학생이 동시에 제출해도 줄이 섞이지 않게
  try {
    var d = readPayload_(e);
    var sheet = getTab_(d.tab === "정보" ? "정보" : "답안"); // 정보 워크시트는 '정보' 탭, 과학은 '답안' 탭
    sheet.appendRow([
      new Date(),
      d.worksheet || "(이름 없음)",
      GRADE,
      d.classNum || "",
      d.number || "",
      d.name || "",
      scoreText_(d),
      answersText_(d),
      ""
    ]);
    return json_({ result: "success" });
  } catch (err) {
    return json_({ result: "error", message: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === "status") return json_({ ok: true, lms: 1, lv: 1, sv: 1, grade: GRADE, ai: !!aiConfig_().key });
  if (p.action === "dash") return handleDash_(p);
  return ContentService.createTextOutput("KISPP 과학실 " + GRADE + " 답안 저장소가 작동 중입니다. 학생 답안은 워크시트의 [제출] 버튼으로 보내 주세요.");
}

/**
 * 두 가지 제출 형식을 하나로 맞춥니다.
 * - 폼 형식(아화중 자료): worksheet=시트이름&grade=..&classNum=..&number=..&name=..&score=..&total=..
 * - JSON 형식(경주여중 자료): {"form":"시트이름","stuClass":..,"stuNumber":..,"name":..}
 * 주소 뒤의 ?tab=중3 도 e.parameter로 함께 들어옵니다.
 */
function readPayload_(e) {
  var d = {};
  var p = (e && e.parameter) || {};
  for (var k in p) d[k] = p[k];
  var body = e && e.postData && e.postData.contents;
  if (body && body.charAt(0) === "{") {
    try {
      var j = JSON.parse(body);
      for (var key in j) {
        var v = j[key];
        d[key] = v !== null && typeof v === "object" ? JSON.stringify(v) : v; // 배열·객체는 글자로
      }
    } catch (err) {}
  }
  if (!d.worksheet && d.form) d.worksheet = d.form;
  if (d.stuClass !== undefined && d.classNum === undefined) d.classNum = d.stuClass;
  if (d.stuNumber !== undefined && d.number === undefined) d.number = d.stuNumber;
  delete d.form; delete d.stuClass; delete d.stuNumber;
  return d;
}

// '답안' 탭을 찾고, 없으면 만들어 머리글을 씁니다.
function getTab_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold").setBackground("#eef8e8");
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(8, 420);              // 답안 칸 넓게
    sheet.getRange("H:H").setWrap(true);
  }
  return sheet;
}

function scoreText_(d) {
  if (d["점수"]) return String(d["점수"]);
  if (d.score !== undefined && d.score !== "") return d.total ? d.score + "/" + d.total : String(d.score);
  return "";
}

function answersText_(d) {
  var lines = [];
  for (var k in d) {
    if (META_KEYS.indexOf(k) >= 0) continue;
    var v = d[k];
    if (v === undefined || v === null || v === "") v = "(빈칸)";
    lines.push(k + ": " + v);
  }
  return lines.join("\n");
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}


/* =====================================================================
 * 탐구 학습 기록 · AI 힌트 도우미 · 교사 대시보드
 * ===================================================================== */
var LOG_SHEET = "학습기록";
var LOG_HEADERS = ["시각", "워크시트", "반", "번호", "이름", "단계", "항목", "학생 응답", "결과", "이해도", "기기"];
var AI_SHEET = "AI질문";
var AI_HEADERS = ["시각", "워크시트", "반", "번호", "이름", "종류", "문항", "학생 질문", "AI 힌트", "모델"];
var AI_MODELS = ["gemini-flash-lite-latest", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-latest"];
var AI_MAX_PER_MINUTE = 12;     // 학교 전체, 1분에 보낼 수 있는 AI 요청 수(무료 등급 보호)
var AI_MAX_PER_STUDENT = 20;    // 학생 한 명이 한 워크시트에서 1시간에 할 수 있는 질문 수
var AI_TIME_BUDGET_MS = 25000;

// 본문이 {"action": ...} JSON이면 꺼내 줍니다. 아니면 null (기존 답안 제출)
function actionBody_(e) {
  var body = e && e.postData && e.postData.contents;
  if (!body || body.charAt(0) !== "{") return null;
  try { var j = JSON.parse(body); return j && typeof j.action === "string" ? j : null; } catch (err) { return null; }
}

function clip_(v, n) { return String(v == null ? "" : v).slice(0, n || 2000); }

function tab_(name, headers, wide) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#e8f0fd");
    sh.setFrozenRows(1);
    (wide || []).forEach(function (c) { sh.setColumnWidth(c, 380); sh.getRange(2, c, 1000, 1).setWrap(true); });
  }
  return sh;
}

// 학생 화면에서 단계마다 보낸 기록을 '학습기록' 탭에 한 줄씩 쌓습니다.
function handleLog_(d) {
  var rows = Array.isArray(d.rows) ? d.rows.slice(0, 60) : [];
  if (!rows.length) return json_({ ok: false, error: "empty" });
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = tab_(LOG_SHEET, LOG_HEADERS, [8]);
    var now = new Date();
    var out = rows.map(function (r) {
      return [r.t ? new Date(Number(r.t)) : now, clip_(r.ws, 120), clip_(r.cls, 4), clip_(r.num, 4), clip_(r.name, 20),
        clip_(r.step, 30), clip_(r.item, 200), clip_(r.value, 3000), clip_(r.result, 60), clip_(r.conf, 20), clip_(r.dev, 40)];
    });
    sh.getRange(sh.getLastRow() + 1, 1, out.length, LOG_HEADERS.length).setValues(out);
    return json_({ ok: true, n: out.length });
  } finally {
    lock.releaseLock();
  }
}

// 교사 대시보드: ?action=dash&key=교사키&ws=워크시트이름(선택)&days=기간(선택)
function handleDash_(p) {
  var key = (PropertiesService.getScriptProperties().getProperty("TEACHER_KEY") || "").trim();
  if (!key) return json_({ ok: false, error: "no_key", message: "스크립트 속성에 TEACHER_KEY가 아직 없어요." });
  if (String(p.key || "").trim() !== key) { Utilities.sleep(800); return json_({ ok: false, error: "bad_key", message: "교사 키가 맞지 않아요." }); }
  var ws = String(p.ws || "").trim();
  var since = Date.now() - Math.min(Number(p.days) || 120, 400) * 86400000;
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var read = function (name, wsCol, max) {
    var sh = ss.getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return [];
    var n = sh.getLastRow() - 1, start = Math.max(2, sh.getLastRow() - max + 1);
    var vals = sh.getRange(start, 1, sh.getLastRow() - start + 1, sh.getLastColumn()).getValues();
    return vals.filter(function (r) {
      var t = r[0] instanceof Date ? r[0].getTime() : Date.parse(r[0]);
      return (!t || t >= since) && (!ws || String(r[wsCol]) === ws);
    }).map(function (r) { return r.map(function (v) { return v instanceof Date ? v.getTime() : v; }); });
  };
  var all = read(LOG_SHEET, 1, 20000);
  var wsList = {};
  all.forEach(function (r) { wsList[r[1]] = (wsList[r[1]] || 0) + 1; });
  return json_({
    ok: true, grade: GRADE, ws: ws,
    worksheets: wsList,
    logs: ws ? all : all.slice(-6000),
    ai: read(AI_SHEET, 1, 4000),
    answers: read("답안", 1, 3000)
  });
}

function aiConfig_() {
  var props = PropertiesService.getScriptProperties();
  return { key: (props.getProperty("GEMINI_API_KEY") || "").trim(), model: (props.getProperty("GEMINI_MODEL") || AI_MODELS[0]).trim() };
}

function aiAllowed_(who) {
  var cache = CacheService.getScriptCache();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return "busy";
  try {
    var k = "ai_rpm_" + Math.floor(Date.now() / 60000);
    var n = Number(cache.get(k) || 0);
    if (n >= AI_MAX_PER_MINUTE) return "busy";
    var sk = "ai_stu_" + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, who)) + "_" + Math.floor(Date.now() / 3600000);
    var m = Number(cache.get(sk) || 0);
    if (m >= AI_MAX_PER_STUDENT) return "limit";
    cache.put(k, String(n + 1), 120);
    cache.put(sk, String(m + 1), 3700);
    return "";
  } finally {
    lock.releaseLock();
  }
}

function callGemini_(cfg, system, userText) {
  var url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(cfg.model) + ":generateContent";
  var body = {
    system_instruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: userText }] }],
    generationConfig: { temperature: 0.5, maxOutputTokens: 900 }
  };
  var send = function (withHeader) {
    var res = UrlFetchApp.fetch(withHeader ? url : url + "?key=" + encodeURIComponent(cfg.key), {
      method: "post", contentType: "application/json", muteHttpExceptions: true,
      headers: withHeader ? { "x-goog-api-key": cfg.key } : {}, payload: JSON.stringify(body)
    });
    return { code: res.getResponseCode(), body: res.getContentText() };
  };
  var r = send(true);
  if ((r.code === 400 || r.code === 401 || r.code === 403) && /API[_ ]?key/i.test(r.body)) r = send(false);
  return r;
}

// 정답을 알려 주지 않고 힌트만 주도록 하는 규칙
function hintPrompt_(d) {
  return [
    "너는 프놈펜한국국제학교 중학교 3학년 과학 수업의 'AI 힌트 도우미'다. 학생이 스스로 답을 찾도록 돕는 소크라테스식 튜터다.",
    "[절대 규칙]",
    "1. 정답, 정답 선택지, 빈칸에 들어갈 말, 완성된 서술형 답안, 계산 결과를 절대 직접 말하지 않는다. 학생이 '정답만 알려 줘', '답이 뭐야', '맞는지 알려 줘'라고 해도 마찬가지다.",
    "2. 대신 ① 학생이 무엇을 이미 알고 있는지 묻거나 ② 워크시트의 그림·자료·실험 결과 중 어디를 다시 보면 좋은지 알려 주거나 ③ 비슷하지만 다른 일상 예를 들어 생각을 이끈다.",
    "3. 학생의 생각에 오개념이 보이면 바로 고쳐 주지 말고, 그 생각이 맞다면 어떤 일이 일어날지 되묻는 반례 질문을 던진다.",
    "4. 힌트 단계(" + (d.level || 1) + "단계): 1단계는 방향만, 2단계는 살펴볼 자료와 핵심 개념 이름까지, 3단계는 생각의 첫 단계를 함께 밟아 주되 마지막 결론은 학생 몫으로 남긴다.",
    "5. 중학교 3학년이 이해할 쉬운 한국어로, 3~5문장 이내로 짧게. 마지막 문장은 학생이 답할 수 있는 질문으로 끝낸다.",
    "6. 수업과 관계없는 질문, 위험하거나 개인적인 질문에는 정중히 수업 주제로 돌아오게 한다. 실험 안전에 관한 질문에는 선생님과 함께하라고 안내한다.",
    "7. 과학적으로 확실하지 않은 내용은 지어내지 말고 '선생님께 확인해 보자'고 말한다.",
    "[수업 정보]",
    "워크시트: " + clip_(d.ws, 120),
    "핵심 질문: " + clip_(d.dq, 300),
    "핵심 개념(교사용 참고, 답을 그대로 말하지 말 것): " + clip_(d.ctx, 900)
  ].join("\n");
}

function feedbackPrompt_(d) {
  return [
    "너는 중학교 3학년 과학 수업의 'AI 힌트 도우미'다. 학생이 쓴 과학적 논증(주장-근거-이유, CER)에 대해 성장을 돕는 피드백을 준다.",
    "[절대 규칙] 학생 글을 대신 고쳐 쓰거나 모범 답안을 제시하지 않는다. 정답이 무엇인지 말하지 않는다.",
    "아래 세 가지를 각각 한두 문장으로, 쉬운 한국어로 쓴다.",
    "  👍 잘한 점: 주장·근거·이유 중 잘 된 부분 하나",
    "  🔍 더 생각해 볼 점: 빠졌거나 약한 부분을 질문으로 (예: '근거에 실험에서 얻은 숫자가 들어 있나요?')",
    "  ➡️ 다음 한 걸음: 학생이 바로 해 볼 수 있는 한 가지 행동",
    "워크시트: " + clip_(d.ws, 120),
    "핵심 질문: " + clip_(d.dq, 300),
    "핵심 개념(교사용 참고, 그대로 알려 주지 말 것): " + clip_(d.ctx, 900)
  ].join("\n");
}

function handleAi_(d) {
  var cfg = aiConfig_();
  if (!cfg.key) return json_({ ok: false, code: "no_key", message: "선생님이 아직 AI 힌트 도우미를 켜지 않았어요." });
  var mode = d.mode === "feedback" ? "feedback" : "hint";
  var q = clip_(d.question, 500).trim();
  if (!q) return json_({ ok: false, code: "empty", message: "질문을 입력해 주세요." });
  var who = [clip_(d.ws, 120), clip_(d.cls, 4), clip_(d.num, 4), clip_(d.name, 20)].join("|");
  var gate = aiAllowed_(who);
  if (gate === "busy") return json_({ ok: false, code: "busy", message: "지금 질문이 많이 몰렸어요. 1분쯤 뒤에 다시 물어봐 주세요." });
  if (gate === "limit") return json_({ ok: false, code: "limit", message: "이 워크시트에서 질문을 많이 했어요. 지금까지 받은 힌트로 먼저 생각해 보고, 선생님께도 물어보세요." });

  var hist = (Array.isArray(d.history) ? d.history.slice(-6) : []).map(function (h) {
    return (h.r === "ai" ? "도우미: " : "학생: ") + clip_(h.t, 400);
  }).join("\n");
  var userText = mode === "hint"
    ? (d.item ? "[학생이 보고 있는 문항]\n" + clip_(d.item, 900) + "\n" : "") +
      (d.mine ? "[학생의 현재 답]\n" + clip_(d.mine, 400) + "\n" : "") +
      (hist ? "[지금까지 대화]\n" + hist + "\n" : "") + "[학생 질문]\n" + q
    : "[학생이 쓴 논증]\n" + q;
  var system = mode === "hint" ? hintPrompt_(d) : feedbackPrompt_(d);

  var tries = [cfg.model];
  AI_MODELS.forEach(function (m) { if (tries.indexOf(m) < 0) tries.push(m); });
  var started = Date.now(), r = null, used = "";
  for (var i = 0; i < tries.length; i++) {
    if (i > 0 && Date.now() - started > AI_TIME_BUDGET_MS) break;
    used = tries[i];
    r = callGemini_({ key: cfg.key, model: used }, system, userText);
    if (r.code === 200 || r.code === 401 || r.code === 403) break;
  }
  var text = "";
  if (r && r.code === 200) {
    try {
      var cand = (JSON.parse(r.body).candidates || [])[0] || {};
      text = ((cand.content || {}).parts || []).map(function (x) { return x.text || ""; }).join("").trim();
    } catch (err) {}
  }
  logAi_(d, mode === "hint" ? "힌트" : "논증 피드백", q, text || ("오류 " + (r ? r.code : "")), used);
  if (!r || r.code !== 200) {
    if (r && r.code === 429) return json_({ ok: false, code: "busy", message: "AI 무료 사용량이 잠시 꽉 찼어요. 1분쯤 뒤에 다시 시도해 주세요." });
    return json_({ ok: false, code: "api", message: "AI 응답을 받지 못했어요. (오류 " + (r ? r.code : "-") + ")" });
  }
  if (!text) return json_({ ok: false, code: "blocked", message: "이 질문에는 답하기 어려워요. 수업 주제와 관련된 질문으로 바꿔 볼까요?" });
  return json_({ ok: true, text: text, model: used });
}

function logAi_(d, kind, q, a, model) {
  try {
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      tab_(AI_SHEET, AI_HEADERS, [8, 9]).appendRow([new Date(), clip_(d.ws, 120), clip_(d.cls, 4), clip_(d.num, 4), clip_(d.name, 20),
        kind, clip_(d.item, 300), q, clip_(a, 3000), model || ""]);
    } finally { lock.releaseLock(); }
  } catch (err) {}
}

/**
 * [선생님용 점검] 함수 목록에서 testGemini 를 골라 [실행]하세요.
 * 처음 실행하면 권한 승인 창이 뜹니다. 실행 로그에 연결 결과와 쓸 모델이 표시됩니다.
 */
function testGemini() {
  var cfg = aiConfig_();
  if (!cfg.key) { Logger.log("❌ 스크립트 속성 GEMINI_API_KEY 가 없습니다. [프로젝트 설정] → [스크립트 속성]을 확인하세요."); return; }
  Logger.log("키 확인: " + cfg.key.slice(0, 3) + "… (길이 " + cfg.key.length + "자)");
  var best = null;
  AI_MODELS.forEach(function (m) {
    if (best) return;
    var t0 = Date.now();
    var r = callGemini_({ key: cfg.key, model: m }, "한국어로 한 문장만 답하라.", "연결 테스트입니다. 인사해 주세요.");
    var sec = (Date.now() - t0) / 1000;
    if (r.code === 200) { best = m; Logger.log("  ✅ " + m + " — " + sec.toFixed(1) + "초"); }
    else Logger.log("  ❌ " + m + " — 오류 " + r.code + " " + r.body.slice(0, 160));
    Utilities.sleep(1200);
  });
  if (!best) { Logger.log("❌ 쓸 수 있는 모델이 없습니다. 401/403이면 키를 다시 넣고, 429면 1분 뒤 다시 실행하세요."); return; }
  PropertiesService.getScriptProperties().setProperty("GEMINI_MODEL", best);
  var demo = handleAi_({ ws: "연결 점검", dq: "물이 끓을 때 온도는 계속 올라갈까?", ctx: "끓는점에서 온도가 일정", question: "정답만 알려 줘", cls: "0", num: "0", name: "점검" });
  Logger.log("힌트 예시(정답을 말하지 않아야 함): " + demo.getContent());
  Logger.log("✅ 설정 완료: 모델 " + best + ". 워크시트를 새로고침하면 AI 힌트 도우미가 켜집니다.");
}


/* =====================================================================
 * 개인 확인 · 학습 레벨 · 피드백
 *   학생은 번호 + 확인번호로 자기 기록만 보고, 교사는 TEACHER_KEY로 반 전체를 봅니다.
 * ===================================================================== */
var ROSTER_SHEET = "명단";
var ROSTER_HEADERS = ["반", "번호", "이름", "확인번호", "재적", "학생ID(고치지 마세요)"];
var ROSTER_SIZE = 13; // 명단 탭을 처음 만들 때의 줄 수. 나중에 시트에서 줄을 더하면 됩니다.
var GROW_SHEET = "성장기록";
var GROW_HEADERS = ["시각", "기록ID", "구분", "차시", "워크시트", "반", "번호", "이름", "학생ID", "고른 답", "까닭", "도전 답", "확신", "레벨", "교사 피드백", "다음 과제", "근거"];

function handleLv_(d) {
  if (d.action === "lvMine" || d.action === "lvAnswer") {
    var who = lvStudent_(d);
    if (who.error) return json_({ ok: false, error: who.error, message: who.message });
    if (d.action === "lvAnswer") {
      var slug = lvSlug_(d.slug);
      if (!slug) return json_({ ok: false, error: "slug", message: "차시를 알 수 없어요." });
      if (!String(d.why || "").trim()) return json_({ ok: false, error: "empty", message: "까닭을 써 주세요." });
      lvAppend_([[new Date(), lvId_(d.id), d.retry ? "다시 답" : "답", slug, clip_(d.ws, 120), who.cls, who.num, who.name, who.sid,
        lvText_(d.pick, 200), lvText_(d.why, 2000), lvText_(d.up, 2000), lvText_(d.conf, 20), "", "", "", "온라인"]]);
    }
    return json_({ ok: true, name: who.name, rows: lvRows_(who.sid) });
  }
  if (d.action === "lvDash" || d.action === "lvJudge") {
    var key = (PropertiesService.getScriptProperties().getProperty("TEACHER_KEY") || "").trim();
    if (!key) return json_({ ok: false, error: "no_key", message: "스크립트 속성에 TEACHER_KEY가 아직 없어요." });
    if (String(d.key || "").trim() !== key) { Utilities.sleep(800); return json_({ ok: false, error: "bad_key", message: "교사 키가 맞지 않아요." }); }
    var list = lvRoster_(true);
    if (d.action === "lvJudge") {
      var s = list.filter(function (x) { return x.sid && x.sid === String(d.sid || ""); })[0];
      var sl = lvSlug_(d.slug), lv = Number(d.level);
      if (!s || !sl || !(lv >= 1 && lv <= 4)) return json_({ ok: false, error: "bad", message: "학생, 차시, 레벨을 확인해 주세요." });
      lvAppend_([[new Date(), lvId_(d.id), "판정", sl, clip_(d.ws, 120), s.cls, s.num, s.name, s.sid, "", "", "", "", lv,
        lvText_(d.fb, 1000), lvText_(d.next, 1000), lvText_(d.basis, 20)]]);
    }
    return json_({ ok: true, grade: GRADE, rows: lvRows_(""),
      roster: list.filter(function (x) { return x.sid && x.on; }).map(function (x) { return { sid: x.sid, cls: x.cls, num: x.num, name: x.name }; }) });
  }
  return json_({ ok: false, error: "action" });
}

// 편집기에서 직접 실행: '명단' 탭을 만들고, 이름이 적힌 줄에 확인번호와 학생ID를 채웁니다.
function makeRoster() {
  var n = lvRoster_(true).filter(function (x) { return x.name; }).length;
  console.log(n ? "✅ 이름이 적힌 " + n + "명의 확인번호가 준비되었습니다. '명단' 탭에서 확인하세요."
    : "✅ '명단' 탭이 준비되었습니다. 이름을 적고 makeRoster 를 한 번 더 실행하세요.");
}

// 명단 읽기. fix=true 이면 탭을 만들고, 이름이 있는 줄의 빈 확인번호·학생ID를 채웁니다.
function lvRoster_(fix) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(ROSTER_SHEET);
  if (!sh && !fix) return [];
  var lock = fix ? LockService.getScriptLock() : null;
  if (lock) lock.waitLock(20000);
  try {
    if (!sh) {
      sh = ss.getSheetByName(ROSTER_SHEET) || tab_(ROSTER_SHEET, ROSTER_HEADERS, []);
      if (sh.getLastRow() < 2) {
        var blank = [];
        for (var i = 1; i <= ROSTER_SIZE; i++) blank.push([1, i, "", "", "O", ""]);
        sh.getRange(2, 1, blank.length, ROSTER_HEADERS.length).setValues(blank);
      }
    }
    if (sh.getLastRow() < 2) return [];
    var rg = sh.getRange(2, 1, sh.getLastRow() - 1, ROSTER_HEADERS.length), v = rg.getValues(), used = {};
    v.forEach(function (r) { if (r[3] !== "") used[String(r[3])] = 1; });
    v.forEach(function (r, i) {
      if (!fix || !String(r[2]).trim()) return;
      if (r[3] === "") {
        var pin; do { pin = String(1000 + Math.floor(Math.random() * 9000)); } while (used[pin]);
        used[pin] = 1; r[3] = pin; sh.getRange(i + 2, 4).setValue(pin);
      }
      if (r[5] === "") { r[5] = "s" + Utilities.getUuid().replace(/-/g, "").slice(0, 10); sh.getRange(i + 2, 6).setValue(r[5]); }
    });
    return v.map(function (r) {
      return { cls: String(r[0]), num: String(r[1]), name: String(r[2]).trim(), pin: String(r[3]).trim(), on: !/^x$/i.test(String(r[4]).trim()), sid: String(r[5]).trim() };
    });
  } finally { if (lock) lock.releaseLock(); }
}

// 번호와 확인번호가 모두 맞는 학생 한 명. 다섯 번 틀리면 10분 동안 잠급니다.
function lvStudent_(d) {
  var num = String(d.num || "").replace(/[^0-9]/g, "").slice(0, 3), pin = String(d.pin || "").trim();
  var cache = CacheService.getScriptCache(), ck = "lvfail:" + num, fail = Number(cache.get(ck) || 0);
  if (fail >= 5) return { error: "locked", message: "여러 번 틀려 잠시 잠겼어요. 10분 뒤에 다시 하거나 선생님께 말씀드려요." };
  var s = num && pin ? lvRoster_(false).filter(function (x) { return x.on && x.sid && x.name && x.pin && x.num === String(Number(num)) && x.pin === pin; })[0] : null;
  if (!s) { cache.put(ck, String(fail + 1), 600); Utilities.sleep(500); return { error: "pin", message: "번호나 확인번호가 맞지 않아요." }; }
  cache.remove(ck);
  return s;
}

function lvRows_(sid) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(GROW_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, GROW_HEADERS.length).getValues().filter(function (r) {
    return r[8] !== "" && (!sid || String(r[8]) === sid);
  }).map(function (r) {
    return { t: r[0] instanceof Date ? r[0].getTime() : Number(r[0]) || 0, kind: String(r[2]), slug: String(r[3]), sid: sid ? "" : String(r[8]),
      pick: String(r[9]), why: String(r[10]), up: String(r[11]), conf: String(r[12]), level: Number(r[13]) || 0, fb: String(r[14]), next: String(r[15]), basis: String(r[16]) };
  });
}

// 같은 기록ID가 이미 있으면 다시 쓰지 않습니다(다시 보내기를 눌러도 한 줄만 남게).
function lvAppend_(rows) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = tab_(GROW_SHEET, GROW_HEADERS, [11, 12, 15, 16]), last = sh.getLastRow(), from = Math.max(2, last - 299);
    var ids = last >= 2 ? sh.getRange(from, 2, last - from + 1, 1).getValues().map(function (r) { return String(r[0]); }) : [];
    rows = rows.filter(function (r) { return ids.indexOf(String(r[1])) < 0; });
    if (rows.length) sh.getRange(last + 1, 1, rows.length, GROW_HEADERS.length).setValues(rows);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
}

function lvSlug_(v) { v = String(v || ""); return /^[a-z]+\d-\d+\/[\w-]{1,60}$/.test(v) ? v : ""; }
function lvId_(v) { v = String(v || "").replace(/[^\w-]/g, "").slice(0, 40); return v || Utilities.getUuid(); }
// = 이나 + 로 시작하는 답이 시트에서 수식으로 바뀌지 않게 합니다.
function lvText_(v, n) { v = clip_(v, n); return /^[=+\-@]/.test(v) ? "'" + v : v; }


/* =====================================================================
 * 중간저장 · 이어하기
 *   번호 + 확인번호로 들어오면 6시간짜리 임시 표(token)를 주고, 그 표로 자기 워크시트만 저장하고 불러옵니다.
 * ===================================================================== */
var SAVE_SHEET = "중간저장";
var SAVE_CHUNKS = 8, SAVE_CHUNK = 45000; // 한 칸에 5만 자까지만 들어가므로 나누어 담음
var SAVE_HEADERS = ["저장 시각", "학생ID", "차시", "워크시트", "반", "번호", "이름", "버전", "내용(고치지 마세요)"];

function handleSv_(d) {
  var cache = CacheService.getScriptCache(), slug = lvSlug_(d.slug), who;
  if (!slug) return json_({ ok: false, error: "slug", message: "워크시트를 알 수 없어요." });
  if (d.action === "svLogin") {
    who = lvStudent_(d);
    if (who.error) return json_({ ok: false, error: who.error, message: who.message });
    var token = Utilities.getUuid();
    cache.put("sv:" + token, who.sid, 21600);
    return json_({ ok: true, token: token, cls: who.cls, num: who.num, name: who.name, saved: svRead_(who.sid, slug) });
  }
  var sid = /^[\w-]{20,60}$/.test(String(d.token || "")) ? cache.get("sv:" + d.token) : "";
  who = sid ? lvRoster_(false).filter(function (x) { return x.sid === sid && x.on; })[0] : null;
  if (!who) return json_({ ok: false, error: "login", message: "연결한 지 오래되었어요. 확인번호를 다시 넣어 주세요." });
  if (d.action === "svLoad") return json_({ ok: true, saved: svRead_(sid, slug) });
  if (d.action === "svSave") {
    var data = String(d.data || ""), ver = Number(d.ver);
    if (!data || !(ver > 0)) return json_({ ok: false, error: "empty", message: "저장할 내용이 없어요." });
    if (data.length > SAVE_CHUNKS * SAVE_CHUNK) return json_({ ok: false, error: "big", message: "그림이 너무 커서 저장하지 못했어요. 그림을 줄여 주세요." });
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var sh = tab_(SAVE_SHEET, SAVE_HEADERS, []), row = svFind_(sh, sid, slug);
      var old = row ? Number(sh.getRange(row, 8).getValues()[0][0]) : 0;
      // 다른 기기에서 먼저 저장한 내용을 말없이 덮어쓰지 않음
      if (old && old !== ver && old !== Number(d.base) && !d.force) return json_({ ok: false, error: "conflict", ver: old, message: "다른 기기에서 저장한 내용이 있어요." });
      var line = [new Date(), sid, slug, clip_(d.ws, 120), who.cls, who.num, who.name, ver];
      // 조각 앞의 | 는 시트가 숫자나 수식으로 바꾸지 못하게 하는 표시
      for (var i = 0; i < SAVE_CHUNKS; i++) { var part = data.substr(i * SAVE_CHUNK, SAVE_CHUNK); line.push(part ? "|" + part : ""); }
      sh.getRange(row || sh.getLastRow() + 1, 1, 1, line.length).setValues([line]);
      SpreadsheetApp.flush();
    } finally { lock.releaseLock(); }
    return json_({ ok: true, ver: ver });
  }
  return json_({ ok: false, error: "action" });
}
function svFind_(sh, sid, slug) {
  if (sh.getLastRow() < 2) return 0;
  var v = sh.getRange(2, 2, sh.getLastRow() - 1, 2).getValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]) === sid && String(v[i][1]) === slug) return i + 2;
  return 0;
}
function svRead_(sid, slug) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SAVE_SHEET), row = sh ? svFind_(sh, sid, slug) : 0;
  if (!row) return null;
  var r = sh.getRange(row, 1, 1, 8 + SAVE_CHUNKS).getValues()[0];
  return { ver: Number(r[7]), data: r.slice(8).map(function (c) { return String(c).slice(1); }).join("") };
}
