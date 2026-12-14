(() => {
  "use strict";

  const STORAGE_VERSION = "v4";
  const EXAM3_STORAGE_VERSION = "v6";
  const STORAGE_VERSION_KEY = "nlhdh_storage_version";
  const EXAM3_VERSION_KEY = "nlhdh_exam3_version";
  const STORE_KEYS = {
    exam1: "nlhdh_v4_exam1",
    exam2: "nlhdh_v4_exam2",
    exam3: "nlhdh_v6_exam3",
    exam4: "nlhdh_v8_exam4",
    studyExam1: "nlhdh_v4_study_exam1",
    studyMoodle: "nlhdh_v4_study_moodle",
    studySlides: "nlhdh_v4_study_slides",
    studyPdf: "nlhdh_v6_study_pdf",
    studyAi: "nlhdh_v9_study_ai",
  };

  const OPTIONS = ["A", "B", "C", "D"];
  const DEFAULT_DURATION_SEC = 45 * 60; // 45:00
  const WARNING_THRESHOLD_SEC = 5 * 60;
  const EXAM3_TARGET_COUNT = 40;
  const PDF_PAGE_SIZE = 20;
  const PDF_CHAPTERS = [
    "Đồng bộ hóa",
    "Quản lý bộ nhớ",
    "Vào/Ra & Đĩa",
    "Hệ thống File",
    "Đầu Ch2 (Tiến trình & CPU)",
    "Ch1 & Khác",
  ];
  const CORE_CHAPTERS = [
    "Đồng bộ hóa",
    "Quản lý bộ nhớ",
    "Vào/Ra & Đĩa",
    "Hệ thống File",
  ];
  const EXAM3_QUOTA_FINAL = {
    "Ch1 & Khác": 0,
    "Đầu Ch2 (Tiến trình & CPU)": 4,
    "Đồng bộ hóa": 8,
    "Quản lý bộ nhớ": 10,
    "Vào/Ra & Đĩa": 10,
    "Hệ thống File": 8,
  };
  const EXAM3_QUOTA_ALL = {
    "Ch1 & Khác": 4,
    "Đầu Ch2 (Tiến trình & CPU)": 6,
    "Đồng bộ hóa": 7,
    "Quản lý bộ nhớ": 8,
    "Vào/Ra & Đĩa": 8,
    "Hệ thống File": 7,
  };

  const EXAM4_QUOTA_FINAL = {
    "Đầu Ch2 (Tiến trình & CPU)": 4,
    "Đồng bộ hóa": 8,
    "Quản lý bộ nhớ": 10,
    "Vào/Ra & Đĩa": 10,
    "Hệ thống File": 8,
  };
  // [genCount, aiCount, pdfCount] theo đúng tỷ trọng {4, 8, 10, 10, 8} = 40 câu
  const EXAM4_SPLITS = {
    hybrid: {
      "Đầu Ch2 (Tiến trình & CPU)": [2, 2, 0],
      "Đồng bộ hóa": [4, 4, 0],
      "Quản lý bộ nhớ": [5, 5, 0],
      "Vào/Ra & Đĩa": [5, 5, 0],
      "Hệ thống File": [4, 4, 0],
    },
    calc: {
      "Đầu Ch2 (Tiến trình & CPU)": [4, 0, 0],
      "Đồng bộ hóa": [8, 0, 0],
      "Quản lý bộ nhớ": [10, 0, 0],
      "Vào/Ra & Đĩa": [10, 0, 0],
      "Hệ thống File": [8, 0, 0],
    },
    all: {
      "Đầu Ch2 (Tiến trình & CPU)": [1, 1, 2],
      "Đồng bộ hóa": [3, 2, 3],
      "Quản lý bộ nhớ": [3, 3, 4],
      "Vào/Ra & Đĩa": [3, 3, 4],
      "Hệ thống File": [3, 2, 3],
    },
  };

  const URLS = {
    exam1Manifest: "./assets/manifest.json",
    exam1Answers: "./assets/answers.json",
    exam2Moodle: "./assets/exam_moodle.json",
    studySlides: "./assets/study_slides.json",
    pdfBank: "./assets/pdf_bank.json",
    aiBank: "./assets/ai_bank.json",
  };

  // ===== DOM REFS =====
  const el = {
    landingView: document.getElementById("landingView"),
    badgeLandingExam1: document.getElementById("badgeLandingExam1"),
    badgeLandingExam2: document.getElementById("badgeLandingExam2"),
    badgeLandingExam3: document.getElementById("badgeLandingExam3"),
    badgeLandingExam4: document.getElementById("badgeLandingExam4"),
    subLandingExam4: document.getElementById("subLandingExam4"),
    badgeLandingPdf: document.getElementById("badgeLandingPdf"),
    badgeLandingAi: document.getElementById("badgeLandingAi"),

    appTopbar: document.getElementById("appTopbar"),
    btnGoHome: document.getElementById("btnGoHome"),
    btnAppModeExam: document.getElementById("btnAppModeExam"),
    btnAppModeStudy: document.getElementById("btnAppModeStudy"),

    examSubbar: document.getElementById("examSubbar"),
    studySubbar: document.getElementById("studySubbar"),
    btnSelectExam1: document.getElementById("btnSelectExam1"),
    btnSelectExam2: document.getElementById("btnSelectExam2"),
    btnSelectExam3: document.getElementById("btnSelectExam3"),
    btnSelectExam4: document.getElementById("btnSelectExam4"),
    imgViewSwitch: document.getElementById("imgViewSwitch"),
    btnModeScroll: document.getElementById("btnModeScroll"),
    btnModeSingle: document.getElementById("btnModeSingle"),

    btnSelectStudyExam1: document.getElementById("btnSelectStudyExam1"),
    btnSelectStudyMoodle: document.getElementById("btnSelectStudyMoodle"),
    btnSelectStudySlides: document.getElementById("btnSelectStudySlides"),
    btnSelectStudyPdf: document.getElementById("btnSelectStudyPdf"),
    btnSelectStudyAi: document.getElementById("btnSelectStudyAi"),
    tabCountPdf: document.getElementById("tabCountPdf"),
    tabCountAi: document.getElementById("tabCountAi"),
    studyViewSwitch: document.getElementById("studyViewSwitch"),
    btnStudyViewList: document.getElementById("btnStudyViewList"),
    btnStudyViewCard: document.getElementById("btnStudyViewCard"),

    examWorkspace: document.getElementById("examWorkspace"),
    examLoadingState: document.getElementById("examLoadingState"),
    examErrorState: document.getElementById("examErrorState"),
    examErrorMessage: document.getElementById("examErrorMessage"),
    btnRetryExam: document.getElementById("btnRetryExam"),
    exam1Pane: document.getElementById("exam1Pane"),
    exam2Pane: document.getElementById("exam2Pane"),
    exam3Pane: document.getElementById("exam3Pane"),
    exam3Toolbar: document.getElementById("exam3Toolbar"),
    chkExam3InScope: document.getElementById("chkExam3InScope"),
    exam3PoolNote: document.getElementById("exam3PoolNote"),
    btnRegenerateExam3: document.getElementById("btnRegenerateExam3"),
    exam3Notice: document.getElementById("exam3Notice"),
    exam3QuestionList: document.getElementById("exam3QuestionList"),
    exam4Pane: document.getElementById("exam4Pane"),
    exam4Toolbar: document.getElementById("exam4Toolbar"),
    btnExam4ModeHybrid: document.getElementById("btnExam4ModeHybrid"),
    btnExam4ModeCalc: document.getElementById("btnExam4ModeCalc"),
    btnExam4ModeAll: document.getElementById("btnExam4ModeAll"),
    btnRegenerateExam4: document.getElementById("btnRegenerateExam4"),
    exam4QuotaBar: document.getElementById("exam4QuotaBar"),
    exam4QuestionList: document.getElementById("exam4QuestionList"),

    singleToolbar: document.getElementById("singleToolbar"),
    btnPrevImg: document.getElementById("btnPrevImg"),
    btnNextImg: document.getElementById("btnNextImg"),
    pageSelect: document.getElementById("pageSelect"),
    singleCounter: document.getElementById("singleCounter"),
    scrollContainer: document.getElementById("scrollContainer"),
    singleContainer: document.getElementById("singleContainer"),
    singleImage: document.getElementById("singleImage"),
    singleImageLabel: document.getElementById("singleImageLabel"),
    btnSingleZoom: document.getElementById("btnSingleZoom"),

    drawerBackdrop: document.getElementById("drawerBackdrop"),
    sheetPane: document.getElementById("sheetPane"),
    mobileSheetTitle: document.getElementById("mobileSheetTitle"),
    btnOpenDrawer: document.getElementById("btnOpenDrawer"),
    btnCloseDrawer: document.getElementById("btnCloseDrawer"),
    fabLabel: document.getElementById("fabLabel"),
    fabProgress: document.getElementById("fabProgress"),
    fabTimer: document.getElementById("fabTimer"),

    timerBox: document.getElementById("timerBox"),
    timerDisplay: document.getElementById("timerDisplay"),
    timerStatus: document.getElementById("timerStatus"),
    btnTimerToggle: document.getElementById("btnTimerToggle"),
    btnTimerReset: document.getElementById("btnTimerReset"),

    resultSummary: document.getElementById("resultSummary"),
    scoreFraction: document.getElementById("scoreFraction"),
    scoreTen: document.getElementById("scoreTen"),
    resultTimeSpent: document.getElementById("resultTimeSpent"),
    resultScopeBar: document.getElementById("resultScopeBar"),
    scoreInScope: document.getElementById("scoreInScope"),
    chapterStatsBox: document.getElementById("chapterStatsBox"),
    statCorrect: document.getElementById("statCorrect"),
    statWrong: document.getElementById("statWrong"),
    statUnanswered: document.getElementById("statUnanswered"),
    btnToggleAllExp: document.getElementById("btnToggleAllExp"),
    btnOpenReviewModal: document.getElementById("btnOpenReviewModal"),

    progressTitle: document.getElementById("progressTitle"),
    progressCount: document.getElementById("progressCount"),
    progressFill: document.getElementById("progressFill"),
    filterBar: document.getElementById("filterBar"),
    sheetLegend: document.getElementById("sheetLegend"),
    answerList: document.getElementById("answerList"),
    btnSubmitExam: document.getElementById("btnSubmitExam"),
    btnCopyAnswers: document.getElementById("btnCopyAnswers"),
    btnResetAll: document.getElementById("btnResetAll"),

    // Study Exam 1 (Images)
    studyExam1Workspace: document.getElementById("studyExam1Workspace"),
    btnStudyImgScroll: document.getElementById("btnStudyImgScroll"),
    btnStudyImgSingle: document.getElementById("btnStudyImgSingle"),
    studySingleToolbar: document.getElementById("studySingleToolbar"),
    btnStudyPrevImg: document.getElementById("btnStudyPrevImg"),
    btnStudyNextImg: document.getElementById("btnStudyNextImg"),
    studyPageSelect: document.getElementById("studyPageSelect"),
    studySingleCounter: document.getElementById("studySingleCounter"),
    studyScrollGallery: document.getElementById("studyScrollGallery"),
    studySingleViewer: document.getElementById("studySingleViewer"),
    studySingleImgLabel: document.getElementById("studySingleImgLabel"),
    btnStudySingleZoom: document.getElementById("btnStudySingleZoom"),
    studySingleImg: document.getElementById("studySingleImg"),
    studyExam1Stats: document.getElementById("studyExam1Stats"),
    btnStudyExam1RevealAll: document.getElementById("btnStudyExam1RevealAll"),
    btnStudyExam1Reset: document.getElementById("btnStudyExam1Reset"),
    studyExam1AnswerList: document.getElementById("studyExam1AnswerList"),

    // Study Text (Slides / Moodle / PDF)
    studyWorkspace: document.getElementById("studyWorkspace"),
    studyDeckTitle: document.getElementById("studyDeckTitle"),
    studyDeckSub: document.getElementById("studyDeckSub"),
    btnStudyRevealPage: document.getElementById("btnStudyRevealPage"),
    btnStudyShuffle: document.getElementById("btnStudyShuffle"),
    btnStudyReset: document.getElementById("btnStudyReset"),
    studyProgressText: document.getElementById("studyProgressText"),
    studyAccuracyText: document.getElementById("studyAccuracyText"),
    studyProgressFill: document.getElementById("studyProgressFill"),
    studyStatCorrect: document.getElementById("studyStatCorrect"),
    studyStatWrong: document.getElementById("studyStatWrong"),
    studyStatPending: document.getElementById("studyStatPending"),
    aiStudyControls: document.getElementById("aiStudyControls"),
    btnAiSubTheory: document.getElementById("btnAiSubTheory"),
    btnAiSubCalc: document.getElementById("btnAiSubCalc"),
    aiCalcBar: document.getElementById("aiCalcBar"),
    aiCalcChapterSelect: document.getElementById("aiCalcChapterSelect"),
    aiCalcCountSelect: document.getElementById("aiCalcCountSelect"),
    btnAiCalcGenerate: document.getElementById("btnAiCalcGenerate"),
    pdfControlsBox: document.getElementById("pdfControlsBox"),
    pdfSearchInput: document.getElementById("pdfSearchInput"),
    pdfMatchCount: document.getElementById("pdfMatchCount"),
    pdfChapterFilters: document.getElementById("pdfChapterFilters"),
    standardStudyFilters: document.getElementById("standardStudyFilters"),
    studyStatusFilters: document.getElementById("studyStatusFilters"),
    studyTopicSelect: document.getElementById("studyTopicSelect"),
    studyLoadingState: document.getElementById("studyLoadingState"),
    studyErrorState: document.getElementById("studyErrorState"),
    studyErrorMessage: document.getElementById("studyErrorMessage"),
    btnRetryStudy: document.getElementById("btnRetryStudy"),
    pdfPaginationTop: document.getElementById("pdfPaginationTop"),
    btnPdfPrevTop: document.getElementById("btnPdfPrevTop"),
    pdfPageInfoTop: document.getElementById("pdfPageInfoTop"),
    btnPdfNextTop: document.getElementById("btnPdfNextTop"),
    pdfPaginationBottom: document.getElementById("pdfPaginationBottom"),
    btnPdfPrevBottom: document.getElementById("btnPdfPrevBottom"),
    pdfPageInfoBottom: document.getElementById("pdfPageInfoBottom"),
    btnPdfNextBottom: document.getElementById("btnPdfNextBottom"),
    studyCardToolbar: document.getElementById("studyCardToolbar"),
    btnStudyPrev: document.getElementById("btnStudyPrev"),
    studyCardCounter: document.getElementById("studyCardCounter"),
    btnStudyNext: document.getElementById("btnStudyNext"),
    studyQuestionList: document.getElementById("studyQuestionList"),

    btnScrollTop: document.getElementById("btnScrollTop"),

    lightbox: document.getElementById("lightbox"),
    lightboxTitle: document.getElementById("lightboxTitle"),
    lightboxStage: document.getElementById("lightboxStage"),
    lightboxImage: document.getElementById("lightboxImage"),
    btnLbPrev: document.getElementById("btnLbPrev"),
    btnLbNext: document.getElementById("btnLbNext"),
    btnLbZoomOut: document.getElementById("btnLbZoomOut"),
    btnLbZoomIn: document.getElementById("btnLbZoomIn"),
    btnLbReset: document.getElementById("btnLbReset"),
    btnLbClose: document.getElementById("btnLbClose"),
    lbZoomLevel: document.getElementById("lbZoomLevel"),

    reviewModal: document.getElementById("reviewModal"),
    reviewModalSub: document.getElementById("reviewModalSub"),
    reviewModalFilters: document.getElementById("reviewModalFilters"),
    reviewModalBody: document.getElementById("reviewModalBody"),
    btnCloseReviewModal: document.getElementById("btnCloseReviewModal"),

    toast: document.getElementById("toast"),
  };

  // ===== DATA CACHE =====
  const cache = {
    exam1Images: [],
    exam1Key: null,
    exam2Questions: [],
    studySlides: [],
    pdfBank: [],
    pdfLoaded: false,
    pdfError: null,
    aiBank: [],
    aiLoaded: false,
    aiError: null,
  };

  // ===== RUNTIME ROUTER STATE =====
  let currentView = "landing"; // "landing" | "app"
  let appMode = "exam"; // "exam" | "study"
  let activeExamId = "exam1"; // "exam1" | "exam2" | "exam3"
  let activeStudyDeck = "slides"; // "exam1" | "moodle" | "slides" | "pdf"
  let studyViewMode = "list"; // "list" | "card"

  let timerIntervalId = null;
  let toastTimeoutId = null;
  let lightboxIndex = 0;
  let lightboxZoom = 100;
  let reviewModalFilter = "all";

  // ===== INDEPENDENT LOCALSTORAGE (nlhdh_v4_...) =====
  function purgeLegacyStorageIfNeeded() {
    try {
      if (localStorage.getItem(STORAGE_VERSION_KEY) !== STORAGE_VERSION) {
        const toDelete = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("nlhdh_")) toDelete.push(k);
        }
        toDelete.forEach((k) => localStorage.removeItem(k));
        localStorage.setItem(STORAGE_VERSION_KEY, STORAGE_VERSION);
      }
      // Nâng riêng Đề 3 & Ngân hàng PDF lên v6 để xóa cache ID cũ đã lọc bỏ (giữ nguyên Đề 1, Đề 2, Slide)
      if (localStorage.getItem(EXAM3_VERSION_KEY) !== EXAM3_STORAGE_VERSION) {
        localStorage.removeItem("nlhdh_v4_exam3");
        localStorage.removeItem("nlhdh_v5_exam3");
        localStorage.removeItem("nlhdh_v4_study_pdf");
        localStorage.removeItem(STORE_KEYS.exam3);
        localStorage.removeItem(STORE_KEYS.studyPdf);
        localStorage.setItem(EXAM3_VERSION_KEY, EXAM3_STORAGE_VERSION);
      }
    } catch {
      // ignore
    }
  }

  function sanitizeAnswersMap(rawMap) {
    const clean = {};
    if (!rawMap || typeof rawMap !== "object") return clean;
    for (const [k, val] of Object.entries(rawMap)) {
      if (Array.isArray(val)) {
        const valid = val.filter((opt) => OPTIONS.includes(opt));
        if (valid.length > 0) clean[k] = valid;
      }
    }
    return clean;
  }

  function createDefaultExamState(examId) {
    const base = {
      answers: {},
      multiMode: {},
      multiDefaultsApplied: false,
      flags: {},
      expandedExp: {},
      submitted: false,
      elapsedSeconds: 0,
      filter: "all",
      viewMode: "scroll",
      currentImageIndex: 0,
      remainingSeconds: DEFAULT_DURATION_SEC,
      timerStarted: false,
      timerRunning: false,
    };
    if (examId === "exam3") {
      base.inScopeOnly = true;
      base.questionIds = []; // lưu cố định danh sách ID để F5 không đổi đề
    }
    if (examId === "exam4") {
      base.exam4Mode = "hybrid"; // "hybrid" | "calc" | "all"
      base.questions = []; // lưu toàn bộ 40 câu đã sinh để F5 không đổi đề
    }
    return base;
  }

  function createDefaultStudyState(deckId) {
    const base = {
      selected: {},
      checked: {},
      revealed: {},
      order: [],
      statusFilter: "all",
      topicFilter: "all",
      cardIndex: 0,
    };
    if (deckId === "exam1") {
      base.imgMode = "scroll";
      base.imgIndex = 0;
      base.multiMode = {};
    }
    if (deckId === "pdf") {
      base.chapterFilter = "all";
      base.searchQuery = "";
      base.page = 1;
    }
    if (deckId === "ai") {
      base.subMode = "theory"; // "theory" | "calc"
      base.calcChapter = "all";
      base.calcCount = 10;
      base.calcQuestions = [];
      base.calcSelected = {};
      base.calcChecked = {};
      base.calcRevealed = {};
    }
    return base;
  }

  function readStore(key, fallbackFactory) {
    const fallback = fallbackFactory();
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return fallback;
      const merged = { ...fallback, ...parsed };
      if ("answers" in merged) merged.answers = sanitizeAnswersMap(parsed.answers);
      if ("selected" in merged) merged.selected = sanitizeAnswersMap(parsed.selected);
      if ("multiMode" in merged) merged.multiMode = parsed.multiMode && typeof parsed.multiMode === "object" ? parsed.multiMode : {};
      if ("flags" in merged) merged.flags = parsed.flags && typeof parsed.flags === "object" ? parsed.flags : {};
      if ("expandedExp" in merged) merged.expandedExp = parsed.expandedExp && typeof parsed.expandedExp === "object" ? parsed.expandedExp : {};
      if ("checked" in merged) merged.checked = parsed.checked && typeof parsed.checked === "object" ? parsed.checked : {};
      if ("revealed" in merged) merged.revealed = parsed.revealed && typeof parsed.revealed === "object" ? parsed.revealed : {};
      if ("timerRunning" in merged) merged.timerRunning = false; // Luôn chờ/tạm dừng khi mở trang
      if ("remainingSeconds" in merged) {
        const rs = Number(parsed.remainingSeconds);
        merged.remainingSeconds = Number.isFinite(rs)
          ? Math.max(0, Math.min(DEFAULT_DURATION_SEC, Math.floor(rs)))
          : DEFAULT_DURATION_SEC;
        merged.timerStarted = Boolean(parsed.timerStarted && merged.remainingSeconds < DEFAULT_DURATION_SEC);
      }
      if ("questionIds" in merged && !Array.isArray(parsed.questionIds)) {
        merged.questionIds = [];
      }
      if ("questions" in merged && !Array.isArray(parsed.questions)) {
        merged.questions = [];
      }
      if ("calcQuestions" in merged && !Array.isArray(parsed.calcQuestions)) {
        merged.calcQuestions = [];
      }
      if ("calcSelected" in merged) merged.calcSelected = sanitizeAnswersMap(parsed.calcSelected);
      if ("calcChecked" in merged) merged.calcChecked = parsed.calcChecked && typeof parsed.calcChecked === "object" ? parsed.calcChecked : {};
      if ("calcRevealed" in merged) merged.calcRevealed = parsed.calcRevealed && typeof parsed.calcRevealed === "object" ? parsed.calcRevealed : {};
      return merged;
    } catch {
      return fallback;
    }
  }

  function writeStore(key, data) {
    try {
      localStorage.setItem(STORAGE_VERSION_KEY, STORAGE_VERSION);
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      // ignore
    }
  }

  purgeLegacyStorageIfNeeded();

  const stores = {
    exams: {
      exam1: readStore(STORE_KEYS.exam1, () => createDefaultExamState("exam1")),
      exam2: readStore(STORE_KEYS.exam2, () => createDefaultExamState("exam2")),
      exam3: readStore(STORE_KEYS.exam3, () => createDefaultExamState("exam3")),
      exam4: readStore(STORE_KEYS.exam4, () => createDefaultExamState("exam4")),
    },
    study: {
      exam1: readStore(STORE_KEYS.studyExam1, () => createDefaultStudyState("exam1")),
      moodle: readStore(STORE_KEYS.studyMoodle, () => createDefaultStudyState("moodle")),
      slides: readStore(STORE_KEYS.studySlides, () => createDefaultStudyState("slides")),
      pdf: readStore(STORE_KEYS.studyPdf, () => createDefaultStudyState("pdf")),
      ai: readStore(STORE_KEYS.studyAi, () => createDefaultStudyState("ai")),
    },
  };

  function saveExam(examId) {
    if (examId === "exam3") {
      try {
        localStorage.setItem(EXAM3_VERSION_KEY, EXAM3_STORAGE_VERSION);
      } catch {
        // ignore
      }
    }
    writeStore(STORE_KEYS[examId], stores.exams[examId]);
  }

  function saveStudy(deckId) {
    const map = {
      exam1: STORE_KEYS.studyExam1,
      moodle: STORE_KEYS.studyMoodle,
      slides: STORE_KEYS.studySlides,
      pdf: STORE_KEYS.studyPdf,
      ai: STORE_KEYS.studyAi,
    };
    writeStore(map[deckId], stores.study[deckId]);
  }

  // ===== UTILITIES =====
  function fisherYates(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function formatTime(sec) {
    const c = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(c / 60)).padStart(2, "0")}:${String(c % 60).padStart(2, "0")}`;
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimeoutId);
    toastTimeoutId = setTimeout(() => {
      el.toast.hidden = true;
    }, 2800);
  }

  function normalizeOptionList(arr) {
    if (!Array.isArray(arr)) return [];
    const seen = new Set();
    arr.forEach((raw) => {
      const opt = String(raw).trim().toUpperCase();
      if (OPTIONS.includes(opt)) seen.add(opt);
    });
    return Array.from(seen).sort((a, b) => OPTIONS.indexOf(a) - OPTIONS.indexOf(b));
  }

  function getSelected(map, key) {
    const ans = map ? map[String(key)] : null;
    return normalizeOptionList(ans);
  }

  function countAnswered(map, total) {
    let count = 0;
    for (let q = 1; q <= total; q++) {
      if (getSelected(map, q).length > 0) count++;
    }
    return count;
  }

  function countFlagged(flags, total) {
    let count = 0;
    for (let q = 1; q <= total; q++) {
      if (flags && flags[String(q)]) count++;
    }
    return count;
  }

  function isAnyOptionAccepted(key) {
    const corr = key ? normalizeOptionList(key.correct) : [];
    return Boolean(key && !key.multi && corr.length > 1);
  }

  function formatCorrectLabel(key) {
    if (!key || !Array.isArray(key.correct)) return "-";
    const corr = normalizeOptionList(key.correct);
    if (isAnyOptionAccepted(key)) {
      return `${corr.join(" / ")} (Bất kỳ - Lỗi đề gốc)`;
    }
    return corr.join(", ");
  }

  function evaluateAnswer(selected, key) {
    const userAns = normalizeOptionList(selected);
    if (!key) return userAns.length > 0 ? "answered" : "unanswered";
    if (userAns.length === 0) return "unanswered";

    const correctArr = normalizeOptionList(key.correct);
    if (correctArr.length === 0) return "wrong";

    if (key.multi) {
      return userAns.length === correctArr.length && userAns.every((x) => correctArr.includes(x))
        ? "correct"
        : "wrong";
    }
    return userAns.length === 1 && correctArr.includes(userAns[0]) ? "correct" : "wrong";
  }

  function buildDataTableElement(tableData) {
    const wrap = document.createElement("div");
    wrap.className = "q-table-wrap";
    const table = document.createElement("table");
    table.className = "q-table";

    const thead = document.createElement("thead");
    const trh = document.createElement("tr");
    tableData.headers.forEach((h) => {
      const th = document.createElement("th");
      th.textContent = h;
      trh.appendChild(th);
    });
    thead.appendChild(trh);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    tableData.rows.forEach((r) => {
      const tr = document.createElement("tr");
      r.forEach((cell) => {
        const td = document.createElement("td");
        td.textContent = cell;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    return wrap;
  }

  // ===== EXAM 3 RANDOM GENERATION (QUOTA-BASED FISHER-YATES) =====
  function getExam3Pool(finalModeOnly) {
    if (!Array.isArray(cache.pdfBank) || cache.pdfBank.length === 0) return [];
    // Khi "Đề chuẩn cuối kỳ" BẬT: bỏ "Ch1 & Khác", giữ 4 cụm trọng tâm + Đầu Ch2
    return finalModeOnly
      ? cache.pdfBank.filter((q) => q.chapter !== "Ch1 & Khác")
      : cache.pdfBank.slice();
  }

  function pickQuotaRandomIds(finalModeOnly, targetCount) {
    const pool = getExam3Pool(finalModeOnly);
    const limit = Math.min(targetCount, pool.length);
    if (limit === 0) return [];

    const quotaMap = finalModeOnly ? EXAM3_QUOTA_FINAL : EXAM3_QUOTA_ALL;

    // Nhóm và Fisher-Yates shuffle từng chương
    const byChapter = {};
    PDF_CHAPTERS.forEach((ch) => {
      byChapter[ch] = [];
    });
    pool.forEach((q) => {
      const ch = q.chapter && byChapter[q.chapter] ? q.chapter : "Ch1 & Khác";
      byChapter[ch].push(q.id);
    });
    Object.keys(byChapter).forEach((ch) => {
      byChapter[ch] = fisherYates(byChapter[ch]);
    });

    const picked = [];
    const pickedSet = new Set();

    // Bước 1: Lấy đúng theo định mức (quota) từng nhóm
    Object.entries(quotaMap).forEach(([ch, quota]) => {
      if (quota <= 0) return;
      const available = byChapter[ch] || [];
      const take = Math.min(quota, available.length, limit - picked.length);
      for (let i = 0; i < take; i++) {
        const id = available[i];
        picked.push(id);
        pickedSet.add(id);
      }
    });

    // Bước 2 (Ràng buộc an toàn): Nếu nhóm nào thiếu -> tự động bù từ 4 cụm trọng tâm còn dư, sau đó phần còn lại của pool
    if (picked.length < limit) {
      const coreLeftover = fisherYates(
        CORE_CHAPTERS.flatMap((ch) => (byChapter[ch] || []).filter((id) => !pickedSet.has(id)))
      );
      for (const id of coreLeftover) {
        if (picked.length >= limit) break;
        picked.push(id);
        pickedSet.add(id);
      }
    }
    if (picked.length < limit) {
      const otherLeftover = fisherYates(
        pool.map((q) => q.id).filter((id) => !pickedSet.has(id))
      );
      for (const id of otherLeftover) {
        if (picked.length >= limit) break;
        picked.push(id);
        pickedSet.add(id);
      }
    }

    return fisherYates(picked);
  }

  function getExam3Questions() {
    const ex3 = stores.exams.exam3;
    if (!Array.isArray(cache.pdfBank) || cache.pdfBank.length === 0) return [];
    const byId = new Map(cache.pdfBank.map((q) => [q.id, q]));
    return (ex3.questionIds || []).map((id) => byId.get(id)).filter(Boolean);
  }

  function ensureExam3Generated() {
    const ex3 = stores.exams.exam3;
    const pool = getExam3Pool(ex3.inScopeOnly);
    if (pool.length === 0) {
      ex3.questionIds = [];
      saveExam("exam3");
      return;
    }

    const existing = getExam3Questions();
    const expectedLen = Math.min(EXAM3_TARGET_COUNT, pool.length);
    if (existing.length === 0 || existing.length < expectedLen) {
      ex3.questionIds = pickQuotaRandomIds(ex3.inScopeOnly, EXAM3_TARGET_COUNT);
      ex3.multiMode = {};
      getExam3Questions().forEach((q, idx) => {
        if (q.multi) ex3.multiMode[String(idx + 1)] = true;
      });
      ex3.multiDefaultsApplied = true;
      saveExam("exam3");
    }
  }

  function regenerateExam3(finalModeOnly, skipConfirm = false) {
    const ex3 = stores.exams.exam3;
    const curTotal = getExam3Questions().length;
    const answered = countAnswered(ex3.answers, curTotal);
    if (!skipConfirm && answered > 0) {
      const ok = window.confirm(
        `Bạn đã chọn ${answered} câu ở đề hiện tại. Tạo đề Random mới sẽ xóa bài làm đang dở và đặt lại đồng hồ 45:00. Tiếp tục?`
      );
      if (!ok) {
        el.chkExam3InScope.checked = ex3.inScopeOnly;
        return;
      }
    }

    stopTimerLoop();
    const fresh = createDefaultExamState("exam3");
    fresh.inScopeOnly = finalModeOnly;
    fresh.questionIds = pickQuotaRandomIds(finalModeOnly, EXAM3_TARGET_COUNT);
    stores.exams.exam3 = fresh;

    const pickedQs = getExam3Questions();
    pickedQs.forEach((q, idx) => {
      if (q.multi) fresh.multiMode[String(idx + 1)] = true;
    });
    fresh.multiDefaultsApplied = true;
    saveExam("exam3");

    renderExam3Pane();
    renderAnswerSheet();
    showToast(`Đã tạo đề Random mới (${pickedQs.length} câu · Đồng hồ chờ 45:00)!`);
  }

  // ===== EXAM 4 AI HYBRID GENERATION (LOCKED QUOTAS {4, 8, 10, 10, 8} = 40) =====
  function cloneQuestionWithBadge(q, originBadge) {
    return {
      ...q,
      options: { ...q.options },
      correct: normalizeOptionList(q.correct),
      multi: normalizeOptionList(q.correct).length > 1,
      originBadge,
    };
  }

  function buildExam4Questions(mode) {
    const validMode = EXAM4_SPLITS[mode] ? mode : "hybrid";
    const splitSpec = EXAM4_SPLITS[validMode];
    const genApi = window.NLHDHGenerator;
    const result = [];

    for (const [chapter, totalQuota] of Object.entries(EXAM4_QUOTA_FINAL)) {
      const [wantGen, wantAi, wantPdf] = splitSpec[chapter] || [totalQuota, 0, 0];
      const chapterPicked = [];

      // 1. Lấy từ AI Bank (nếu có)
      const aiPool = fisherYates(cache.aiBank.filter((q) => q.chapter === chapter));
      const takeAi = Math.min(wantAi, aiPool.length);
      for (let i = 0; i < takeAi; i++) {
        chapterPicked.push(cloneQuestionWithBadge(aiPool[i], "AI Lý thuyết"));
      }
      const aiRest = aiPool.slice(takeAi);

      // 2. Lấy từ PDF Bank (chỉ ở chế độ Siêu Trộn)
      const pdfPool = fisherYates(cache.pdfBank.filter((q) => q.chapter === chapter));
      const takePdf = Math.min(wantPdf, pdfPool.length);
      for (let i = 0; i < takePdf; i++) {
        chapterPicked.push(cloneQuestionWithBadge(pdfPool[i], "Ngân hàng PDF"));
      }
      const pdfRest = pdfPool.slice(takePdf);

      // 3. Lấy từ Generator (tính toán & mô phỏng)
      let needGen = wantGen;
      const missingAfterPools = totalQuota - chapterPicked.length - needGen;
      if (missingAfterPools > 0) {
        // Bù trước từ aiRest hoặc pdfRest cùng chương nếu ở chế độ all/hybrid
        let stillNeed = missingAfterPools;
        if (validMode !== "calc" && aiRest.length > 0) {
          const extraAi = Math.min(stillNeed, aiRest.length);
          for (let i = 0; i < extraAi; i++) {
            chapterPicked.push(cloneQuestionWithBadge(aiRest[i], "AI Lý thuyết"));
          }
          stillNeed -= extraAi;
        }
        if (validMode === "all" && stillNeed > 0 && pdfRest.length > 0) {
          const extraPdf = Math.min(stillNeed, pdfRest.length);
          for (let i = 0; i < extraPdf; i++) {
            chapterPicked.push(cloneQuestionWithBadge(pdfRest[i], "Ngân hàng PDF"));
          }
          stillNeed -= extraPdf;
        }
        needGen += stillNeed;
      }

      if (needGen > 0 && genApi && typeof genApi.generateForChapter === "function") {
        const genItems = genApi.generateForChapter(chapter, needGen);
        genItems.forEach((g) => chapterPicked.push(cloneQuestionWithBadge(g, "Sinh tự động")));
      }

      result.push(...chapterPicked.slice(0, totalQuota));
    }

    const shuffled = fisherYates(result);
    shuffled.forEach((q, idx) => {
      q.id = idx + 1;
    });
    return shuffled;
  }

  function getExam4Questions() {
    const ex4 = stores.exams.exam4;
    return Array.isArray(ex4.questions) ? ex4.questions : [];
  }

  function ensureExam4Generated() {
    const ex4 = stores.exams.exam4;
    if (Array.isArray(ex4.questions) && ex4.questions.length === EXAM3_TARGET_COUNT) {
      return;
    }
    ex4.questions = buildExam4Questions(ex4.exam4Mode || "hybrid");
    ex4.multiMode = {};
    ex4.questions.forEach((q, idx) => {
      if (q.multi) ex4.multiMode[String(idx + 1)] = true;
    });
    ex4.multiDefaultsApplied = true;
    saveExam("exam4");
  }

  function regenerateExam4(mode, skipConfirm = false) {
    const ex4 = stores.exams.exam4;
    const curTotal = getExam4Questions().length;
    const answered = countAnswered(ex4.answers, curTotal);
    if (!skipConfirm && answered > 0) {
      const ok = window.confirm(
        `Bạn đã chọn ${answered} câu ở Đề 4 hiện tại. Tạo đề AI mới sẽ xóa bài làm đang dở và đặt lại đồng hồ 45:00. Tiếp tục?`
      );
      if (!ok) return;
    }

    stopTimerLoop();
    const fresh = createDefaultExamState("exam4");
    fresh.exam4Mode = EXAM4_SPLITS[mode] ? mode : "hybrid";
    fresh.questions = buildExam4Questions(fresh.exam4Mode);
    fresh.questions.forEach((q, idx) => {
      if (q.multi) fresh.multiMode[String(idx + 1)] = true;
    });
    fresh.multiDefaultsApplied = true;
    stores.exams.exam4 = fresh;
    saveExam("exam4");

    renderExam4Pane();
    renderAnswerSheet();
    const modeName =
      fresh.exam4Mode === "calc"
        ? "Thuần Tính toán"
        : fresh.exam4Mode === "all"
        ? "Siêu Trộn (All-in-One)"
        : "Chuẩn AI (50/50)";
    showToast(`Đã tạo Đề 4 mới — ${modeName} (${fresh.questions.length} câu · Chờ 45:00)!`);
  }

  // ===== ACTIVE EXAM ACCESSORS =====
  function getActiveExamState() {
    return stores.exams[activeExamId];
  }

  function getActiveExamTotal() {
    if (activeExamId === "exam2" && cache.exam2Questions.length > 0) return cache.exam2Questions.length;
    if (activeExamId === "exam3") return getExam3Questions().length;
    if (activeExamId === "exam4") return getExam4Questions().length;
    return 30;
  }

  function isGridExam(examId) {
    return examId === "exam3" || examId === "exam4";
  }

  function getActiveExamItems() {
    if (activeExamId === "exam1") {
      if (!cache.exam1Key) return null;
      const list = [];
      for (let q = 1; q <= 30; q++) {
        const k = cache.exam1Key[String(q)];
        if (k) {
          list.push({
            qNum: q,
            correct: k.correct,
            multi: Boolean(k.multi),
            inScope: k.inScope !== false,
            topic: k.topic || "",
            chapter: k.topic || "",
            explanation: k.explanation || "",
          });
        }
      }
      return list;
    }
    if (activeExamId === "exam2") {
      if (cache.exam2Questions.length === 0) return null;
      return cache.exam2Questions.map((q, idx) => ({
        qNum: idx + 1,
        correct: q.correct,
        multi: Boolean(q.multi),
        inScope: q.inScope !== false,
        topic: q.topic || "",
        chapter: q.topic || "",
        explanation: q.explanation || "",
      }));
    }
    if (activeExamId === "exam3") {
      const qs = getExam3Questions();
      if (qs.length === 0) return null;
      return qs.map((q, idx) => ({
        qNum: idx + 1,
        correct: q.correct,
        multi: Boolean(q.multi),
        inScope: q.inScope !== false,
        topic: q.chapter || "",
        chapter: q.chapter || "Khác",
        explanation: q.explanation || "",
      }));
    }
    if (activeExamId === "exam4") {
      const qs = getExam4Questions();
      if (qs.length === 0) return null;
      return qs.map((q, idx) => ({
        qNum: idx + 1,
        correct: q.correct,
        multi: Boolean(q.multi),
        inScope: q.inScope !== false,
        topic: q.chapter || "",
        chapter: q.chapter || "Khác",
        explanation: q.explanation || "",
      }));
    }
    return null;
  }

  function computeExamSummary(examId) {
    const prevActive = activeExamId;
    activeExamId = examId;
    const ex = stores.exams[examId];
    const items = getActiveExamItems();
    activeExamId = prevActive;

    if (!items) return null;

    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    let inScopeTotal = 0;
    let inScopeCorrect = 0;
    let outOfScopeTotal = 0;
    const chapterStats = {};
    const details = [];

    items.forEach((key) => {
      const selected = getSelected(ex.answers, key.qNum);
      const status = evaluateAnswer(selected, key);
      details.push({ qNum: key.qNum, status, selected, key });

      if (status === "correct") correct++;
      else if (status === "wrong") wrong++;
      else unanswered++;

      if (key.inScope) {
        inScopeTotal++;
        if (status === "correct") inScopeCorrect++;
      } else {
        outOfScopeTotal++;
      }

      const ch = key.chapter || "Khác";
      if (!chapterStats[ch]) chapterStats[ch] = { total: 0, correct: 0, wrong: 0 };
      chapterStats[ch].total++;
      if (status === "correct") chapterStats[ch].correct++;
      else if (status === "wrong") chapterStats[ch].wrong++;
    });

    const total = items.length;
    return {
      total,
      correct,
      wrong,
      unanswered,
      scoreTen: total > 0 ? (correct / total) * 10 : 0,
      inScopeTotal,
      inScopeCorrect,
      inScopeTen: inScopeTotal > 0 ? (inScopeCorrect / inScopeTotal) * 10 : 0,
      outOfScopeTotal,
      chapterStats,
      details,
    };
  }

  function applyDefaultMultiModes(examId) {
    const ex = stores.exams[examId];
    if (ex.multiDefaultsApplied) return;
    if (examId === "exam1" && cache.exam1Key) {
      Object.entries(cache.exam1Key).forEach(([k, v]) => {
        if (v && v.multi) ex.multiMode[k] = true;
      });
      ex.multiDefaultsApplied = true;
      saveExam("exam1");
    } else if (examId === "exam2" && cache.exam2Questions.length > 0) {
      cache.exam2Questions.forEach((q, idx) => {
        if (q.multi) ex.multiMode[String(idx + 1)] = true;
      });
      ex.multiDefaultsApplied = true;
      saveExam("exam2");
    }
  }

  // ===== TIMER (WAITING AT 45:00 UNTIL START OR FIRST ANSWER) =====
  function stopTimerLoop() {
    if (timerIntervalId !== null) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
    }
  }

  function pauseAllExamTimers() {
    stopTimerLoop();
    Object.values(stores.exams).forEach((ex) => {
      ex.timerRunning = false;
    });
  }

  function startTimerForActiveExam() {
    const ex = getActiveExamState();
    if (currentView !== "app" || appMode !== "exam" || ex.submitted || ex.remainingSeconds <= 0) return;
    stopTimerLoop();
    ex.timerStarted = true;
    ex.timerRunning = true;
    saveExam(activeExamId);
    renderTimer();

    timerIntervalId = setInterval(() => {
      const cur = getActiveExamState();
      if (currentView !== "app" || appMode !== "exam" || cur.submitted || !cur.timerRunning) {
        stopTimerLoop();
        return;
      }
      if (cur.remainingSeconds > 0) {
        cur.remainingSeconds -= 1;
        if (cur.remainingSeconds === 0) {
          cur.timerRunning = false;
          stopTimerLoop();
          showToast("Hết thời gian 45 phút! Bạn có thể nhấn Nộp bài & Chấm điểm.");
        }
        saveExam(activeExamId);
        renderTimer();
      }
    }, 1000);
  }

  function maybeStartTimerOnFirstAnswer() {
    const ex = getActiveExamState();
    if (!ex.timerStarted && !ex.timerRunning && !ex.submitted && ex.remainingSeconds > 0) {
      startTimerForActiveExam();
    }
  }

  function toggleTimer() {
    const ex = getActiveExamState();
    if (ex.submitted || ex.remainingSeconds <= 0) return;
    if (ex.timerRunning) {
      stopTimerLoop();
      ex.timerRunning = false;
      saveExam(activeExamId);
      renderTimer();
    } else {
      startTimerForActiveExam();
    }
  }

  function resetTimer() {
    const ex = getActiveExamState();
    if (ex.submitted) return;
    stopTimerLoop();
    ex.timerRunning = false;
    ex.timerStarted = false;
    ex.remainingSeconds = DEFAULT_DURATION_SEC;
    saveExam(activeExamId);
    renderTimer();
    showToast("Đã đặt lại đồng hồ về trạng thái chờ (45:00)");
  }

  function renderTimer() {
    const ex = getActiveExamState();
    const total = getActiveExamTotal();
    const formatted = formatTime(ex.remainingSeconds);
    el.timerDisplay.textContent = formatted;

    if (ex.submitted) {
      const summary = computeExamSummary(activeExamId);
      el.timerBox.hidden = true;
      if (summary) {
        el.fabLabel.textContent = "Kết quả";
        el.fabProgress.textContent = `${summary.correct}/${summary.total}`;
        el.fabTimer.textContent = `${summary.scoreTen.toFixed(1)}đ`;
      }
      el.btnOpenDrawer.classList.remove("timer-warning");
      return;
    }

    el.timerBox.hidden = false;
    el.fabLabel.textContent = isGridExam(activeExamId) ? "Lưới câu" : "Phiếu đáp án";
    el.fabProgress.textContent = `${countAnswered(ex.answers, total)}/${total}`;
    el.fabTimer.textContent = formatted;

    const isWarn = ex.remainingSeconds < WARNING_THRESHOLD_SEC;
    el.timerBox.classList.toggle("timer-warning", isWarn);
    el.timerBox.classList.toggle("timer-running", ex.timerRunning);
    el.btnOpenDrawer.classList.toggle("timer-warning", isWarn);

    if (ex.remainingSeconds === 0) {
      el.timerStatus.textContent = "Hết giờ!";
      el.btnTimerToggle.textContent = "Hết giờ";
      el.btnTimerToggle.disabled = true;
    } else if (ex.timerRunning) {
      el.timerStatus.textContent = isWarn ? "Sắp hết giờ" : "Đang làm bài";
      el.btnTimerToggle.textContent = "Tạm dừng";
      el.btnTimerToggle.disabled = false;
    } else if (ex.timerStarted && ex.remainingSeconds < DEFAULT_DURATION_SEC) {
      el.timerStatus.textContent = "Đang tạm dừng";
      el.btnTimerToggle.textContent = "Tiếp tục";
      el.btnTimerToggle.disabled = false;
    } else {
      el.timerStatus.textContent = "Chờ bắt đầu";
      el.btnTimerToggle.textContent = "Bắt đầu";
      el.btnTimerToggle.disabled = false;
    }
  }

  // ===== SHARED EXPLANATION NODE (100% textContent / XSS-SAFE) =====
  function buildExplanationNode(ev, isFlagged) {
    const box = document.createElement("div");
    box.className = "q-explanation";

    const meta = document.createElement("div");
    meta.className = "exp-meta";

    const topicPill = document.createElement("span");
    topicPill.className = "topic-pill";
    if (ev.key.inScope === false) topicPill.classList.add("out-of-scope");
    if (isAnyOptionAccepted(ev.key)) topicPill.classList.add("err-warning");
    topicPill.textContent = ev.key.topic || ev.key.chapter || "Kiến thức NLHĐH";
    meta.appendChild(topicPill);

    if (isFlagged) {
      const fn = document.createElement("span");
      fn.className = "flag-note";
      fn.textContent = "⚑ Đã cắm cờ";
      meta.appendChild(fn);
    }
    box.appendChild(meta);

    const compare = document.createElement("div");
    compare.className = "exp-compare";

    const yours = document.createElement("span");
    const ys = document.createElement("strong");
    ys.textContent = ev.selected.length > 0 ? ev.selected.join(", ") : "Chưa chọn";
    if (ev.status === "correct") ys.className = "ans-correct";
    else if (ev.status === "wrong") ys.className = "ans-wrong";
    yours.append("Bạn chọn: ", ys);

    const right = document.createElement("span");
    const rs = document.createElement("strong");
    rs.className = "ans-correct";
    rs.textContent = formatCorrectLabel(ev.key);
    right.append("Đáp án đúng: ", rs);

    compare.appendChild(yours);
    compare.appendChild(right);
    box.appendChild(compare);

    const p = document.createElement("p");
    p.className = "exp-text";
    p.textContent = ev.key.explanation || "";
    box.appendChild(p);

    return box;
  }

  // ===== EXAM RIGHT SHEET (ĐỀ 1, ĐỀ 2: ROWS; ĐỀ 3: LƯỚI Ô SỐ 1-40) =====
  function isAllExplanationsExpanded(ex, total) {
    for (let q = 1; q <= total; q++) {
      if (!ex.expandedExp[String(q)]) return false;
    }
    return true;
  }

  function renderResultSummary(summary) {
    const ex = getActiveExamState();
    if (!ex.submitted || !summary) {
      el.resultSummary.hidden = true;
      el.btnSubmitExam.hidden = false;
      el.mobileSheetTitle.textContent = isGridExam(activeExamId) ? "Lưới câu hỏi" : "Phiếu làm bài";
      el.btnResetAll.textContent = "Xóa làm lại";
      return;
    }

    el.resultSummary.hidden = false;
    el.btnSubmitExam.hidden = true;
    el.mobileSheetTitle.textContent = `Kết quả: ${summary.correct}/${summary.total}`;
    el.btnResetAll.textContent = "Làm lại bài mới";

    el.scoreFraction.textContent = `${summary.correct}/${summary.total}`;
    el.scoreTen.textContent = `${summary.scoreTen.toFixed(2)} điểm`;
    el.resultTimeSpent.textContent = `Thời gian: ${formatTime(ex.elapsedSeconds)}`;
    el.statCorrect.textContent = String(summary.correct);
    el.statWrong.textContent = String(summary.wrong);
    el.statUnanswered.textContent = String(summary.unanswered);

    if (isGridExam(activeExamId)) {
      el.resultScopeBar.hidden = true;
      el.chapterStatsBox.hidden = false;
      el.btnToggleAllExp.hidden = true;

      const frag = document.createDocumentFragment();
      Object.entries(summary.chapterStats).forEach(([ch, st]) => {
        const r = document.createElement("div");
        r.className = "chapter-stat-row";
        const name = document.createElement("span");
        name.className = "chapter-stat-name";
        name.textContent = ch;
        const val = document.createElement("span");
        val.className = "chapter-stat-val";
        val.textContent = `${st.correct}/${st.total} đúng (${st.wrong} sai)`;
        r.appendChild(name);
        r.appendChild(val);
        frag.appendChild(r);
      });
      el.chapterStatsBox.innerHTML = "";
      el.chapterStatsBox.appendChild(frag);
    } else {
      el.resultScopeBar.hidden = false;
      el.chapterStatsBox.hidden = true;
      el.btnToggleAllExp.hidden = false;
      el.scoreInScope.textContent = `${summary.inScopeCorrect}/${summary.inScopeTotal} (${summary.inScopeTen.toFixed(2)} đ)`;
      el.btnToggleAllExp.textContent = isAllExplanationsExpanded(ex, summary.total)
        ? "Thu gọn lời giải"
        : "Mở tất cả lời giải";
    }
  }

  function renderFilterBar(summary) {
    const ex = getActiveExamState();
    const total = getActiveExamTotal();
    const flaggedCount = countFlagged(ex.flags, total);
    let pills;

    if (ex.submitted && summary) {
      pills = [
        { id: "all", label: `Tất cả (${total})` },
        { id: "wrong", label: `Sai (${summary.wrong})` },
        { id: "unanswered", label: `Chưa làm (${summary.unanswered})` },
        { id: "correct", label: `Đúng (${summary.correct})` },
      ];
      if (!isGridExam(activeExamId)) {
        pills.push({ id: "inScope", label: `Trong PV (${summary.inScopeTotal})` });
      }
      if (flaggedCount > 0) {
        pills.push({ id: "flagged", label: `⚑ (${flaggedCount})` });
      }
    } else {
      const unanswered = total - countAnswered(ex.answers, total);
      pills = [
        { id: "all", label: `Tất cả (${total})` },
        { id: "unanswered", label: `Chưa làm (${unanswered})` },
        { id: "flagged", label: `Xem lại (${flaggedCount})` },
      ];
    }

    if (!pills.some((p) => p.id === ex.filter)) ex.filter = "all";

    const frag = document.createDocumentFragment();
    pills.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-pill";
      if (ex.filter === p.id) btn.classList.add("active");
      btn.dataset.filter = p.id;
      btn.textContent = p.label;
      frag.appendChild(btn);
    });
    el.filterBar.innerHTML = "";
    el.filterBar.appendChild(frag);
  }

  function renderGridNavSheet(examId, summary) {
    const ex = stores.exams[examId];
    const total = examId === "exam4" ? getExam4Questions().length : getExam3Questions().length;
    const isGraded = Boolean(ex.submitted && summary);

    const frag = document.createDocumentFragment();
    if (total === 0) {
      const empty = document.createElement("div");
      empty.className = "q-empty";
      empty.textContent = "Chưa có câu hỏi nào.";
      el.answerList.innerHTML = "";
      el.answerList.appendChild(empty);
      return;
    }

    const grid = document.createElement("div");
    grid.className = "nav-grid";

    let visible = 0;
    for (let q = 1; q <= total; q++) {
      const qKey = String(q);
      const selected = getSelected(ex.answers, q);
      const isAnswered = selected.length > 0;
      const isFlagged = Boolean(ex.flags[qKey]);
      const ev = isGraded ? summary.details[q - 1] : null;

      if (isGraded) {
        if (ex.filter === "correct" && ev.status !== "correct") continue;
        if (ex.filter === "wrong" && ev.status !== "wrong") continue;
        if (ex.filter === "unanswered" && ev.status !== "unanswered") continue;
        if (ex.filter === "flagged" && !isFlagged) continue;
      } else {
        if (ex.filter === "unanswered" && isAnswered) continue;
        if (ex.filter === "flagged" && !isFlagged) continue;
      }

      visible++;
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "nav-tile";
      tile.textContent = String(q);
      tile.dataset.action = "jump-question";
      tile.dataset.question = qKey;
      tile.title = `Đi tới Câu ${q}`;

      if (isGraded) {
        tile.classList.add(`tile-${ev.status}`);
      } else if (isAnswered) {
        tile.classList.add("tile-answered");
      }
      if (isFlagged) tile.classList.add("tile-flagged");

      grid.appendChild(tile);
    }

    if (visible === 0) {
      const empty = document.createElement("div");
      empty.className = "q-empty";
      empty.textContent = "Không có câu nào khớp bộ lọc.";
      frag.appendChild(empty);
    } else {
      frag.appendChild(grid);
      const legend = document.createElement("div");
      legend.className = "nav-grid-legend";
      const legendItems = isGraded
        ? [
            { color: "var(--success)", text: "Đúng" },
            { color: "var(--danger)", text: "Sai" },
            { color: "#94a3b8", text: "Chưa làm" },
          ]
        : [
            { color: "var(--primary)", text: "Đã làm" },
            { color: "#ffffff; border:1px solid var(--border-strong)", text: "Chưa làm" },
            { color: "var(--flag)", text: "Cắm cờ" },
          ];
      legendItems.forEach((it) => {
        const sp = document.createElement("span");
        sp.className = "legend-dot";
        const dot = document.createElement("i");
        dot.style.cssText = `background:${it.color}`;
        sp.appendChild(dot);
        sp.append(it.text);
        legend.appendChild(sp);
      });
      frag.appendChild(legend);
    }

    el.answerList.innerHTML = "";
    el.answerList.appendChild(frag);
  }

  function renderAnswerSheet() {
    const ex = getActiveExamState();
    const total = getActiveExamTotal();
    const summary = ex.submitted ? computeExamSummary(activeExamId) : null;
    const isGraded = Boolean(ex.submitted && summary);
    const answered = countAnswered(ex.answers, total);

    renderResultSummary(summary);
    renderFilterBar(summary);
    renderTimer();

    if (isGraded) {
      el.progressTitle.textContent = isGridExam(activeExamId) ? "Lưới kết quả" : "Chi tiết từng câu";
      el.progressCount.textContent = `Đúng ${summary.correct}/${total}`;
      el.progressFill.style.width = total > 0 ? `${(summary.correct / total) * 100}%` : "0%";
      el.sheetLegend.textContent =
        isGridExam(activeExamId)
          ? "Nhấn vào ô số để cuộn nhanh tới câu hỏi và xem lời giải."
          : "Nhấn nút Đúng / Sai / Bỏ qua ở mỗi câu để xem lời giải chi tiết.";
    } else {
      el.progressTitle.textContent = isGridExam(activeExamId) ? "Lưới câu hỏi" : "Phiếu trả lời";
      el.progressCount.textContent = `${answered}/${total}`;
      el.progressFill.style.width = total > 0 ? `${(answered / total) * 100}%` : "0%";
      if (isGridExam(activeExamId)) {
        el.sheetLegend.textContent = "Nhấn ô số 1–40 để nhảy nhanh tới câu hỏi tương ứng.";
      } else if (activeExamId === "exam2") {
        el.sheetLegend.textContent = "Nhấn số câu C01 để nhảy tới câu · Chọn trực tiếp trên đề hoặc phiếu.";
      } else {
        el.sheetLegend.textContent = "Nhấn ☑ bật chọn nhiều đáp án · ⚑ đánh dấu xem lại.";
      }
    }

    if (isGridExam(activeExamId)) {
      renderGridNavSheet(activeExamId, summary);
      return;
    }

    const isTextExam = activeExamId === "exam2";
    const frag = document.createDocumentFragment();
    let visibleCount = 0;

    for (let q = 1; q <= total; q++) {
      const qKey = String(q);
      const selected = getSelected(ex.answers, q);
      const isAnswered = selected.length > 0;
      const isFlagged = Boolean(ex.flags[qKey]);
      const ev = isGraded ? summary.details[q - 1] : null;
      const isMulti = isGraded ? Boolean(ev.key && ev.key.multi) : isExamQuestionMulti(activeExamId, q);

      if (isGraded) {
        if (ex.filter === "correct" && ev.status !== "correct") continue;
        if (ex.filter === "wrong" && ev.status !== "wrong") continue;
        if (ex.filter === "unanswered" && ev.status !== "unanswered") continue;
        if (ex.filter === "inScope" && !(ev.key && ev.key.inScope)) continue;
        if (ex.filter === "flagged" && !isFlagged) continue;
      } else {
        if (ex.filter === "unanswered" && isAnswered) continue;
        if (ex.filter === "flagged" && !isFlagged) continue;
      }

      visibleCount++;

      const row = document.createElement("div");
      row.className = "answer-row";
      if (isMulti) row.classList.add("is-multi");
      if (isGraded) row.classList.add(`grade-${ev.status}`);
      else {
        if (isAnswered) row.classList.add("is-answered");
        if (isFlagged) row.classList.add("is-flagged");
      }

      const mainRow = document.createElement("div");
      mainRow.className = "answer-row-main";

      const numBtn = document.createElement("button");
      numBtn.type = "button";
      numBtn.className = "q-num-btn";
      if (isTextExam) {
        numBtn.classList.add("is-clickable");
        numBtn.dataset.action = "jump-question";
        numBtn.dataset.question = qKey;
        numBtn.title = `Đi tới Câu ${q}`;
      }
      numBtn.textContent = `C${String(q).padStart(2, "0")}`;
      mainRow.appendChild(numBtn);

      const optsWrap = document.createElement("div");
      optsWrap.className = "q-options";
      const anyAccepted = isGraded && isAnyOptionAccepted(ev.key);

      OPTIONS.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "opt-btn";
        const isSelected = selected.includes(opt);
        btn.textContent = opt;

        if (isGraded) {
          btn.disabled = true;
          const isInCorrect = ev.key && ev.key.correct.includes(opt);
          if (isSelected && isInCorrect) btn.classList.add("opt-correct");
          else if (isSelected && !isInCorrect) btn.classList.add("opt-wrong");
          else if (!isSelected && isInCorrect) {
            btn.classList.add(anyAccepted ? "opt-any-correct" : "opt-missed-correct");
          }
        } else {
          if (isSelected) btn.classList.add("selected");
          btn.dataset.action = "select-opt";
          btn.dataset.question = qKey;
          btn.dataset.option = opt;
        }
        optsWrap.appendChild(btn);
      });
      mainRow.appendChild(optsWrap);

      const toolsWrap = document.createElement("div");
      toolsWrap.className = "q-tools";

      if (isGraded) {
        const isExpanded = Boolean(ex.expandedExp[qKey]);
        const expBtn = document.createElement("button");
        expBtn.type = "button";
        expBtn.className = `exp-toggle-btn badge-${ev.status}`;
        expBtn.dataset.action = "toggle-exp";
        expBtn.dataset.question = qKey;
        const label =
          ev.status === "correct" ? "✓ Đúng" : ev.status === "wrong" ? "✕ Sai" : "— Bỏ qua";
        expBtn.textContent = `${label} ${isExpanded ? "▴" : "▾"}`;
        toolsWrap.appendChild(expBtn);
      } else {
        if (!isTextExam) {
          const multiBtn = document.createElement("button");
          multiBtn.type = "button";
          multiBtn.className = "tool-toggle";
          if (isMulti) multiBtn.classList.add("multi-active");
          multiBtn.textContent = "☑";
          multiBtn.title = isMulti ? "Tắt chọn nhiều đáp án" : "Bật chọn nhiều đáp án";
          multiBtn.dataset.action = "toggle-multi";
          multiBtn.dataset.question = qKey;
          toolsWrap.appendChild(multiBtn);
        }

        const flagBtn = document.createElement("button");
        flagBtn.type = "button";
        flagBtn.className = "tool-toggle";
        if (isFlagged) flagBtn.classList.add("flag-active");
        flagBtn.textContent = "⚑";
        flagBtn.title = isFlagged ? "Bỏ cắm cờ" : "Cắm cờ xem lại";
        flagBtn.dataset.action = "toggle-flag";
        flagBtn.dataset.question = qKey;
        toolsWrap.appendChild(flagBtn);
      }

      mainRow.appendChild(toolsWrap);
      row.appendChild(mainRow);

      if (isGraded && ex.expandedExp[qKey] && ev.key) {
        row.appendChild(buildExplanationNode(ev, isFlagged));
      }

      frag.appendChild(row);
    }

    el.answerList.innerHTML = "";
    if (visibleCount === 0) {
      const empty = document.createElement("div");
      empty.className = "q-empty";
      empty.textContent = isGraded
        ? "Không có câu nào trong bộ lọc này."
        : ex.filter === "flagged"
        ? "Chưa có câu nào được cắm cờ xem lại."
        : `Tuyệt vời! Bạn đã làm đủ ${total}/${total} câu.`;
      el.answerList.appendChild(empty);
    } else {
      el.answerList.appendChild(frag);
    }
  }

  // ===== TEXT EXAM RENDERER (SHARED BY ĐỀ 2 & ĐỀ 3) =====
  function renderTextExamCards(containerEl, examId, questions, idPrefix) {
    const ex = stores.exams[examId];
    const isGraded = Boolean(ex.submitted);
    const summary = isGraded ? computeExamSummary(examId) : null;
    const frag = document.createDocumentFragment();

    questions.forEach((q, idx) => {
      const qNum = idx + 1;
      const qKey = String(qNum);
      const selected = getSelected(ex.answers, qNum);
      const isFlagged = Boolean(ex.flags[qKey]);
      const isMulti = Boolean(q.multi);
      const ev = isGraded && summary ? summary.details[idx] : null;

      const card = document.createElement("article");
      card.className = "q-card";
      card.id = `${idPrefix}-${qNum}`;
      if (isMulti) card.classList.add("is-multi");
      if (isGraded && ev) card.classList.add(`grade-${ev.status}`);

      const header = document.createElement("div");
      header.className = "q-card-header";

      const badges = document.createElement("div");
      badges.className = "q-card-badges";

      const numBadge = document.createElement("span");
      numBadge.className = "q-card-num";
      numBadge.textContent = `Câu ${qNum}`;
      badges.appendChild(numBadge);

      if (q.originBadge) {
        const ob = document.createElement("span");
        ob.className = "origin-badge";
        if (q.originBadge === "Sinh tự động") ob.classList.add("origin-gen");
        else if (q.originBadge === "AI Lý thuyết") ob.classList.add("origin-ai");
        else ob.classList.add("origin-pdf");
        ob.textContent = q.originBadge;
        badges.appendChild(ob);
      }

      if (q.multi) {
        const multiTag = document.createElement("span");
        multiTag.className = "q-multi-tag";
        multiTag.textContent = "Chọn nhiều đáp án";
        badges.appendChild(multiTag);
      }

      if (isGraded) {
        const topic = document.createElement("span");
        topic.className = "topic-pill";
        if (q.inScope === false) topic.classList.add("out-of-scope");
        topic.textContent = q.topic || q.chapter || "NLHĐH";
        badges.appendChild(topic);
      }
      header.appendChild(badges);

      if (isGraded && ev) {
        const statusBadge = document.createElement("span");
        statusBadge.className = `exp-toggle-btn badge-${ev.status}`;
        statusBadge.textContent =
          ev.status === "correct" ? "✓ Đúng" : ev.status === "wrong" ? "✕ Sai" : "— Chưa làm";
        header.appendChild(statusBadge);
      } else {
        const flagBtn = document.createElement("button");
        flagBtn.type = "button";
        flagBtn.className = "icon-btn";
        if (isFlagged) {
          flagBtn.style.borderColor = "var(--flag-border)";
          flagBtn.style.background = "var(--flag-soft)";
          flagBtn.style.color = "var(--flag)";
        }
        flagBtn.dataset.action = "text-exam-flag";
        flagBtn.dataset.examId = examId;
        flagBtn.dataset.question = qKey;
        flagBtn.textContent = isFlagged ? "⚑ Đã cắm cờ" : "⚑ Xem lại";
        header.appendChild(flagBtn);
      }
      card.appendChild(header);

      const qText = document.createElement("p");
      qText.className = "q-card-text";
      qText.textContent = q.question;
      card.appendChild(qText);

      if (q.table) {
        card.appendChild(buildDataTableElement(q.table));
      }

      const optsWrap = document.createElement("div");
      optsWrap.className = "q-card-options";

      OPTIONS.forEach((opt) => {
        if (!q.options || typeof q.options[opt] !== "string") return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "text-opt-btn";
        const isSelected = selected.includes(opt);

        if (isGraded) {
          btn.disabled = true;
          const isInCorrect = q.correct.includes(opt);
          if (isSelected && isInCorrect) btn.classList.add("opt-correct");
          else if (isSelected && !isInCorrect) btn.classList.add("opt-wrong");
          else if (!isSelected && isInCorrect) btn.classList.add("opt-missed-correct");
        } else {
          if (isSelected) btn.classList.add("selected");
          btn.dataset.action = "text-exam-select";
          btn.dataset.examId = examId;
          btn.dataset.question = qKey;
          btn.dataset.option = opt;
        }

        const letter = document.createElement("span");
        letter.className = "text-opt-letter";
        letter.textContent = opt;

        const body = document.createElement("span");
        body.className = "text-opt-body";
        body.textContent = q.options[opt];

        btn.appendChild(letter);
        btn.appendChild(body);
        optsWrap.appendChild(btn);
      });
      card.appendChild(optsWrap);

      if (isGraded && ev) {
        const expBox = document.createElement("div");
        expBox.className = "card-explanation-box";

        const compare = document.createElement("div");
        compare.className = "exp-compare";
        const ys = document.createElement("strong");
        ys.textContent = selected.length > 0 ? selected.join(", ") : "Chưa chọn";
        if (ev.status === "correct") ys.className = "ans-correct";
        else if (ev.status === "wrong") ys.className = "ans-wrong";
        const ySpan = document.createElement("span");
        ySpan.append("Bạn chọn: ", ys);

        const rs = document.createElement("strong");
        rs.className = "ans-correct";
        rs.textContent = formatCorrectLabel(q);
        const rSpan = document.createElement("span");
        rSpan.append("Đáp án đúng: ", rs);

        compare.appendChild(ySpan);
        compare.appendChild(rSpan);
        expBox.appendChild(compare);

        const p = document.createElement("p");
        p.className = "exp-text";
        p.textContent = q.explanation || "";
        expBox.appendChild(p);
        card.appendChild(expBox);
      }

      frag.appendChild(card);
    });

    containerEl.innerHTML = "";
    containerEl.appendChild(frag);
  }

  function renderExam2Pane() {
    if (cache.exam2Questions.length === 0) return;
    renderTextExamCards(el.exam2Pane, "exam2", cache.exam2Questions, "exam2-q");
  }

  function renderExam3Pane() {
    const ex3 = stores.exams.exam3;
    el.chkExam3InScope.checked = Boolean(ex3.inScopeOnly);

    const pool = getExam3Pool(ex3.inScopeOnly);
    const qs = getExam3Questions();
    el.exam3PoolNote.textContent = `(Kho lọc hiện có ${pool.length} câu)`;

    if (pool.length === 0) {
      el.exam3Notice.hidden = false;
      el.exam3Notice.textContent = "Ngân hàng lọc hiện có 0 câu. Hãy bỏ tick lọc phạm vi hoặc kiểm tra pdf_bank.json.";
      el.exam3QuestionList.innerHTML = "";
      return;
    }

    if (pool.length < EXAM3_TARGET_COUNT) {
      el.exam3Notice.hidden = false;
      el.exam3Notice.textContent = `Ngân hàng lọc hiện có ${pool.length} câu — đề Random tự động lấy toàn bộ ${qs.length} câu.`;
    } else {
      el.exam3Notice.hidden = true;
    }

    renderTextExamCards(el.exam3QuestionList, "exam3", qs, "exam3-q");
  }

  function renderExam4Pane() {
    const ex4 = stores.exams.exam4;
    const mode = ex4.exam4Mode || "hybrid";
    el.btnExam4ModeHybrid.classList.toggle("active", mode === "hybrid");
    el.btnExam4ModeCalc.classList.toggle("active", mode === "calc");
    el.btnExam4ModeAll.classList.toggle("active", mode === "all");

    const qs = getExam4Questions();
    const genCnt = qs.filter((q) => q.originBadge === "Sinh tự động").length;
    const aiCnt = qs.filter((q) => q.originBadge === "AI Lý thuyết").length;
    const pdfCnt = qs.filter((q) => q.originBadge === "Ngân hàng PDF").length;
    el.exam4QuotaBar.textContent =
      `Tỷ trọng chuẩn CK (${qs.length} câu / 45'): Đầu Ch2 (4) · Đồng bộ (8) · Bộ nhớ (10) · Vào/Ra (10) · File (8) | ` +
      `Nguồn: ${genCnt} Sinh tự động · ${aiCnt} AI Lý thuyết` +
      (pdfCnt > 0 ? ` · ${pdfCnt} PDF` : "");

    renderTextExamCards(el.exam4QuestionList, "exam4", qs, "exam4-q");
  }

  function isExamQuestionMulti(examId, qNum) {
    const idx = Number(qNum) - 1;
    if (examId === "exam2") {
      const q = cache.exam2Questions[idx];
      return Boolean(q && q.multi);
    }
    if (examId === "exam3") {
      const q = getExam3Questions()[idx];
      return Boolean(q && q.multi);
    }
    if (examId === "exam4") {
      const q = getExam4Questions()[idx];
      return Boolean(q && q.multi);
    }
    return Boolean(stores.exams.exam1.multiMode[String(qNum)]);
  }

  // ===== EXAM INTERACTIONS =====
  function selectExamOption(qKey, opt) {
    const ex = getActiveExamState();
    if (ex.submitted) return;

    const current = getSelected(ex.answers, qKey);
    const isMulti = isExamQuestionMulti(activeExamId, qKey);

    if (isMulti) {
      const next = current.includes(opt)
        ? current.filter((x) => x !== opt)
        : normalizeOptionList([...current, opt]);
      if (next.length > 0) ex.answers[qKey] = next;
      else delete ex.answers[qKey];
    } else {
      if (current.length === 1 && current[0] === opt) delete ex.answers[qKey];
      else ex.answers[qKey] = [opt];
    }

    if (ex.answers[qKey] && ex.answers[qKey].length > 0) {
      maybeStartTimerOnFirstAnswer();
    }

    saveExam(activeExamId);
    renderAnswerSheet();
    if (activeExamId === "exam2") renderExam2Pane();
    else if (activeExamId === "exam3") renderExam3Pane();
    else if (activeExamId === "exam4") renderExam4Pane();
  }

  function toggleExamFlag(qKey) {
    const ex = getActiveExamState();
    if (ex.submitted) return;
    if (ex.flags[qKey]) delete ex.flags[qKey];
    else ex.flags[qKey] = true;
    saveExam(activeExamId);
    renderAnswerSheet();
    if (activeExamId === "exam2") renderExam2Pane();
    else if (activeExamId === "exam3") renderExam3Pane();
    else if (activeExamId === "exam4") renderExam4Pane();
  }

  async function submitActiveExam() {
    const ex = getActiveExamState();
    if (ex.submitted) return;

    const items = getActiveExamItems();
    if (!items || items.length === 0) {
      showToast("Chưa có dữ liệu đáp án để chấm bài.");
      return;
    }

    const total = items.length;
    const answered = countAnswered(ex.answers, total);
    const unanswered = total - answered;
    const msg =
      unanswered > 0
        ? `Bạn đã làm ${answered}/${total} câu (còn ${unanswered} câu chưa chọn).\nNộp bài và chấm điểm ngay?`
        : `Bạn đã hoàn thành ${total}/${total} câu.\nNộp bài và xem kết quả ngay?`;
    if (!window.confirm(msg)) return;

    stopTimerLoop();
    ex.timerRunning = false;
    ex.submitted = true;
    ex.elapsedSeconds = Math.max(0, DEFAULT_DURATION_SEC - ex.remainingSeconds);
    ex.filter = "all";
    ex.expandedExp = {};

    const summary = computeExamSummary(activeExamId);
    summary.details.forEach((ev) => {
      if (ev.status !== "correct") ex.expandedExp[String(ev.qNum)] = true;
    });

    saveExam(activeExamId);
    renderAnswerSheet();
    if (activeExamId === "exam2") renderExam2Pane();
    else if (activeExamId === "exam3") renderExam3Pane();
    else if (activeExamId === "exam4") renderExam4Pane();
    showToast(`Đã nộp bài! Kết quả: ${summary.correct}/${summary.total} (${summary.scoreTen.toFixed(2)} điểm)`);
  }

  function resetActiveExam() {
    const ex = getActiveExamState();
    const msg = ex.submitted
      ? "Bắt đầu lượt thi mới? Kết quả hiện tại sẽ bị xóa và đồng hồ về 45:00."
      : "Xóa toàn bộ đáp án của đề này và đặt lại đồng hồ về 45:00?";
    if (!window.confirm(msg)) return;

    stopTimerLoop();
    closeReviewModal();

    if (activeExamId === "exam3") {
      const keepIds = ex.questionIds.slice();
      const keepScope = ex.inScopeOnly;
      const fresh = createDefaultExamState("exam3");
      fresh.inScopeOnly = keepScope;
      fresh.questionIds = keepIds;
      stores.exams.exam3 = fresh;
      getExam3Questions().forEach((q, idx) => {
        if (q.multi) fresh.multiMode[String(idx + 1)] = true;
      });
      fresh.multiDefaultsApplied = true;
      saveExam("exam3");
      renderExam3Pane();
    } else if (activeExamId === "exam4") {
      const keepQs = getExam4Questions();
      const keepMode = ex.exam4Mode || "hybrid";
      const fresh = createDefaultExamState("exam4");
      fresh.exam4Mode = keepMode;
      fresh.questions = keepQs;
      keepQs.forEach((q, idx) => {
        if (q.multi) fresh.multiMode[String(idx + 1)] = true;
      });
      fresh.multiDefaultsApplied = true;
      stores.exams.exam4 = fresh;
      saveExam("exam4");
      renderExam4Pane();
    } else {
      const keepView = ex.viewMode;
      const keepIdx = ex.currentImageIndex;
      const fresh = createDefaultExamState(activeExamId);
      fresh.viewMode = keepView;
      fresh.currentImageIndex = keepIdx;
      stores.exams[activeExamId] = fresh;
      applyDefaultMultiModes(activeExamId);
      saveExam(activeExamId);
      if (activeExamId === "exam2") renderExam2Pane();
    }

    renderAnswerSheet();
    showToast("Đã làm mới bài thi · Đồng hồ chờ ở 45:00!");
  }

  async function copyActiveAnswers() {
    const ex = getActiveExamState();
    const total = getActiveExamTotal();
    const parts = [];
    for (let q = 1; q <= total; q++) {
      const sel = getSelected(ex.answers, q);
      parts.push(`${q}:${sel.length > 0 ? sel.join(",") : "-"}`);
    }
    const text = parts.join(" | ");
    const answered = countAnswered(ex.answers, total);

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      showToast(`Đã copy bài làm (${answered}/${total} câu) vào clipboard!`);
    } catch {
      window.prompt("Copy chuỗi bài làm bên dưới:", text);
    }
  }

  // ===== EXAM 1 IMAGE GALLERY =====
  function renderExam1ImagesUI() {
    const imgs = cache.exam1Images;
    if (imgs.length === 0) return;

    const ex1 = stores.exams.exam1;
    const isSingle = ex1.viewMode === "single";
    el.btnModeScroll.classList.toggle("active", !isSingle);
    el.btnModeSingle.classList.toggle("active", isSingle);
    el.scrollContainer.hidden = isSingle;
    el.singleToolbar.hidden = !isSingle;
    el.singleContainer.hidden = !isSingle;

    if (isSingle) renderExam1SingleImage();
  }

  function populateExam1Gallery(scrollEl, selectEl, counterEl) {
    const imgs = cache.exam1Images;
    const frag = document.createDocumentFragment();
    imgs.forEach((src, index) => {
      const fig = document.createElement("figure");
      fig.className = "scroll-item";

      const img = document.createElement("img");
      img.src = src;
      img.alt = `Đề thi Nguyên lý Hệ điều hành - Ảnh ${index + 1}/${imgs.length}`;
      img.decoding = "async";
      img.loading = index < 2 ? "eager" : "lazy";
      img.addEventListener("click", () => openLightbox(index));

      const ov = document.createElement("div");
      ov.className = "scroll-item-overlay";
      const badge = document.createElement("span");
      badge.className = "image-badge";
      badge.textContent = `Ảnh ${index + 1}/${imgs.length}`;
      const zb = document.createElement("button");
      zb.type = "button";
      zb.className = "zoom-chip";
      zb.textContent = "Phóng to";
      zb.addEventListener("click", () => openLightbox(index));

      ov.appendChild(badge);
      ov.appendChild(zb);
      fig.appendChild(img);
      fig.appendChild(ov);
      frag.appendChild(fig);
    });
    scrollEl.innerHTML = "";
    scrollEl.appendChild(frag);

    const optFrag = document.createDocumentFragment();
    imgs.forEach((_, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = `Ảnh ${idx + 1}`;
      optFrag.appendChild(opt);
    });
    selectEl.innerHTML = "";
    selectEl.appendChild(optFrag);
    counterEl.textContent = `/ ${imgs.length}`;
  }

  function renderExam1SingleImage() {
    const imgs = cache.exam1Images;
    if (imgs.length === 0) return;
    const ex1 = stores.exams.exam1;
    const safe = Math.max(0, Math.min(imgs.length - 1, ex1.currentImageIndex));
    ex1.currentImageIndex = safe;
    el.singleImage.src = imgs[safe];
    el.singleImageLabel.textContent = `Ảnh ${safe + 1} / ${imgs.length}`;
    el.pageSelect.value = String(safe);
    el.btnPrevImg.disabled = safe === 0;
    el.btnNextImg.disabled = safe === imgs.length - 1;
  }

  function goToExam1SingleImage(nextIdx) {
    const imgs = cache.exam1Images;
    if (imgs.length === 0) return;
    const clamped = Math.max(0, Math.min(imgs.length - 1, nextIdx));
    if (clamped === stores.exams.exam1.currentImageIndex) return;
    stores.exams.exam1.currentImageIndex = clamped;
    saveExam("exam1");
    renderExam1SingleImage();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ===== STUDY MODE 1: ÔN ĐỀ 1 (30 CÂU ẢNH) =====
  function renderStudyExam1ImageMode() {
    const st = stores.study.exam1;
    const isSingle = st.imgMode === "single";
    el.btnStudyImgScroll.classList.toggle("active", !isSingle);
    el.btnStudyImgSingle.classList.toggle("active", isSingle);
    el.studyScrollGallery.hidden = isSingle;
    el.studySingleToolbar.hidden = !isSingle;
    el.studySingleViewer.hidden = !isSingle;

    if (isSingle && cache.exam1Images.length > 0) {
      const safe = Math.max(0, Math.min(cache.exam1Images.length - 1, st.imgIndex || 0));
      st.imgIndex = safe;
      el.studySingleImg.src = cache.exam1Images[safe];
      el.studySingleImgLabel.textContent = `Ảnh ${safe + 1} / ${cache.exam1Images.length}`;
      el.studyPageSelect.value = String(safe);
      el.btnStudyPrevImg.disabled = safe === 0;
      el.btnStudyNextImg.disabled = safe === cache.exam1Images.length - 1;
    }
  }

  function renderStudyExam1Sheet() {
    if (!cache.exam1Key) return;
    const st = stores.study.exam1;

    let done = 0;
    let correct = 0;
    for (let q = 1; q <= 30; q++) {
      const k = String(q);
      if (st.checked[k]) {
        done++;
        if (evaluateAnswer(getSelected(st.selected, q), cache.exam1Key[k]) === "correct") correct++;
      }
    }
    el.studyExam1Stats.textContent = `Ôn tập Đề 1 · Đã làm ${done}/30 · Đúng ${correct}`;

    let allRevealed = true;
    for (let q = 1; q <= 30; q++) {
      if (!st.revealed[String(q)]) {
        allRevealed = false;
        break;
      }
    }
    el.btnStudyExam1RevealAll.textContent = allRevealed ? "Ẩn tất cả Đ/A" : "Hiện tất cả Đ/A";

    const frag = document.createDocumentFragment();
    for (let q = 1; q <= 30; q++) {
      const qKey = String(q);
      const key = cache.exam1Key[qKey];
      if (!key) continue;

      const selected = getSelected(st.selected, q);
      const isChecked = Boolean(st.checked[qKey]);
      const isRevealed = Boolean(st.revealed[qKey]) || isChecked;
      const status = isChecked ? evaluateAnswer(selected, key) : "pending";

      const row = document.createElement("div");
      row.className = "answer-row";
      if (key.multi) row.classList.add("is-multi");
      if (isChecked) row.classList.add(`grade-${status}`);

      const mainRow = document.createElement("div");
      mainRow.className = "answer-row-main";

      const numSpan = document.createElement("span");
      numSpan.className = "q-num-btn";
      numSpan.textContent = `C${String(q).padStart(2, "0")}`;
      mainRow.appendChild(numSpan);

      const optsWrap = document.createElement("div");
      optsWrap.className = "q-options";
      const anyAccepted = isAnyOptionAccepted(key);

      OPTIONS.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "opt-btn";
        btn.textContent = opt;
        const isSel = selected.includes(opt);
        const isInCorr = key.correct.includes(opt);

        if (isChecked) {
          btn.disabled = true;
          if (isSel && isInCorr) btn.classList.add("opt-correct");
          else if (isSel && !isInCorr) btn.classList.add("opt-wrong");
          else if (!isSel && isInCorr) btn.classList.add(anyAccepted ? "opt-any-correct" : "opt-missed-correct");
        } else {
          if (isSel) btn.classList.add("selected");
          if (isRevealed && isInCorr) btn.classList.add(anyAccepted ? "opt-any-correct" : "opt-missed-correct");
          btn.dataset.action = "se1-select";
          btn.dataset.question = qKey;
          btn.dataset.option = opt;
        }
        optsWrap.appendChild(btn);
      });
      mainRow.appendChild(optsWrap);

      const toolsWrap = document.createElement("div");
      toolsWrap.className = "q-tools";

      if (key.multi && !isChecked && selected.length > 0) {
        const chkBtn = document.createElement("button");
        chkBtn.type = "button";
        chkBtn.className = "exp-toggle-btn badge-neutral";
        chkBtn.dataset.action = "se1-check";
        chkBtn.dataset.question = qKey;
        chkBtn.textContent = "Chấm";
        toolsWrap.appendChild(chkBtn);
      }

      const expBtn = document.createElement("button");
      expBtn.type = "button";
      expBtn.className = `exp-toggle-btn ${
        isChecked ? `badge-${status}` : "badge-neutral"
      }`;
      expBtn.dataset.action = isChecked ? "se1-retry" : "se1-reveal";
      expBtn.dataset.question = qKey;
      expBtn.textContent = isChecked
        ? status === "correct"
          ? "✓ Lại"
          : "✕ Lại"
        : isRevealed
        ? "Ẩn Đ/A"
        : "Lời giải";
      toolsWrap.appendChild(expBtn);

      mainRow.appendChild(toolsWrap);
      row.appendChild(mainRow);

      if (isRevealed) {
        row.appendChild(buildExplanationNode({ qNum: q, status, selected, key }, false));
      }

      frag.appendChild(row);
    }

    el.studyExam1AnswerList.innerHTML = "";
    el.studyExam1AnswerList.appendChild(frag);
  }

  // ===== STUDY MODE 2: TEXT DECKS (SLIDES / MOODLE / PDF BANK / AI) =====
  function isStudyAiCalcMode() {
    return activeStudyDeck === "ai" && stores.study.ai.subMode === "calc";
  }

  function generateStudyAiCalcBatch(chapterChoice, countChoice) {
    const genApi = window.NLHDHGenerator;
    if (!genApi) return [];
    const cnt = Number(countChoice) || 10;
    let items = [];
    if (chapterChoice === "all") {
      // Chia đều theo 5 chương
      const chapters = Object.keys(EXAM4_QUOTA_FINAL);
      const qMap = {};
      const base = Math.floor(cnt / chapters.length);
      let rem = cnt % chapters.length;
      fisherYates(chapters).forEach((ch) => {
        qMap[ch] = base + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
      });
      items = genApi.generateByChapterQuota(qMap);
    } else {
      items = genApi.generateForChapter(chapterChoice, cnt);
      items.forEach((q, idx) => {
        q.id = `calc_${idx + 1}`;
      });
    }
    return items.map((q, idx) => ({
      ...cloneQuestionWithBadge(q, "Sinh tự động"),
      id: idx + 1,
    }));
  }

  function ensureStudyAiCalcReady() {
    const st = stores.study.ai;
    if (!Array.isArray(st.calcQuestions) || st.calcQuestions.length === 0) {
      st.calcQuestions = generateStudyAiCalcBatch(st.calcChapter || "all", st.calcCount || 10);
      st.calcSelected = {};
      st.calcChecked = {};
      st.calcRevealed = {};
      saveStudy("ai");
    }
  }

  function getActiveStudyRaw() {
    if (activeStudyDeck === "moodle") return cache.exam2Questions;
    if (activeStudyDeck === "pdf") return cache.pdfBank;
    if (activeStudyDeck === "ai") {
      if (isStudyAiCalcMode()) {
        ensureStudyAiCalcReady();
        return stores.study.ai.calcQuestions;
      }
      return cache.aiBank.map((q) => ({ ...q, originBadge: "AI Lý thuyết" }));
    }
    return cache.studySlides;
  }

  function getStudyProgressMaps(st) {
    if (isStudyAiCalcMode()) {
      return {
        selected: st.calcSelected,
        checked: st.calcChecked,
        revealed: st.calcRevealed,
      };
    }
    return {
      selected: st.selected,
      checked: st.checked,
      revealed: st.revealed,
    };
  }

  function getOrderedStudyList() {
    const raw = getActiveStudyRaw();
    const st = stores.study[activeStudyDeck];
    if (isStudyAiCalcMode()) return raw;
    if (!Array.isArray(st.order) || st.order.length !== raw.length) return raw;
    const byId = new Map(raw.map((q) => [q.id, q]));
    const ordered = st.order.map((id) => byId.get(id)).filter(Boolean);
    return ordered.length === raw.length ? ordered : raw;
  }

  function getStudyItemStatus(q, st) {
    const maps = getStudyProgressMaps(st);
    const k = String(q.id);
    if (!maps.checked[k]) return "pending";
    return evaluateAnswer(getSelected(maps.selected, q.id), q);
  }

  function getFilteredStudyList() {
    const st = stores.study[activeStudyDeck];
    const ordered = getOrderedStudyList();

    if (activeStudyDeck === "pdf") {
      const query = (st.searchQuery || "").trim().toLowerCase();
      return ordered.filter((q) => {
        if (st.chapterFilter && st.chapterFilter !== "all" && q.chapter !== st.chapterFilter) {
          return false;
        }
        if (query) {
          const hay = (q.question + " " + Object.values(q.options || {}).join(" ") + " " + (q.chapter || "")).toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      });
    }

    if (isStudyAiCalcMode()) {
      return ordered.filter((q) => {
        const status = getStudyItemStatus(q, st);
        if (st.statusFilter === "pending" && status !== "pending") return false;
        if (st.statusFilter === "correct" && status !== "correct") return false;
        if (st.statusFilter === "wrong" && status !== "wrong") return false;
        return true;
      });
    }

    return ordered.filter((q) => {
      const topicOrChapter = q.topic || q.chapter;
      if (st.topicFilter !== "all" && topicOrChapter !== st.topicFilter) return false;
      const status = getStudyItemStatus(q, st);
      if (st.statusFilter === "pending" && status !== "pending") return false;
      if (st.statusFilter === "correct" && status !== "correct") return false;
      if (st.statusFilter === "wrong" && status !== "wrong") return false;
      return true;
    });
  }

  function renderStudyTextMode() {
    const isPdf = activeStudyDeck === "pdf";
    const isAi = activeStudyDeck === "ai";
    const isAiCalc = isStudyAiCalcMode();
    const raw = getActiveStudyRaw();
    const st = stores.study[activeStudyDeck];
    const maps = getStudyProgressMaps(st);

    el.studyViewSwitch.hidden = isPdf;
    el.btnStudyViewList.classList.toggle("active", studyViewMode === "list");
    el.btnStudyViewCard.classList.toggle("active", studyViewMode === "card");
    el.pdfControlsBox.hidden = !isPdf;
    el.aiStudyControls.hidden = !isAi;
    el.aiCalcBar.hidden = !isAiCalc;
    el.standardStudyFilters.hidden = isPdf;
    el.studyTopicSelect.parentElement.hidden = isAiCalc;
    el.btnStudyRevealPage.hidden = !isPdf;
    el.btnStudyShuffle.hidden = isPdf || isAiCalc;

    if (isAi) {
      el.btnAiSubTheory.classList.toggle("active", !isAiCalc);
      el.btnAiSubCalc.classList.toggle("active", isAiCalc);
      el.aiCalcChapterSelect.value = st.calcChapter || "all";
      el.aiCalcCountSelect.value = String(st.calcCount || 10);
    }

    if (activeStudyDeck === "moodle") {
      el.studyDeckTitle.textContent = `Ôn Đề 2: Moodle (${raw.length} câu)`;
      el.studyDeckSub.textContent = "Chọn đáp án để kiểm tra ngay & xem lời giải chi tiết · Không giới hạn thời gian";
    } else if (activeStudyDeck === "pdf") {
      el.studyDeckTitle.textContent = `Ôn Ngân hàng PDF (${raw.length} câu)`;
      el.studyDeckSub.textContent = "Lọc theo chương, tìm kiếm từ khóa realtime, phân trang 20 câu/trang · Hiện/ẩn đáp án từng câu";
    } else if (isAi) {
      el.studyDeckTitle.textContent = isAiCalc
        ? `Luyện sinh câu tính toán tự động (${raw.length} câu)`
        : `Ôn Kho AI Lý thuyết & Đọc code (${raw.length} câu)`;
      el.studyDeckSub.textContent = isAiCalc
        ? "Mỗi lần nhấn Sinh bộ bài mới sẽ tạo đề tính toán hoàn toàn mới kèm lời giải từng bước"
        : `${raw.length} câu chuyên sâu phân bổ theo 5 chương trọng tâm · Kiểm tra tức thì & hỗ trợ Flashcard`;
    } else {
      el.studyDeckTitle.textContent = `Ôn 22 câu chụp lớp — Slide (${raw.length} câu)`;
      el.studyDeckSub.textContent = "Chọn đáp án để kiểm tra ngay & xem lời giải chi tiết · Hỗ trợ chế độ Flashcard";
    }

    if (isPdf && cache.pdfError) {
      el.studyLoadingState.hidden = true;
      el.studyErrorState.hidden = false;
      el.studyErrorMessage.textContent = `Không tải được Ngân hàng PDF (${cache.pdfError}). Các đề khác vẫn hoạt động bình thường.`;
      el.studyQuestionList.innerHTML = "";
      el.pdfPaginationTop.hidden = true;
      el.pdfPaginationBottom.hidden = true;
      el.studyCardToolbar.hidden = true;
      return;
    }

    if (isAi && !isAiCalc && cache.aiError) {
      el.studyLoadingState.hidden = true;
      el.studyErrorState.hidden = false;
      el.studyErrorMessage.textContent = `Không tải được kho câu hỏi AI (${cache.aiError}). Bạn vẫn có thể chuyển sang tab Luyện sinh câu tính toán!`;
      el.studyQuestionList.innerHTML = "";
      el.studyCardToolbar.hidden = true;
      return;
    }

    el.studyErrorState.hidden = true;
    if (raw.length === 0) {
      el.studyLoadingState.hidden = false;
      el.studyQuestionList.innerHTML = "";
      return;
    }
    el.studyLoadingState.hidden = true;

    // Thống kê tổng
    let correct = 0;
    let wrong = 0;
    let pending = 0;
    const topics = [];
    const chCounts = {};
    raw.forEach((q) => {
      const tName = q.topic || q.chapter;
      if (tName && !topics.includes(tName)) topics.push(tName);
      if (q.chapter) chCounts[q.chapter] = (chCounts[q.chapter] || 0) + 1;
      const status = getStudyItemStatus(q, st);
      if (status === "correct") correct++;
      else if (status === "wrong") wrong++;
      else pending++;
    });

    const done = correct + wrong;
    const acc = done > 0 ? Math.round((correct / done) * 100) : 0;
    el.studyProgressText.textContent = `Đã ôn: ${done}/${raw.length}`;
    el.studyAccuracyText.textContent = `Chính xác: ${acc}%`;
    el.studyProgressFill.style.width = `${(done / raw.length) * 100}%`;
    el.studyStatCorrect.textContent = String(correct);
    el.studyStatWrong.textContent = String(wrong);
    el.studyStatPending.textContent = String(pending);

    const filtered = getFilteredStudyList();

    if (isPdf) {
      if (st.chapterFilter && st.chapterFilter !== "all" && !PDF_CHAPTERS.includes(st.chapterFilter)) {
        st.chapterFilter = "all";
        saveStudy("pdf");
      }
      // Render chapter filter bar (6 nhóm + Tất cả)
      el.pdfMatchCount.textContent = `${filtered.length} câu khớp`;
      if (el.pdfSearchInput.value !== (st.searchQuery || "")) {
        el.pdfSearchInput.value = st.searchQuery || "";
      }

      const chFrag = document.createDocumentFragment();
      const chPills = [{ id: "all", label: `Tất cả (${raw.length})` }];
      PDF_CHAPTERS.forEach((ch) => {
        chPills.push({ id: ch, label: `${ch} (${chCounts[ch] || 0})` });
      });
      chPills.forEach((p) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "filter-pill";
        if ((st.chapterFilter || "all") === p.id) b.classList.add("active");
        b.dataset.pdfChapter = p.id;
        b.textContent = p.label;
        chFrag.appendChild(b);
      });
      el.pdfChapterFilters.innerHTML = "";
      el.pdfChapterFilters.appendChild(chFrag);
    } else {
      // Status pills + Topic dropdown
      const pills = [
        { id: "all", label: `Tất cả (${raw.length})` },
        { id: "pending", label: `Chưa làm (${pending})` },
        { id: "wrong", label: `Làm sai (${wrong})` },
        { id: "correct", label: `Đúng (${correct})` },
      ];
      const fFrag = document.createDocumentFragment();
      pills.forEach((p) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "filter-pill";
        if (st.statusFilter === p.id) b.classList.add("active");
        b.dataset.studyFilter = p.id;
        b.textContent = p.label;
        fFrag.appendChild(b);
      });
      el.studyStatusFilters.innerHTML = "";
      el.studyStatusFilters.appendChild(fFrag);

      if (st.topicFilter !== "all" && !topics.includes(st.topicFilter)) st.topicFilter = "all";
      const tFrag = document.createDocumentFragment();
      const allOpt = document.createElement("option");
      allOpt.value = "all";
      allOpt.textContent = `Tất cả chủ đề (${topics.length})`;
      tFrag.appendChild(allOpt);
      topics.forEach((t) => {
        const o = document.createElement("option");
        o.value = t;
        o.textContent = t;
        tFrag.appendChild(o);
      });
      el.studyTopicSelect.innerHTML = "";
      el.studyTopicSelect.appendChild(tFrag);
      el.studyTopicSelect.value = st.topicFilter;
    }

    if (filtered.length === 0) {
      el.pdfPaginationTop.hidden = true;
      el.pdfPaginationBottom.hidden = true;
      el.studyCardToolbar.hidden = true;
      el.studyQuestionList.innerHTML = "";
      const emptyBox = document.createElement("div");
      emptyBox.className = "state-box";
      const ep = document.createElement("p");
      ep.textContent = "Không tìm thấy câu hỏi nào khớp với bộ lọc hiện tại.";
      emptyBox.appendChild(ep);
      el.studyQuestionList.appendChild(emptyBox);
      return;
    }

    let toRender = filtered;
    if (isPdf) {
      el.studyCardToolbar.hidden = true;
      const totalPages = Math.max(1, Math.ceil(filtered.length / PDF_PAGE_SIZE));
      st.page = Math.max(1, Math.min(totalPages, st.page || 1));
      const start = (st.page - 1) * PDF_PAGE_SIZE;
      toRender = filtered.slice(start, start + PDF_PAGE_SIZE);

      const pageText = `Trang ${st.page} / ${totalPages} (Hiển thị câu ${start + 1}–${start + toRender.length} / ${filtered.length})`;
      el.pdfPaginationTop.hidden = false;
      el.pdfPaginationBottom.hidden = false;
      el.pdfPageInfoTop.textContent = pageText;
      el.pdfPageInfoBottom.textContent = pageText;
      el.btnPdfPrevTop.disabled = el.btnPdfPrevBottom.disabled = st.page <= 1;
      el.btnPdfNextTop.disabled = el.btnPdfNextBottom.disabled = st.page >= totalPages;

      const allPageRevealed = toRender.every((q) => Boolean(st.revealed[String(q.id)] || st.checked[String(q.id)]));
      el.btnStudyRevealPage.textContent = allPageRevealed
        ? "Ẩn tất cả Đ/A trang này"
        : "Hiện tất cả Đ/A trang này";
    } else if (studyViewMode === "card") {
      el.pdfPaginationTop.hidden = true;
      el.pdfPaginationBottom.hidden = true;
      st.cardIndex = Math.max(0, Math.min(filtered.length - 1, st.cardIndex || 0));
      el.studyCardToolbar.hidden = false;
      el.studyCardCounter.textContent = `Câu ${st.cardIndex + 1} / ${filtered.length}`;
      el.btnStudyPrev.disabled = st.cardIndex === 0;
      el.btnStudyNext.disabled = st.cardIndex === filtered.length - 1;
      toRender = [filtered[st.cardIndex]];
    } else {
      el.pdfPaginationTop.hidden = true;
      el.pdfPaginationBottom.hidden = true;
      el.studyCardToolbar.hidden = true;
    }

    const listFrag = document.createDocumentFragment();
    toRender.forEach((q) => {
      const qKey = String(q.id);
      const selected = getSelected(maps.selected, q.id);
      const isChecked = Boolean(maps.checked[qKey]);
      const isRevealed = Boolean(maps.revealed[qKey]) || isChecked;
      const status = isChecked ? evaluateAnswer(selected, q) : "pending";

      const card = document.createElement("article");
      card.className = "q-card";
      if (q.multi) card.classList.add("is-multi");
      if (isChecked) card.classList.add(`grade-${status}`);

      const header = document.createElement("div");
      header.className = "q-card-header";

      const badges = document.createElement("div");
      badges.className = "q-card-badges";

      const numBadge = document.createElement("span");
      numBadge.className = "q-card-num";
      numBadge.textContent = `Câu ${q.id}`;
      badges.appendChild(numBadge);

      if (q.originBadge) {
        const ob = document.createElement("span");
        ob.className = "origin-badge";
        if (q.originBadge === "Sinh tự động") ob.classList.add("origin-gen");
        else if (q.originBadge === "AI Lý thuyết") ob.classList.add("origin-ai");
        else ob.classList.add("origin-pdf");
        ob.textContent = q.originBadge;
        badges.appendChild(ob);
      }

      const labelTopic = q.chapter || q.topic;
      if (labelTopic) {
        const topic = document.createElement("span");
        topic.className = "topic-pill";
        if (q.inScope === false) topic.classList.add("out-of-scope");
        topic.textContent = labelTopic;
        badges.appendChild(topic);
      }

      if (q.multi) {
        const mt = document.createElement("span");
        mt.className = "q-multi-tag";
        mt.textContent = "Chọn nhiều đáp án";
        badges.appendChild(mt);
      }
      header.appendChild(badges);

      if (isChecked) {
        const sb = document.createElement("span");
        sb.className = `exp-toggle-btn badge-${status}`;
        sb.textContent = status === "correct" ? "✓ Chính xác" : "✕ Chưa đúng";
        header.appendChild(sb);
      }
      card.appendChild(header);

      const qText = document.createElement("p");
      qText.className = "q-card-text";
      qText.textContent = q.question;
      card.appendChild(qText);

      if (q.table) card.appendChild(buildDataTableElement(q.table));

      const optsWrap = document.createElement("div");
      optsWrap.className = "q-card-options";

      OPTIONS.forEach((opt) => {
        if (!q.options || typeof q.options[opt] !== "string") return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "text-opt-btn";
        const isSel = selected.includes(opt);
        const isInCorr = q.correct.includes(opt);

        if (isChecked) {
          btn.disabled = true;
          if (isSel && isInCorr) btn.classList.add("opt-correct");
          else if (isSel && !isInCorr) btn.classList.add("opt-wrong");
          else if (!isSel && isInCorr) btn.classList.add("opt-missed-correct");
        } else {
          if (isSel) btn.classList.add("selected");
          if (isRevealed && isInCorr) btn.classList.add("opt-missed-correct");
          btn.dataset.action = "study-select";
          btn.dataset.question = qKey;
          btn.dataset.option = opt;
        }

        const letter = document.createElement("span");
        letter.className = "text-opt-letter";
        letter.textContent = opt;

        const body = document.createElement("span");
        body.className = "text-opt-body";
        body.textContent = q.options[opt];

        btn.appendChild(letter);
        btn.appendChild(body);
        optsWrap.appendChild(btn);
      });
      card.appendChild(optsWrap);

      const actions = document.createElement("div");
      actions.className = "q-card-actions";

      if (q.multi && !isChecked) {
        const chkBtn = document.createElement("button");
        chkBtn.type = "button";
        chkBtn.className = "btn btn-primary btn-sm";
        chkBtn.disabled = selected.length === 0;
        chkBtn.dataset.action = "study-check";
        chkBtn.dataset.question = qKey;
        chkBtn.textContent = "Kiểm tra đáp án";
        actions.appendChild(chkBtn);
      }

      if (!isChecked) {
        const revBtn = document.createElement("button");
        revBtn.type = "button";
        revBtn.className = "btn btn-secondary btn-sm";
        revBtn.dataset.action = "study-reveal";
        revBtn.dataset.question = qKey;
        revBtn.textContent = isRevealed ? "Ẩn đáp án" : "Hiện đáp án";
        actions.appendChild(revBtn);
      } else {
        const retryBtn = document.createElement("button");
        retryBtn.type = "button";
        retryBtn.className = "btn btn-secondary btn-sm";
        retryBtn.dataset.action = "study-retry";
        retryBtn.dataset.question = qKey;
        retryBtn.textContent = "Làm lại câu này";
        actions.appendChild(retryBtn);
      }

      card.appendChild(actions);

      if (isRevealed) {
        const expBox = document.createElement("div");
        expBox.className = "card-explanation-box";

        const compare = document.createElement("div");
        compare.className = "exp-compare";
        if (isChecked) {
          const ys = document.createElement("strong");
          ys.textContent = selected.join(", ");
          ys.className = status === "correct" ? "ans-correct" : "ans-wrong";
          const ySpan = document.createElement("span");
          ySpan.append("Bạn chọn: ", ys);
          compare.appendChild(ySpan);
        }
        const rs = document.createElement("strong");
        rs.className = "ans-correct";
        rs.textContent = formatCorrectLabel(q);
        const rSpan = document.createElement("span");
        rSpan.append("Đáp án đúng: ", rs);
        compare.appendChild(rSpan);
        expBox.appendChild(compare);

        const p = document.createElement("p");
        p.className = "exp-text";
        p.textContent = q.explanation || "";
        expBox.appendChild(p);
        card.appendChild(expBox);
      }

      listFrag.appendChild(card);
    });

    el.studyQuestionList.innerHTML = "";
    el.studyQuestionList.appendChild(listFrag);
  }

  // ===== DATA LOADERS (ALL WRAPPED IN TRY/CATCH) =====
  async function loadExam1Data() {
    if (cache.exam1Images.length > 0 && cache.exam1Key) {
      applyDefaultMultiModes("exam1");
      return true;
    }
    try {
      const [mRes, aRes] = await Promise.all([
        fetch(URLS.exam1Manifest, { cache: "no-cache" }),
        fetch(URLS.exam1Answers, { cache: "no-cache" }),
      ]);
      if (!mRes.ok) throw new Error(`manifest HTTP ${mRes.status}`);
      if (!aRes.ok) throw new Error(`answers HTTP ${aRes.status}`);
      const mData = await mRes.json();
      const imgs = Array.isArray(mData) ? mData : Array.isArray(mData.images) ? mData.images : [];
      if (imgs.length === 0) throw new Error("manifest.json trống");
      cache.exam1Images = imgs;
      cache.exam1Key = await aRes.json();
      applyDefaultMultiModes("exam1");
      populateExam1Gallery(el.scrollContainer, el.pageSelect, el.singleCounter);
      populateExam1Gallery(el.studyScrollGallery, el.studyPageSelect, el.studySingleCounter);
      return true;
    } catch (err) {
      throw err;
    }
  }

  async function loadExam2Data() {
    if (cache.exam2Questions.length > 0) {
      applyDefaultMultiModes("exam2");
      return true;
    }
    const res = await fetch(URLS.exam2Moodle, { cache: "no-cache" });
    if (!res.ok) throw new Error(`exam_moodle HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) throw new Error("exam_moodle.json trống");
    cache.exam2Questions = data;
    applyDefaultMultiModes("exam2");
    return true;
  }

  async function loadStudySlidesData() {
    if (cache.studySlides.length > 0) return true;
    const res = await fetch(URLS.studySlides, { cache: "no-cache" });
    if (!res.ok) throw new Error(`study_slides HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) throw new Error("study_slides.json trống");
    cache.studySlides = data;
    return true;
  }

  async function loadPdfBankData() {
    if (cache.pdfLoaded && cache.pdfBank.length > 0) return true;
    try {
      cache.pdfError = null;
      const res = await fetch(URLS.pdfBank, { cache: "no-cache" });
      if (!res.ok) throw new Error(`pdf_bank HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error("pdf_bank.json trống");
      cache.pdfBank = data;
      cache.pdfLoaded = true;
      el.tabCountPdf.textContent = `${data.length} câu`;
      el.badgeLandingPdf.textContent = `${data.length} câu →`;
      return true;
    } catch (err) {
      cache.pdfError = err.message;
      cache.pdfLoaded = false;
      return false;
    }
  }

  async function loadAiBankData() {
    if (cache.aiLoaded && cache.aiBank.length > 0) return true;
    try {
      cache.aiError = null;
      const res = await fetch(URLS.aiBank, { cache: "no-cache" });
      if (!res.ok) throw new Error(`ai_bank HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error("ai_bank.json trống");
      cache.aiBank = data;
      cache.aiLoaded = true;
      el.tabCountAi.textContent = `${data.length} + ∞`;
      el.badgeLandingAi.textContent = `${data.length} + ∞ →`;
      el.btnAiSubTheory.textContent = `${data.length} câu AI Lý thuyết & Đọc code`;
      el.subLandingExam4.textContent = `Sinh bài toán mới vô hạn + ${data.length} câu AI Lý thuyết · Giữ chuẩn tỷ trọng CK`;
      return true;
    } catch (err) {
      cache.aiError = err.message;
      cache.aiLoaded = false;
      return false;
    }
  }

  // ===== LANDING BADGES & ROUTER =====
  function updateLandingBadges() {
    const a1 = countAnswered(stores.exams.exam1.answers, 30);
    el.badgeLandingExam1.textContent = stores.exams.exam1.submitted
      ? "Đã nộp →"
      : a1 > 0
      ? `Đang làm ${a1}/30 →`
      : "45 phút →";

    const a2 = countAnswered(stores.exams.exam2.answers, 30);
    el.badgeLandingExam2.textContent = stores.exams.exam2.submitted
      ? "Đã nộp →"
      : a2 > 0
      ? `Đang làm ${a2}/30 →`
      : "45 phút →";

    const t3 = stores.exams.exam3.questionIds.length || 40;
    const a3 = countAnswered(stores.exams.exam3.answers, t3);
    el.badgeLandingExam3.textContent = stores.exams.exam3.submitted
      ? "Đã nộp →"
      : a3 > 0
      ? `Đang làm ${a3}/${t3} →`
      : "Random →";

    const t4 = stores.exams.exam4.questions.length || 40;
    const a4 = countAnswered(stores.exams.exam4.answers, t4);
    el.badgeLandingExam4.textContent = stores.exams.exam4.submitted
      ? "Đã nộp →"
      : a4 > 0
      ? `Đang làm ${a4}/${t4} →`
      : "AI Mới →";
  }

  function syncUrlHash() {
    let nextHash = "";
    if (currentView === "app") {
      nextHash = appMode === "exam" ? `#exam/${activeExamId}` : `#study/${activeStudyDeck}`;
    }
    if (window.location.hash !== nextHash) {
      history.replaceState(null, "", nextHash || window.location.pathname + window.location.search);
    }
  }

  function applyHashOnStartup() {
    const raw = (window.location.hash || "").replace(/^#/, "");
    if (!raw) {
      currentView = "landing";
      return;
    }
    const [mode, target] = raw.split("/");
    if (mode === "exam" && ["exam1", "exam2", "exam3", "exam4"].includes(target)) {
      currentView = "app";
      appMode = "exam";
      activeExamId = target;
    } else if (mode === "study" && ["exam1", "moodle", "slides", "pdf", "ai"].includes(target)) {
      currentView = "app";
      appMode = "study";
      activeStudyDeck = target;
    } else {
      currentView = "landing";
    }
  }

  async function renderShell() {
    const isLanding = currentView === "landing";
    const isExam = !isLanding && appMode === "exam";
    const isStudyExam1 = !isLanding && appMode === "study" && activeStudyDeck === "exam1";
    const isStudyText = !isLanding && appMode === "study" && activeStudyDeck !== "exam1";

    document.body.classList.toggle("view-landing", isLanding);
    document.body.classList.toggle("mode-exam", isExam);
    document.body.classList.toggle("mode-study", !isLanding && appMode === "study");

    el.landingView.hidden = !isLanding;
    el.appTopbar.hidden = isLanding;
    el.examWorkspace.hidden = !isExam;
    el.studyExam1Workspace.hidden = !isStudyExam1;
    el.studyWorkspace.hidden = !isStudyText;

    syncUrlHash();

    if (isLanding) {
      pauseAllExamTimers();
      closeDrawer();
      updateLandingBadges();
      return;
    }

    el.btnAppModeExam.classList.toggle("active", isExam);
    el.btnAppModeStudy.classList.toggle("active", !isExam);
    el.examSubbar.hidden = !isExam;
    el.studySubbar.hidden = isExam;

    if (isExam) {
      el.btnSelectExam1.classList.toggle("active", activeExamId === "exam1");
      el.btnSelectExam2.classList.toggle("active", activeExamId === "exam2");
      el.btnSelectExam3.classList.toggle("active", activeExamId === "exam3");
      el.btnSelectExam4.classList.toggle("active", activeExamId === "exam4");
      el.imgViewSwitch.hidden = activeExamId !== "exam1";

      el.examErrorState.hidden = true;
      el.exam1Pane.hidden = true;
      el.exam2Pane.hidden = true;
      el.exam3Pane.hidden = true;
      el.exam4Pane.hidden = true;
      el.examLoadingState.hidden = false;

      try {
        if (activeExamId === "exam1") {
          await loadExam1Data();
          el.examLoadingState.hidden = true;
          el.exam1Pane.hidden = false;
          renderExam1ImagesUI();
        } else if (activeExamId === "exam2") {
          await loadExam2Data();
          el.examLoadingState.hidden = true;
          el.exam2Pane.hidden = false;
          renderExam2Pane();
        } else if (activeExamId === "exam3") {
          const ok = await loadPdfBankData();
          el.examLoadingState.hidden = true;
          if (!ok) {
            el.examErrorState.hidden = false;
            el.examErrorMessage.textContent = `Không tải được Ngân hàng PDF (${cache.pdfError || "lỗi"}). Đề 1, Đề 2 và Đề 4 vẫn hoạt động bình thường.`;
          } else {
            ensureExam3Generated();
            el.exam3Pane.hidden = false;
            renderExam3Pane();
          }
        } else {
          // Đề 4: AI Sinh Động (Hybrid)
          await Promise.all([loadAiBankData(), loadPdfBankData()]);
          el.examLoadingState.hidden = true;
          if (!window.NLHDHGenerator) {
            el.examErrorState.hidden = false;
            el.examErrorMessage.textContent = "Không tải được module sinh câu hỏi generator.js.";
          } else {
            ensureExam4Generated();
            el.exam4Pane.hidden = false;
            renderExam4Pane();
          }
        }
      } catch (err) {
        el.examLoadingState.hidden = true;
        el.examErrorState.hidden = false;
        el.examErrorMessage.textContent = `Không thể tải đề (${err.message}). Hãy chạy qua local server hoặc GitHub Pages.`;
      }
      renderAnswerSheet();
      return;
    }

    // Study mode
    closeDrawer();
    el.btnSelectStudyExam1.classList.toggle("active", activeStudyDeck === "exam1");
    el.btnSelectStudyMoodle.classList.toggle("active", activeStudyDeck === "moodle");
    el.btnSelectStudySlides.classList.toggle("active", activeStudyDeck === "slides");
    el.btnSelectStudyPdf.classList.toggle("active", activeStudyDeck === "pdf");
    el.btnSelectStudyAi.classList.toggle("active", activeStudyDeck === "ai");

    if (isStudyExam1) {
      el.studyViewSwitch.hidden = true;
      try {
        await loadExam1Data();
        renderStudyExam1ImageMode();
        renderStudyExam1Sheet();
      } catch (err) {
        showToast(`Không tải được Đề 1 (${err.message})`);
      }
      return;
    }

    el.studyLoadingState.hidden = false;
    el.studyErrorState.hidden = true;
    try {
      if (activeStudyDeck === "moodle") await loadExam2Data();
      else if (activeStudyDeck === "slides") await loadStudySlidesData();
      else if (activeStudyDeck === "pdf") await loadPdfBankData();
      else if (activeStudyDeck === "ai") await loadAiBankData();
      el.studyLoadingState.hidden = true;
      renderStudyTextMode();
    } catch (err) {
      el.studyLoadingState.hidden = true;
      el.studyErrorState.hidden = false;
      el.studyErrorMessage.textContent = `Không thể tải dữ liệu ôn tập (${err.message}).`;
    }
  }

  // ===== REVIEW MODAL & LIGHTBOX =====
  function renderReviewModal() {
    const ex = getActiveExamState();
    const summary = computeExamSummary(activeExamId);
    if (!ex.submitted || !summary) return;

    el.reviewModalSub.textContent =
      `Tổng điểm: ${summary.correct}/${summary.total} (${summary.scoreTen.toFixed(2)} điểm) · ` +
      `Thời gian: ${formatTime(ex.elapsedSeconds)}`;

    const pills = [
      { id: "all", label: `Tất cả (${summary.total})` },
      { id: "wrong", label: `Câu sai (${summary.wrong})` },
      { id: "unanswered", label: `Chưa làm (${summary.unanswered})` },
      { id: "correct", label: `Câu đúng (${summary.correct})` },
    ];
    if (summary.outOfScopeTotal > 0) {
      pills.push({ id: "inScope", label: `Trong phạm vi (${summary.inScopeTotal})` });
      pills.push({ id: "outOfScope", label: `Ngoài phạm vi (${summary.outOfScopeTotal})` });
    }

    const fFrag = document.createDocumentFragment();
    pills.forEach((p) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "filter-pill";
      if (reviewModalFilter === p.id) b.classList.add("active");
      b.dataset.modalFilter = p.id;
      b.textContent = p.label;
      fFrag.appendChild(b);
    });
    el.reviewModalFilters.innerHTML = "";
    el.reviewModalFilters.appendChild(fFrag);

    const bFrag = document.createDocumentFragment();
    let shown = 0;
    summary.details.forEach((ev) => {
      if (reviewModalFilter === "wrong" && ev.status !== "wrong") return;
      if (reviewModalFilter === "unanswered" && ev.status !== "unanswered") return;
      if (reviewModalFilter === "correct" && ev.status !== "correct") return;
      if (reviewModalFilter === "inScope" && !ev.key.inScope) return;
      if (reviewModalFilter === "outOfScope" && ev.key.inScope) return;

      shown++;
      const card = document.createElement("article");
      card.className = `review-item-card grade-${ev.status}`;

      const top = document.createElement("div");
      top.className = "review-item-top";
      const title = document.createElement("div");
      title.className = "review-item-title";
      title.append(`Câu ${ev.qNum}`);

      const tp = document.createElement("span");
      tp.className = "topic-pill";
      if (!ev.key.inScope) tp.classList.add("out-of-scope");
      if (isAnyOptionAccepted(ev.key)) tp.classList.add("err-warning");
      tp.textContent = ev.key.topic || ev.key.chapter || "NLHĐH";
      title.appendChild(tp);

      const sb = document.createElement("span");
      sb.className = `exp-toggle-btn badge-${ev.status}`;
      sb.textContent = ev.status === "correct" ? "✓ Đúng" : ev.status === "wrong" ? "✕ Sai" : "— Chưa làm";

      top.appendChild(title);
      top.appendChild(sb);
      card.appendChild(top);

      const compare = document.createElement("div");
      compare.className = "exp-compare";
      const ys = document.createElement("strong");
      ys.textContent = ev.selected.length > 0 ? ev.selected.join(", ") : "Chưa chọn";
      if (ev.status === "correct") ys.className = "ans-correct";
      else if (ev.status === "wrong") ys.className = "ans-wrong";
      const ySpan = document.createElement("span");
      ySpan.append("Bạn chọn: ", ys);

      const rs = document.createElement("strong");
      rs.className = "ans-correct";
      rs.textContent = formatCorrectLabel(ev.key);
      const rSpan = document.createElement("span");
      rSpan.append("Đáp án đúng: ", rs);
      compare.appendChild(ySpan);
      compare.appendChild(rSpan);
      card.appendChild(compare);

      const p = document.createElement("p");
      p.className = "review-item-text";
      p.textContent = ev.key.explanation || "";
      card.appendChild(p);
      bFrag.appendChild(card);
    });

    el.reviewModalBody.innerHTML = "";
    if (shown === 0) {
      const em = document.createElement("div");
      em.className = "q-empty";
      em.textContent = "Không có câu nào trong bộ lọc này.";
      el.reviewModalBody.appendChild(em);
    } else {
      el.reviewModalBody.appendChild(bFrag);
    }
  }

  function openReviewModal() {
    if (!getActiveExamState().submitted) return;
    reviewModalFilter = "all";
    renderReviewModal();
    el.reviewModal.hidden = false;
    el.reviewModalBody.scrollTop = 0;
    document.body.style.overflow = "hidden";
  }

  function closeReviewModal() {
    if (el.reviewModal.hidden) return;
    el.reviewModal.hidden = true;
    if (el.lightbox.hidden && !el.sheetPane.classList.contains("is-open")) {
      document.body.style.overflow = "";
    }
  }

  function applyLightboxZoom() {
    el.lbZoomLevel.textContent = `${lightboxZoom}%`;
    if (lightboxZoom === 100) {
      el.lightboxImage.style.width = "";
      el.lightboxImage.style.maxWidth = "100%";
    } else {
      el.lightboxImage.style.maxWidth = "none";
      el.lightboxImage.style.width = `${lightboxZoom}%`;
    }
  }

  function renderLightboxImage() {
    const imgs = cache.exam1Images;
    if (imgs.length === 0) return;
    el.lightboxImage.src = imgs[lightboxIndex];
    el.lightboxTitle.textContent = `Ảnh ${lightboxIndex + 1} / ${imgs.length}`;
    el.btnLbPrev.disabled = lightboxIndex === 0;
    el.btnLbNext.disabled = lightboxIndex === imgs.length - 1;
    el.lightboxStage.scrollTop = 0;
    applyLightboxZoom();
  }

  function openLightbox(idx) {
    if (cache.exam1Images.length === 0) return;
    lightboxIndex = Math.max(0, Math.min(cache.exam1Images.length - 1, idx));
    lightboxZoom = 100;
    renderLightboxImage();
    el.lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (el.lightbox.hidden) return;
    el.lightbox.hidden = true;
    if (el.reviewModal.hidden && !el.sheetPane.classList.contains("is-open")) {
      document.body.style.overflow = "";
    }
  }

  function openDrawer() {
    el.sheetPane.classList.add("is-open");
    el.drawerBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeDrawer() {
    el.sheetPane.classList.remove("is-open");
    el.drawerBackdrop.hidden = true;
    if (el.lightbox.hidden && el.reviewModal.hidden) {
      document.body.style.overflow = "";
    }
  }

  // ===== EVENTS =====
  function bindEvents() {
    // Landing launch buttons
    el.landingView.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-launch-mode]");
      if (!btn) return;
      const mode = btn.dataset.launchMode;
      const target = btn.dataset.launchTarget;
      currentView = "app";
      appMode = mode;
      if (mode === "exam") activeExamId = target;
      else activeStudyDeck = target;
      renderShell();
      window.scrollTo({ top: 0 });
    });

    // Home & Topbar mode switches
    el.btnGoHome.addEventListener("click", () => {
      pauseAllExamTimers();
      currentView = "landing";
      renderShell();
      window.scrollTo({ top: 0 });
    });

    el.btnAppModeExam.addEventListener("click", () => {
      if (appMode === "exam") return;
      appMode = "exam";
      renderShell();
      window.scrollTo({ top: 0 });
    });

    el.btnAppModeStudy.addEventListener("click", () => {
      if (appMode === "study") return;
      pauseAllExamTimers();
      appMode = "study";
      renderShell();
      window.scrollTo({ top: 0 });
    });

    // Exam deck tabs
    [el.btnSelectExam1, el.btnSelectExam2, el.btnSelectExam3, el.btnSelectExam4].forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextId = btn.dataset.examId;
        if (!nextId || activeExamId === nextId) return;
        pauseAllExamTimers();
        activeExamId = nextId;
        renderShell();
        window.scrollTo({ top: 0 });
      });
    });

    // Exam 1 image view controls
    el.btnModeScroll.addEventListener("click", () => {
      stores.exams.exam1.viewMode = "scroll";
      saveExam("exam1");
      renderExam1ImagesUI();
    });
    el.btnModeSingle.addEventListener("click", () => {
      stores.exams.exam1.viewMode = "single";
      saveExam("exam1");
      renderExam1ImagesUI();
    });
    el.btnPrevImg.addEventListener("click", () => goToExam1SingleImage(stores.exams.exam1.currentImageIndex - 1));
    el.btnNextImg.addEventListener("click", () => goToExam1SingleImage(stores.exams.exam1.currentImageIndex + 1));
    el.pageSelect.addEventListener("change", (e) => goToExam1SingleImage(Number(e.target.value)));
    el.singleImage.addEventListener("click", () => openLightbox(stores.exams.exam1.currentImageIndex));
    el.btnSingleZoom.addEventListener("click", () => openLightbox(stores.exams.exam1.currentImageIndex));
    el.btnRetryExam.addEventListener("click", () => renderShell());

    // Exam 3 controls
    el.chkExam3InScope.addEventListener("change", (e) => {
      regenerateExam3(Boolean(e.target.checked), false);
    });
    el.btnRegenerateExam3.addEventListener("click", () => {
      regenerateExam3(Boolean(el.chkExam3InScope.checked), false);
    });

    // Exam 4 controls (3 chế độ đều giữ cứng tỷ trọng 4-8-10-10-8 = 40 câu)
    [el.btnExam4ModeHybrid, el.btnExam4ModeCalc, el.btnExam4ModeAll].forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextMode = btn.dataset.exam4Mode;
        if (!nextMode || stores.exams.exam4.exam4Mode === nextMode) return;
        regenerateExam4(nextMode, false);
      });
    });
    el.btnRegenerateExam4.addEventListener("click", () => {
      regenerateExam4(stores.exams.exam4.exam4Mode || "hybrid", false);
    });

    // Exam 2, Exam 3 & Exam 4 text cards delegated click
    [el.exam2Pane, el.exam3QuestionList, el.exam4QuestionList].forEach((container) => {
      container.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-action]");
        if (!btn) return;
        const action = btn.dataset.action;
        const qKey = btn.dataset.question;
        if (!qKey) return;
        if (action === "text-exam-select") selectExamOption(qKey, btn.dataset.option);
        else if (action === "text-exam-flag") toggleExamFlag(qKey);
      });
    });

    // Timer & Exam sheet actions
    el.btnTimerToggle.addEventListener("click", toggleTimer);
    el.btnTimerReset.addEventListener("click", resetTimer);
    el.btnSubmitExam.addEventListener("click", submitActiveExam);
    el.btnCopyAnswers.addEventListener("click", copyActiveAnswers);
    el.btnResetAll.addEventListener("click", resetActiveExam);
    el.btnToggleAllExp.addEventListener("click", () => {
      const ex = getActiveExamState();
      const total = getActiveExamTotal();
      const expand = !isAllExplanationsExpanded(ex, total);
      ex.expandedExp = {};
      if (expand) {
        for (let q = 1; q <= total; q++) ex.expandedExp[String(q)] = true;
      }
      saveExam(activeExamId);
      renderAnswerSheet();
    });

    el.btnOpenReviewModal.addEventListener("click", openReviewModal);
    el.btnCloseReviewModal.addEventListener("click", closeReviewModal);
    el.reviewModal.addEventListener("click", (e) => {
      if (e.target === el.reviewModal) closeReviewModal();
    });
    el.reviewModalFilters.addEventListener("click", (e) => {
      const pill = e.target.closest(".filter-pill");
      if (!pill) return;
      reviewModalFilter = pill.dataset.modalFilter || "all";
      renderReviewModal();
      el.reviewModalBody.scrollTop = 0;
    });

    // Right sheet answerList / navGrid click
    el.answerList.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const qKey = btn.dataset.question;
      if (!qKey) return;

      const ex = getActiveExamState();

      if (action === "jump-question") {
        const prefix = activeExamId === "exam4" ? "exam4-q" : activeExamId === "exam3" ? "exam3-q" : "exam2-q";
        const target = document.getElementById(`${prefix}-${qKey}`);
        if (target) {
          closeDrawer();
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        return;
      }

      if (action === "toggle-exp") {
        if (ex.expandedExp[qKey]) delete ex.expandedExp[qKey];
        else ex.expandedExp[qKey] = true;
        saveExam(activeExamId);
        renderAnswerSheet();
        return;
      }

      if (ex.submitted) return;

      if (action === "select-opt") {
        selectExamOption(qKey, btn.dataset.option);
      } else if (action === "toggle-multi") {
        const nextMulti = !ex.multiMode[qKey];
        if (nextMulti) ex.multiMode[qKey] = true;
        else {
          delete ex.multiMode[qKey];
          const cur = getSelected(ex.answers, qKey);
          if (cur.length > 1) ex.answers[qKey] = [cur[0]];
        }
        saveExam(activeExamId);
        renderAnswerSheet();
        if (activeExamId === "exam2") renderExam2Pane();
      } else if (action === "toggle-flag") {
        toggleExamFlag(qKey);
      }
    });

    el.filterBar.addEventListener("click", (e) => {
      const pill = e.target.closest(".filter-pill");
      if (!pill) return;
      const ex = getActiveExamState();
      ex.filter = pill.dataset.filter || "all";
      saveExam(activeExamId);
      renderAnswerSheet();
    });

    // Study deck tabs & view modes
    [el.btnSelectStudyExam1, el.btnSelectStudyMoodle, el.btnSelectStudySlides, el.btnSelectStudyPdf, el.btnSelectStudyAi].forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextDeck = btn.dataset.studyDeck;
        if (!nextDeck || activeStudyDeck === nextDeck) return;
        activeStudyDeck = nextDeck;
        renderShell();
        window.scrollTo({ top: 0 });
      });
    });

    // Study Tab 5 (AI Theory + Calc Trainer) controls
    [el.btnAiSubTheory, el.btnAiSubCalc].forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextSub = btn.dataset.aiSub === "calc" ? "calc" : "theory";
        if (stores.study.ai.subMode === nextSub) return;
        stores.study.ai.subMode = nextSub;
        stores.study.ai.statusFilter = "all";
        stores.study.ai.cardIndex = 0;
        saveStudy("ai");
        renderStudyTextMode();
      });
    });

    el.aiCalcChapterSelect.addEventListener("change", (e) => {
      stores.study.ai.calcChapter = e.target.value || "all";
      saveStudy("ai");
    });

    el.aiCalcCountSelect.addEventListener("change", (e) => {
      stores.study.ai.calcCount = Number(e.target.value) || 10;
      saveStudy("ai");
    });

    el.btnAiCalcGenerate.addEventListener("click", () => {
      const st = stores.study.ai;
      st.calcChapter = el.aiCalcChapterSelect.value || "all";
      st.calcCount = Number(el.aiCalcCountSelect.value) || 10;
      st.calcQuestions = generateStudyAiCalcBatch(st.calcChapter, st.calcCount);
      st.calcSelected = {};
      st.calcChecked = {};
      st.calcRevealed = {};
      st.statusFilter = "all";
      st.cardIndex = 0;
      saveStudy("ai");
      renderStudyTextMode();
      showToast(`Đã sinh ${st.calcQuestions.length} bài tính toán mới!`);
    });

    [el.btnStudyViewList, el.btnStudyViewCard].forEach((btn) => {
      btn.addEventListener("click", () => {
        studyViewMode = btn.dataset.studyView === "card" ? "card" : "list";
        renderStudyTextMode();
      });
    });

    // Study Exam 1 (Images) controls
    el.btnStudyImgScroll.addEventListener("click", () => {
      stores.study.exam1.imgMode = "scroll";
      saveStudy("exam1");
      renderStudyExam1ImageMode();
    });
    el.btnStudyImgSingle.addEventListener("click", () => {
      stores.study.exam1.imgMode = "single";
      saveStudy("exam1");
      renderStudyExam1ImageMode();
    });
    el.btnStudyPrevImg.addEventListener("click", () => {
      stores.study.exam1.imgIndex = Math.max(0, (stores.study.exam1.imgIndex || 0) - 1);
      saveStudy("exam1");
      renderStudyExam1ImageMode();
    });
    el.btnStudyNextImg.addEventListener("click", () => {
      stores.study.exam1.imgIndex = Math.min(cache.exam1Images.length - 1, (stores.study.exam1.imgIndex || 0) + 1);
      saveStudy("exam1");
      renderStudyExam1ImageMode();
    });
    el.studyPageSelect.addEventListener("change", (e) => {
      stores.study.exam1.imgIndex = Number(e.target.value);
      saveStudy("exam1");
      renderStudyExam1ImageMode();
    });
    el.studySingleImg.addEventListener("click", () => openLightbox(stores.study.exam1.imgIndex || 0));
    el.btnStudySingleZoom.addEventListener("click", () => openLightbox(stores.study.exam1.imgIndex || 0));

    el.btnStudyExam1RevealAll.addEventListener("click", () => {
      const st = stores.study.exam1;
      let all = true;
      for (let q = 1; q <= 30; q++) {
        if (!st.revealed[String(q)]) { all = false; break; }
      }
      st.revealed = {};
      if (!all) {
        for (let q = 1; q <= 30; q++) st.revealed[String(q)] = true;
      }
      saveStudy("exam1");
      renderStudyExam1Sheet();
    });

    el.btnStudyExam1Reset.addEventListener("click", () => {
      if (!window.confirm("Đặt lại tiến độ ôn tập Đề 1?")) return;
      stores.study.exam1 = createDefaultStudyState("exam1");
      saveStudy("exam1");
      renderStudyExam1ImageMode();
      renderStudyExam1Sheet();
    });

    el.studyExam1AnswerList.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn || !cache.exam1Key) return;
      const action = btn.dataset.action;
      const qKey = btn.dataset.question;
      const key = cache.exam1Key[qKey];
      if (!key) return;
      const st = stores.study.exam1;

      if (action === "se1-select") {
        const opt = btn.dataset.option;
        const cur = getSelected(st.selected, qKey);
        if (key.multi) {
          const next = cur.includes(opt)
            ? cur.filter((x) => x !== opt)
            : [...cur, opt].sort((a, b) => OPTIONS.indexOf(a) - OPTIONS.indexOf(b));
          if (next.length > 0) st.selected[qKey] = next;
          else delete st.selected[qKey];
        } else {
          st.selected[qKey] = [opt];
          st.checked[qKey] = true;
          st.revealed[qKey] = true;
        }
      } else if (action === "se1-check") {
        st.checked[qKey] = true;
        st.revealed[qKey] = true;
      } else if (action === "se1-reveal") {
        if (st.revealed[qKey]) delete st.revealed[qKey];
        else st.revealed[qKey] = true;
      } else if (action === "se1-retry") {
        delete st.selected[qKey];
        delete st.checked[qKey];
        delete st.revealed[qKey];
      }
      saveStudy("exam1");
      renderStudyExam1Sheet();
    });

    // Study Text controls (Slides / Moodle / PDF)
    el.studyStatusFilters.addEventListener("click", (e) => {
      const pill = e.target.closest(".filter-pill");
      if (!pill) return;
      const st = stores.study[activeStudyDeck];
      st.statusFilter = pill.dataset.studyFilter || "all";
      st.cardIndex = 0;
      saveStudy(activeStudyDeck);
      renderStudyTextMode();
    });

    el.studyTopicSelect.addEventListener("change", (e) => {
      const st = stores.study[activeStudyDeck];
      st.topicFilter = e.target.value || "all";
      st.cardIndex = 0;
      saveStudy(activeStudyDeck);
      renderStudyTextMode();
    });

    el.pdfChapterFilters.addEventListener("click", (e) => {
      const pill = e.target.closest(".filter-pill");
      if (!pill) return;
      const st = stores.study.pdf;
      st.chapterFilter = pill.dataset.pdfChapter || "all";
      st.page = 1;
      saveStudy("pdf");
      renderStudyTextMode();
    });

    el.pdfSearchInput.addEventListener("input", (e) => {
      const st = stores.study.pdf;
      st.searchQuery = e.target.value || "";
      st.page = 1;
      saveStudy("pdf");
      renderStudyTextMode();
    });

    function changePdfPage(delta) {
      const st = stores.study.pdf;
      st.page = Math.max(1, (st.page || 1) + delta);
      saveStudy("pdf");
      renderStudyTextMode();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    el.btnPdfPrevTop.addEventListener("click", () => changePdfPage(-1));
    el.btnPdfPrevBottom.addEventListener("click", () => changePdfPage(-1));
    el.btnPdfNextTop.addEventListener("click", () => changePdfPage(1));
    el.btnPdfNextBottom.addEventListener("click", () => changePdfPage(1));

    el.btnStudyRevealPage.addEventListener("click", () => {
      if (activeStudyDeck !== "pdf") return;
      const st = stores.study.pdf;
      const filtered = getFilteredStudyList();
      const start = ((st.page || 1) - 1) * PDF_PAGE_SIZE;
      const pageItems = filtered.slice(start, start + PDF_PAGE_SIZE);
      const allRev = pageItems.every((q) => Boolean(st.revealed[String(q.id)] || st.checked[String(q.id)]));
      pageItems.forEach((q) => {
        const k = String(q.id);
        if (allRev) delete st.revealed[k];
        else st.revealed[k] = true;
      });
      saveStudy("pdf");
      renderStudyTextMode();
    });

    el.btnStudyShuffle.addEventListener("click", () => {
      const raw = getActiveStudyRaw();
      if (raw.length === 0) return;
      const st = stores.study[activeStudyDeck];
      st.order = fisherYates(raw.map((q) => q.id));
      st.cardIndex = 0;
      saveStudy(activeStudyDeck);
      renderStudyTextMode();
      showToast("Đã trộn ngẫu nhiên thứ tự câu hỏi!");
    });

    el.btnStudyReset.addEventListener("click", () => {
      if (!window.confirm("Xóa toàn bộ tiến độ ôn tập của bộ câu hỏi hiện tại?")) return;
      if (isStudyAiCalcMode()) {
        const st = stores.study.ai;
        st.calcSelected = {};
        st.calcChecked = {};
        st.calcRevealed = {};
        st.statusFilter = "all";
        st.cardIndex = 0;
      } else if (activeStudyDeck === "ai") {
        const st = stores.study.ai;
        st.selected = {};
        st.checked = {};
        st.revealed = {};
        st.order = [];
        st.statusFilter = "all";
        st.topicFilter = "all";
        st.cardIndex = 0;
      } else {
        stores.study[activeStudyDeck] = createDefaultStudyState(activeStudyDeck);
      }
      saveStudy(activeStudyDeck);
      renderStudyTextMode();
      showToast("Đã đặt lại tiến độ ôn tập!");
    });

    el.btnStudyPrev.addEventListener("click", () => {
      const st = stores.study[activeStudyDeck];
      if (st.cardIndex > 0) {
        st.cardIndex -= 1;
        saveStudy(activeStudyDeck);
        renderStudyTextMode();
      }
    });

    el.btnStudyNext.addEventListener("click", () => {
      const filtered = getFilteredStudyList();
      const st = stores.study[activeStudyDeck];
      if (st.cardIndex < filtered.length - 1) {
        st.cardIndex += 1;
        saveStudy(activeStudyDeck);
        renderStudyTextMode();
      }
    });

    el.btnRetryStudy.addEventListener("click", () => renderShell());

    el.studyQuestionList.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const qKey = btn.dataset.question;
      if (!qKey) return;
      const raw = getActiveStudyRaw();
      const q = raw.find((item) => String(item.id) === qKey);
      if (!q) return;
      const st = stores.study[activeStudyDeck];
      const maps = getStudyProgressMaps(st);

      if (action === "study-select") {
        const opt = btn.dataset.option;
        const cur = getSelected(maps.selected, q.id);
        if (q.multi) {
          const next = cur.includes(opt)
            ? cur.filter((x) => x !== opt)
            : normalizeOptionList([...cur, opt]);
          if (next.length > 0) maps.selected[qKey] = next;
          else delete maps.selected[qKey];
        } else {
          maps.selected[qKey] = [opt];
          maps.checked[qKey] = true;
          maps.revealed[qKey] = true;
        }
      } else if (action === "study-check") {
        if (getSelected(maps.selected, q.id).length === 0) return;
        maps.checked[qKey] = true;
        maps.revealed[qKey] = true;
      } else if (action === "study-reveal") {
        if (maps.revealed[qKey]) delete maps.revealed[qKey];
        else maps.revealed[qKey] = true;
      } else if (action === "study-retry") {
        delete maps.selected[qKey];
        delete maps.checked[qKey];
        delete maps.revealed[qKey];
      }
      saveStudy(activeStudyDeck);
      renderStudyTextMode();
    });

    // Mobile drawer & Lightbox
    el.btnOpenDrawer.addEventListener("click", openDrawer);
    el.btnCloseDrawer.addEventListener("click", closeDrawer);
    el.drawerBackdrop.addEventListener("click", closeDrawer);

    el.btnLbClose.addEventListener("click", closeLightbox);
    el.btnLbPrev.addEventListener("click", () => {
      if (lightboxIndex > 0) { lightboxIndex--; renderLightboxImage(); }
    });
    el.btnLbNext.addEventListener("click", () => {
      if (lightboxIndex < cache.exam1Images.length - 1) { lightboxIndex++; renderLightboxImage(); }
    });
    el.btnLbZoomIn.addEventListener("click", () => { lightboxZoom = Math.min(250, lightboxZoom + 25); applyLightboxZoom(); });
    el.btnLbZoomOut.addEventListener("click", () => { lightboxZoom = Math.max(60, lightboxZoom - 25); applyLightboxZoom(); });
    el.btnLbReset.addEventListener("click", () => { lightboxZoom = 100; applyLightboxZoom(); });
    el.lightboxStage.addEventListener("click", (e) => {
      if (e.target === el.lightboxStage) closeLightbox();
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (!el.reviewModal.hidden) {
        if (e.key === "Escape") closeReviewModal();
        return;
      }
      if (!el.lightbox.hidden) {
        if (e.key === "Escape") closeLightbox();
        else if (e.key === "ArrowLeft" && lightboxIndex > 0) { lightboxIndex--; renderLightboxImage(); }
        else if (e.key === "ArrowRight" && lightboxIndex < cache.exam1Images.length - 1) { lightboxIndex++; renderLightboxImage(); }
        else if (e.key === "+" || e.key === "=") { lightboxZoom = Math.min(250, lightboxZoom + 25); applyLightboxZoom(); }
        else if (e.key === "-") { lightboxZoom = Math.max(60, lightboxZoom - 25); applyLightboxZoom(); }
        return;
      }
      if (e.key === "Escape" && el.sheetPane.classList.contains("is-open")) {
        closeDrawer();
        return;
      }

      if (currentView === "app" && appMode === "exam" && activeExamId === "exam1" && stores.exams.exam1.viewMode === "single") {
        if (e.key === "ArrowLeft") { e.preventDefault(); goToExam1SingleImage(stores.exams.exam1.currentImageIndex - 1); }
        else if (e.key === "ArrowRight") { e.preventDefault(); goToExam1SingleImage(stores.exams.exam1.currentImageIndex + 1); }
      } else if (currentView === "app" && appMode === "study" && activeStudyDeck !== "exam1" && activeStudyDeck !== "pdf" && studyViewMode === "card") {
        const filtered = getFilteredStudyList();
        const st = stores.study[activeStudyDeck];
        if (e.key === "ArrowLeft" && st.cardIndex > 0) { e.preventDefault(); st.cardIndex--; saveStudy(activeStudyDeck); renderStudyTextMode(); }
        else if (e.key === "ArrowRight" && st.cardIndex < filtered.length - 1) { e.preventDefault(); st.cardIndex++; saveStudy(activeStudyDeck); renderStudyTextMode(); }
      }
    });

    window.addEventListener("scroll", () => {
      el.btnScrollTop.hidden = window.scrollY < 450;
    }, { passive: true });
    el.btnScrollTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  // ===== INIT =====
  bindEvents();
  applyHashOnStartup();
  renderShell();
  // Tải nhẹ pdf_bank & ai_bank ở nền để cập nhật số câu động trên nút Landing / tab
  loadPdfBankData().then((ok) => {
    if (ok && currentView === "landing") updateLandingBadges();
  });
  loadAiBankData();
})();
