(() => {
    "use strict";

    const DEFAULT_API_BASE = "https://cms2api.tnmgrmu.ac.in/Api/index.php";
    const MAX_RANGE_LIMIT = 500;

    // Theme & Navigation
    const themeToggle = document.getElementById("themeToggle");
    const themeIcon = document.getElementById("themeIcon");
    const themeColorMeta = document.getElementById("themeColorMeta");
    const themeChoiceBtns = document.querySelectorAll("[data-theme-choice]");

    const tabBtns = document.querySelectorAll(".tab-btn");
    const tabPanels = document.querySelectorAll(".tab-panel");
    const openSettingsShortcut = document.getElementById("openSettingsShortcut");

    // Tab 1: Search Result
    const searchForm = document.getElementById("searchForm");
    const regNoInput = document.getElementById("regNoInput");
    const clearInputBtn = document.getElementById("clearInputBtn");
    const searchBtn = document.getElementById("searchBtn");
    const searchBtnLabel = document.getElementById("searchBtnLabel");

    const singleProgressBox = document.getElementById("singleProgressBox");
    const singleProgressText = document.getElementById("singleProgressText");
    const singleProgressPct = document.getElementById("singleProgressPct");
    const singleProgressFill = document.getElementById("singleProgressFill");

    const errorBox = document.getElementById("errorBox");
    const errorText = document.getElementById("errorText");
    const retryBtn = document.getElementById("retryBtn");

    const resultSection = document.getElementById("resultSection");
    const termBar = document.getElementById("termBar");
    const termChips = document.getElementById("termChips");

    const studentNameEl = document.getElementById("studentName");
    const studentRegEl = document.getElementById("studentReg");
    const studentCollegeEl = document.getElementById("studentCollege");
    const studentCourseEl = document.getElementById("studentCourse");
    const overallBadgeEl = document.getElementById("overallBadge");
    const overallMarksEl = document.getElementById("overallMarks");
    const examSessionEl = document.getElementById("examSession");
    const termNameEl = document.getElementById("termName");
    const regulationEl = document.getElementById("regulation");
    const publishDateEl = document.getElementById("publishDate");
    const subjectCountEl = document.getElementById("subjectCount");
    const subjectsListEl = document.getElementById("subjectsList");
    const printBtn = document.getElementById("printBtn");
    const clearResultBtn = document.getElementById("clearResultBtn");

    // Tab 2: Batch Range
    const modePills = document.querySelectorAll("[data-batch-mode]");
    const rangeInputsBox = document.getElementById("rangeInputsBox");
    const listInputsBox = document.getElementById("listInputsBox");
    const batchForm = document.getElementById("batchForm");
    const startRegInput = document.getElementById("startReg");
    const endRegInput = document.getElementById("endReg");
    const customRollList = document.getElementById("customRollList");
    const activeConfigBar = document.getElementById("activeConfigBar");

    const batchStartBtn = document.getElementById("batchStartBtn");
    const batchBtnLabel = document.getElementById("batchBtnLabel");
    const batchPauseBtn = document.getElementById("batchPauseBtn");
    const batchStopBtn = document.getElementById("batchStopBtn");

    const batchErrorBox = document.getElementById("batchErrorBox");
    const batchErrorText = document.getElementById("batchErrorText");
    const batchProgressBox = document.getElementById("batchProgressBox");
    const batchProgressFill = document.getElementById("batchProgressFill");
    const batchProgressText = document.getElementById("batchProgressText");
    const batchPercentPill = document.getElementById("batchPercentPill");
    const statPassedEl = document.getElementById("statPassed");
    const statFailedEl = document.getElementById("statFailed");
    const statMissingEl = document.getElementById("statMissing");
    const statEtaEl = document.getElementById("statEta");

    const batchResultsSection = document.getElementById("batchResultsSection");
    const batchSearchInput = document.getElementById("batchSearchInput");
    const batchSortSelect = document.getElementById("batchSortSelect");
    const batchResultsList = document.getElementById("batchResultsList");
    const filterBtns = document.querySelectorAll("[data-filter]");
    const exportCsvBtn = document.getElementById("exportCsvBtn");
    const exportExcelBtn = document.getElementById("exportExcelBtn");
    const clearBatchBtn = document.getElementById("clearBatchBtn");

    // Tab 3: Settings
    const concurrencySelect = document.getElementById("concurrencySelect");
    const delaySelect = document.getElementById("delaySelect");
    const stopOnMissSelect = document.getElementById("stopOnMissSelect");
    const skipMissingSelect = document.getElementById("skipMissingSelect");
    const apiBaseInput = document.getElementById("apiBaseInput");
    const timeoutSelect = document.getElementById("timeoutSelect");
    const retriesSelect = document.getElementById("retriesSelect");
    const testConnBtn = document.getElementById("testConnBtn");
    const resetSettingsBtn = document.getElementById("resetSettingsBtn");
    const connTestResult = document.getElementById("connTestResult");
    const connTestText = document.getElementById("connTestText");

    // Strict zero-storage runtime state
    let activeController = null;
    let currentRegNo = "";
    let currentTerms = [];
    let currentTerm = "";

    let batchMode = "range";
    let batchController = null;
    let batchPaused = false;
    let batchResults = [];
    let batchFilter = "ALL";
    let batchStartTime = 0;
    let batchStats = { total: 0, checked: 0, passed: 0, failed: 0, missing: 0 };

    function getSettings() {
        const rawBase = (apiBaseInput?.value || DEFAULT_API_BASE).trim().replace(/\/+$/, "");
        return {
            apiBase: rawBase || DEFAULT_API_BASE,
            concurrency: Math.max(1, Math.min(5, parseInt(concurrencySelect?.value, 10) || 3)),
            delayMs: Math.max(0, parseInt(delaySelect?.value, 10) || 0),
            stopOnMiss: Math.max(0, parseInt(stopOnMissSelect?.value, 10) || 0),
            skipMissing: skipMissingSelect?.value === "yes",
            timeoutMs: Math.max(5000, parseInt(timeoutSelect?.value, 10) || 25000),
            retries: Math.max(1, Math.min(3, parseInt(retriesSelect?.value, 10) || 2))
        };
    }

    function renderActiveConfigStrip() {
        const s = getSettings();
        activeConfigBar.textContent = "";
        const items = [
            `Parallel: ${s.concurrency}`,
            `Delay: ${s.delayMs}ms`,
            `Timeout: ${Math.round(s.timeoutMs / 1000)}s`,
            s.stopOnMiss > 0 ? `Auto-stop: ${s.stopOnMiss} misses` : "Auto-stop: Off"
        ];
        items.forEach((txt) => {
            const span = document.createElement("span");
            span.textContent = txt;
            activeConfigBar.appendChild(span);
        });
    }

    // Theme handling (in-memory only)
    function applyTheme(dark) {
        if (dark) {
            document.documentElement.setAttribute("data-theme", "dark");
            themeIcon.textContent = "☀️";
            themeColorMeta?.setAttribute("content", "#0f1219");
        } else {
            document.documentElement.removeAttribute("data-theme");
            themeIcon.textContent = "🌙";
            themeColorMeta?.setAttribute("content", "#f3f5fa");
        }
        themeChoiceBtns.forEach((btn) => {
            const isActive = (btn.dataset.themeChoice === "dark") === dark;
            btn.classList.toggle("active", isActive);
        });
    }

    const systemDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(systemDark);

    themeToggle?.addEventListener("click", () => {
        applyTheme(document.documentElement.getAttribute("data-theme") !== "dark");
    });

    themeChoiceBtns.forEach((btn) => {
        btn.addEventListener("click", () => applyTheme(btn.dataset.themeChoice === "dark"));
    });

    // Tab switching
    function activateTab(tabId) {
        tabBtns.forEach((btn) => {
            const active = btn.dataset.tab === tabId;
            btn.classList.toggle("active", active);
            btn.setAttribute("aria-selected", active ? "true" : "false");
        });
        tabPanels.forEach((panel) => {
            panel.classList.toggle("active", panel.id === tabId);
        });
    }

    tabBtns.forEach((btn) => {
        btn.addEventListener("click", () => activateTab(btn.dataset.tab));
    });

    openSettingsShortcut?.addEventListener("click", () => activateTab("settingsTab"));

    // Batch input mode switching
    modePills.forEach((btn) => {
        btn.addEventListener("click", () => {
            batchMode = btn.dataset.batchMode || "range";
            modePills.forEach((b) => b.classList.toggle("active", b === btn));
            rangeInputsBox.classList.toggle("hidden", batchMode !== "range");
            listInputsBox.classList.toggle("hidden", batchMode !== "list");
            batchBtnLabel.textContent = batchMode === "range" ? "Start Scan" : "Start List Scan";
            hideBatchError();
        });
    });

    // Clear input icon
    function syncClearInputBtn() {
        clearInputBtn.classList.toggle("hidden", regNoInput.value.length === 0);
    }

    regNoInput?.addEventListener("input", syncClearInputBtn);
    clearInputBtn?.addEventListener("click", () => {
        regNoInput.value = "";
        syncClearInputBtn();
        regNoInput.focus();
    });

    // Direct browser fetch helper
    async function fetchJson(url, signal) {
        const { timeoutMs, retries } = getSettings();
        let lastErr = null;

        for (let attempt = 1; attempt <= retries; attempt++) {
            const timeoutController = new AbortController();
            const onAbort = () => timeoutController.abort();
            signal?.addEventListener("abort", onAbort, { once: true });

            const timer = setTimeout(() => timeoutController.abort(), timeoutMs);

            try {
                const res = await fetch(url, {
                    method: "GET",
                    mode: "cors",
                    credentials: "omit",
                    referrerPolicy: "no-referrer",
                    cache: "no-store",
                    signal: timeoutController.signal,
                    headers: { "Accept": "application/json, text/plain, */*" }
                });

                clearTimeout(timer);
                signal?.removeEventListener("abort", onAbort);

                if (!res.ok) {
                    throw new Error(`Server returned HTTP ${res.status}`);
                }

                const rawText = await res.text();
                try {
                    return JSON.parse(rawText);
                } catch {
                    throw new Error("Unexpected response format from result server.");
                }
            } catch (err) {
                clearTimeout(timer);
                signal?.removeEventListener("abort", onAbort);

                if (signal?.aborted) throw err;

                lastErr = err.name === "AbortError"
                    ? new Error("Request timed out. Check your connection or timeout setting.")
                    : err;

                if (attempt < retries) {
                    await new Promise((r) => setTimeout(r, 700 * attempt));
                }
            }
        }

        throw lastErr || new Error("Unable to reach result server.");
    }

    function parseResultPayload(rawData) {
        const students = rawData?.result?.student;
        if (!Array.isArray(students) || students.length === 0) {
            throw new Error("No student records found for this registration number.");
        }

        const student = students[0];
        const rawSubjects = Array.isArray(student.subject) ? student.subject : [];
        const subjects = [];
        let allPassed = true;
        let overallPercentage = "";

        for (const subj of rawSubjects) {
            const subjectName = String(subj.subject_name || "").replace(/\s+/g, " ").trim();
            const subjectCode = String(subj.subject_code || "").replace(/\s+/g, " ").trim();
            const subjectResult = String(subj.result || "N/A").trim().toUpperCase();

            if (subjectResult !== "PASS") allPassed = false;

            const papers = [];
            const rawPapers = Array.isArray(subj.paper) ? subj.paper : [];
            for (const p of rawPapers) {
                const paperName = String(p.paper_name || "").trim();
                const obtainedMark = String(p.obtained_mark || "").trim();
                const minMarks = String(p.min_marks || "").trim();
                const maxMarks = String(p.max_marks || "").trim();
                const words = String(p.words || "").trim();

                papers.push({ paperName, obtainedMark, minMarks, maxMarks, words });

                if (paperName.includes("%") && !overallPercentage && obtainedMark) {
                    overallPercentage = obtainedMark;
                }
            }

            subjects.push({ subjectCode, subjectName, papers, result: subjectResult });
        }

        return {
            registrationNo: String(student.registration_no || "").trim(),
            studentName: String(student.student_name || "").trim(),
            course: String(student.course || "").trim(),
            institutionName: String(student.institution_name || "").trim(),
            examSession: String(student.exam_session_name || "").trim(),
            regulation: String(student.regulation || "").trim(),
            termName: String(student.term_name || "").trim(),
            publishDate: String(student.result_publish_from_date || "").trim(),
            subjects,
            overallResult: allPassed && subjects.length > 0 ? "PASS" : "FAIL",
            overallMarks: overallPercentage
        };
    }

    async function fetchStudentFull(regNo, signal, onProgress) {
        const { apiBase } = getSettings();

        onProgress?.(25, "Step 1/3: Connecting...");
        const loginUrl = `${apiBase}/Login/appLogin?registration_no=${encodeURIComponent(regNo)}&login_type=result`;
        const loginData = await fetchJson(loginUrl, signal);

        if (String(loginData?.resultcode) !== "200") {
            throw new Error(loginData?.resultmessage || "Registration number not found or not published.");
        }

        const examSession = loginData?.result?.exam_session;
        if (!examSession) {
            throw new Error("Exam session could not be resolved.");
        }

        onProgress?.(60, "Step 2/3: Loading course terms...");
        const termsUrl = `${apiBase}/Login/loadCourseTerm?registration_no=${encodeURIComponent(regNo)}&exam_session=${encodeURIComponent(examSession)}`;
        const termsData = await fetchJson(termsUrl, signal);

        const terms = [];
        if (String(termsData?.resultcode) === "200" && Array.isArray(termsData.result)) {
            for (const item of termsData.result) {
                if (item?.course_term && !terms.includes(item.course_term)) {
                    terms.push(item.course_term);
                }
            }
        }

        if (terms.length === 0) {
            throw new Error("No course terms found for this registration number.");
        }

        onProgress?.(88, "Step 3/3: Fetching marks...");
        const resultUrl = `${apiBase}/StudentPreview/previewGradeMarkAllCourse?registration_no=${encodeURIComponent(regNo)}&term_code=${encodeURIComponent(terms[0])}`;
        const rawResult = await fetchJson(resultUrl, signal);

        if (String(rawResult?.resultcode) !== "200") {
            throw new Error(rawResult?.resultmessage || "No exam results found for this registration number.");
        }

        onProgress?.(100, "Done");
        return { terms, selectedTerm: terms[0], parsed: parseResultPayload(rawResult) };
    }

    // --- TAB 1: SEARCH RESULT ---
    function setSingleProgress(visible, pct = 0, label = "Connecting...") {
        searchBtn.disabled = visible;
        searchBtnLabel.textContent = visible ? "Loading..." : "Get Result";
        singleProgressBox.classList.toggle("hidden", !visible);
        singleProgressFill.style.width = `${pct}%`;
        singleProgressPct.textContent = `${pct}%`;
        singleProgressText.textContent = label;
    }

    function showError(msg) {
        errorText.textContent = msg;
        errorBox.classList.remove("hidden");
    }

    function hideError() {
        errorBox.classList.add("hidden");
        errorText.textContent = "";
    }

    function renderTermChips(terms, selectedTerm) {
        termChips.innerHTML = "";
        if (!Array.isArray(terms) || terms.length <= 1) {
            termBar.classList.add("hidden");
            return;
        }

        for (const term of terms) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `chip${term === selectedTerm ? " active" : ""}`;
            btn.textContent = term;
            btn.addEventListener("click", () => {
                if (term !== currentTerm && currentRegNo) loadTermResult(currentRegNo, term);
            });
            termChips.appendChild(btn);
        }

        termBar.classList.remove("hidden");
    }

    function renderResult(data) {
        studentNameEl.textContent = data.studentName || "N/A";
        studentRegEl.textContent = `Reg No: ${data.registrationNo || "N/A"}`;
        studentCollegeEl.textContent = data.institutionName || "N/A";
        studentCourseEl.textContent = data.course || "N/A";

        const isPass = data.overallResult === "PASS";
        overallBadgeEl.textContent = data.overallResult || "N/A";
        overallBadgeEl.className = `status-badge ${isPass ? "pass" : "fail"}`;
        overallMarksEl.textContent = data.overallMarks ? `${data.overallMarks}%` : "";

        examSessionEl.textContent = data.examSession || "N/A";
        termNameEl.textContent = data.termName || "N/A";
        regulationEl.textContent = data.regulation || "N/A";
        publishDateEl.textContent = data.publishDate || "N/A";

        const count = data.subjects.length;
        subjectCountEl.textContent = `${count} ${count === 1 ? "subject" : "subjects"}`;
        subjectsListEl.innerHTML = "";

        for (const subj of data.subjects) {
            const card = document.createElement("article");
            card.className = "subject-card";

            const head = document.createElement("div");
            head.className = "subject-head";

            const titleWrap = document.createElement("div");
            const nameEl = document.createElement("h5");
            nameEl.className = "subject-name";
            nameEl.textContent = subj.subjectName || "Untitled Subject";
            titleWrap.appendChild(nameEl);

            if (subj.subjectCode) {
                const codeEl = document.createElement("div");
                codeEl.className = "subject-code";
                codeEl.textContent = `Code: ${subj.subjectCode}`;
                titleWrap.appendChild(codeEl);
            }

            const pill = document.createElement("span");
            pill.className = `status-pill ${subj.result === "PASS" ? "pass" : "fail"}`;
            pill.textContent = subj.result || "N/A";

            head.append(titleWrap, pill);
            card.appendChild(head);

            const papersWrap = document.createElement("div");
            papersWrap.className = "papers-list";

            for (const p of subj.papers) {
                const row = document.createElement("div");
                row.className = "paper-row";

                const info = document.createElement("div");
                info.className = "paper-info";

                const pName = document.createElement("div");
                pName.className = "paper-name";
                pName.textContent = p.paperName || "Component";
                info.appendChild(pName);

                if (p.minMarks || p.maxMarks) {
                    const pLimits = document.createElement("div");
                    pLimits.className = "paper-limits";
                    pLimits.textContent = `Min: ${p.minMarks || "-"} / Max: ${p.maxMarks || "-"}`;
                    info.appendChild(pLimits);
                }

                if (p.words) {
                    const pWords = document.createElement("div");
                    pWords.className = "paper-words";
                    pWords.textContent = p.words;
                    info.appendChild(pWords);
                }

                const mark = document.createElement("div");
                mark.className = "paper-mark";
                mark.textContent = p.obtainedMark || "-";

                row.append(info, mark);
                papersWrap.appendChild(row);
            }

            card.appendChild(papersWrap);
            subjectsListEl.appendChild(card);
        }

        resultSection.classList.remove("hidden");
    }

    async function loadTermResult(regNo, termCode) {
        const { apiBase } = getSettings();
        if (activeController) activeController.abort();
        activeController = new AbortController();
        const { signal } = activeController;

        hideError();
        setSingleProgress(true, 60, `Fetching marks (${termCode})...`);

        try {
            const url = `${apiBase}/StudentPreview/previewGradeMarkAllCourse?registration_no=${encodeURIComponent(regNo)}&term_code=${encodeURIComponent(termCode)}`;
            const raw = await fetchJson(url, signal);

            if (String(raw?.resultcode) !== "200") {
                throw new Error(raw?.resultmessage || "No exam results found for this term.");
            }

            currentTerm = termCode;
            renderTermChips(currentTerms, currentTerm);
            renderResult(parseResultPayload(raw));
        } catch (err) {
            if (err.name !== "AbortError") showError(err.message || "Unable to fetch marks.");
        } finally {
            setSingleProgress(false);
        }
    }

    async function lookupResult(regNo) {
        const cleanReg = regNo.trim();
        if (!cleanReg) {
            showError("Please enter a registration number.");
            regNoInput.focus();
            return;
        }
        if (!navigator.onLine) {
            showError("You appear to be offline. Please check your internet connection.");
            return;
        }

        if (activeController) activeController.abort();
        activeController = new AbortController();
        const { signal } = activeController;

        hideError();
        resultSection.classList.add("hidden");
        setSingleProgress(true, 15, "Starting lookup...");

        try {
            const { terms, selectedTerm, parsed } = await fetchStudentFull(
                cleanReg,
                signal,
                (pct, msg) => setSingleProgress(true, pct, msg)
            );
            currentRegNo = cleanReg;
            currentTerms = terms;
            currentTerm = selectedTerm;
            renderTermChips(currentTerms, currentTerm);
            renderResult(parsed);
        } catch (err) {
            if (err.name !== "AbortError") showError(err.message || "Unable to retrieve result.");
        } finally {
            setSingleProgress(false);
        }
    }

    function clearSingle() {
        if (activeController) activeController.abort();
        currentRegNo = "";
        currentTerms = [];
        currentTerm = "";
        regNoInput.value = "";
        syncClearInputBtn();
        hideError();
        resultSection.classList.add("hidden");
        termChips.innerHTML = "";
        subjectsListEl.innerHTML = "";
        studentNameEl.textContent = "";
        studentRegEl.textContent = "";
        studentCollegeEl.textContent = "";
        studentCourseEl.textContent = "";
        overallBadgeEl.textContent = "";
        overallMarksEl.textContent = "";
        examSessionEl.textContent = "";
        termNameEl.textContent = "";
        regulationEl.textContent = "";
        publishDateEl.textContent = "";
        subjectCountEl.textContent = "";
        regNoInput.focus();
    }

    searchForm?.addEventListener("submit", (e) => {
        e.preventDefault();
        regNoInput.blur();
        lookupResult(regNoInput.value);
    });
    retryBtn?.addEventListener("click", () => lookupResult(regNoInput.value));
    printBtn?.addEventListener("click", () => window.print());
    clearResultBtn?.addEventListener("click", clearSingle);

    // --- TAB 2: BATCH RANGE ---
    function showBatchError(msg) {
        batchErrorText.textContent = msg;
        batchErrorBox.classList.remove("hidden");
    }

    function hideBatchError() {
        batchErrorBox.classList.add("hidden");
        batchErrorText.textContent = "";
    }

    function formatEta(seconds) {
        if (!Number.isFinite(seconds) || seconds <= 0) return "0s";
        if (seconds < 60) return `${Math.ceil(seconds)}s`;
        const m = Math.floor(seconds / 60);
        const s = Math.ceil(seconds % 60);
        return `${m}m ${s}s`;
    }

    function updateBatchProgress(statusSuffix = "") {
        const pct = batchStats.total > 0 ? Math.round((batchStats.checked / batchStats.total) * 100) : 0;
        batchProgressFill.style.width = `${pct}%`;
        batchPercentPill.textContent = `${pct}%`;
        batchProgressText.textContent = `${batchStats.checked} / ${batchStats.total} checked${statusSuffix ? ` • ${statusSuffix}` : ""}`;
        statPassedEl.textContent = String(batchStats.passed);
        statFailedEl.textContent = String(batchStats.failed);
        statMissingEl.textContent = String(batchStats.missing);

        if (batchStats.checked > 0 && batchStats.checked < batchStats.total && batchStartTime > 0) {
            const elapsedSec = (Date.now() - batchStartTime) / 1000;
            const rate = batchStats.checked / Math.max(0.1, elapsedSec);
            const remaining = (batchStats.total - batchStats.checked) / rate;
            statEtaEl.textContent = formatEta(remaining);
        } else if (batchStats.checked >= batchStats.total && batchStats.total > 0) {
            statEtaEl.textContent = "Done";
        } else {
            statEtaEl.textContent = "--";
        }
    }

    function buildBatchCard(item) {
        const card = document.createElement("article");
        card.className = `batch-item${item.parsed ? " clickable" : ""}`;

        const left = document.createElement("div");
        const nameEl = document.createElement("div");
        nameEl.className = "batch-item-name";
        nameEl.textContent = item.studentName || item.registrationNo;

        const metaEl = document.createElement("div");
        metaEl.className = "batch-item-meta";

        const regSpan = document.createElement("span");
        regSpan.textContent = item.registrationNo;
        metaEl.appendChild(regSpan);

        if (item.termName) {
            const s = document.createElement("span");
            s.textContent = item.termName;
            metaEl.appendChild(s);
        }
        if (item.institutionName) {
            const s = document.createElement("span");
            s.textContent = item.institutionName;
            metaEl.appendChild(s);
        }
        if (item.error) {
            const s = document.createElement("span");
            s.textContent = item.error;
            metaEl.appendChild(s);
        }

        left.append(nameEl, metaEl);

        const right = document.createElement("div");
        right.className = "batch-item-right";

        const pill = document.createElement("span");
        pill.className = `status-pill ${item.status === "PASS" ? "pass" : "fail"}`;
        pill.textContent = item.status;
        right.appendChild(pill);

        if (item.overallMarks) {
            const pct = document.createElement("span");
            pct.className = "batch-item-pct";
            pct.textContent = `${item.overallMarks}%`;
            right.appendChild(pct);
        }

        card.append(left, right);

        if (item.parsed) {
            card.title = "Tap to view full subject breakdown";
            card.addEventListener("click", () => {
                currentRegNo = item.registrationNo;
                currentTerms = item.terms || [];
                currentTerm = item.selectedTerm || "";
                regNoInput.value = item.registrationNo;
                syncClearInputBtn();
                renderTermChips(currentTerms, currentTerm);
                renderResult(item.parsed);
                activateTab("singleTab");
                window.scrollTo({ top: 0, behavior: "smooth" });
            });
        }

        return card;
    }

    function getFilteredSortedBatch() {
        const { skipMissing } = getSettings();
        const query = (batchSearchInput?.value || "").trim().toLowerCase();
        const sortMode = batchSortSelect?.value || "order";

        let list = batchResults.filter((item) => {
            if (skipMissing && item.status === "NOT FOUND") return false;
            if (batchFilter === "PASS" && item.status !== "PASS") return false;
            if (batchFilter === "FAIL" && item.status !== "FAIL") return false;
            if (query) {
                const hay = `${item.registrationNo} ${item.studentName} ${item.institutionName} ${item.course} ${item.termName}`.toLowerCase();
                if (!hay.includes(query)) return false;
            }
            return true;
        });

        const toNum = (v) => {
            const n = parseFloat(String(v || "").replace(/[^0-9.]/g, ""));
            return Number.isFinite(n) ? n : -1;
        };

        if (sortMode === "marks-desc") {
            list = [...list].sort((a, b) => toNum(b.overallMarks) - toNum(a.overallMarks));
        } else if (sortMode === "marks-asc") {
            list = [...list].sort((a, b) => {
                const na = toNum(a.overallMarks);
                const nb = toNum(b.overallMarks);
                return (na < 0 ? 9999 : na) - (nb < 0 ? 9999 : nb);
            });
        } else if (sortMode === "pass-first") {
            const rank = (s) => (s === "PASS" ? 0 : s === "FAIL" ? 1 : 2);
            list = [...list].sort((a, b) => rank(a.status) - rank(b.status));
        }

        return list;
    }

    function renderBatchList() {
        const list = getFilteredSortedBatch();
        batchResultsList.innerHTML = "";
        const frag = document.createDocumentFragment();
        for (const item of list) frag.appendChild(buildBatchCard(item));
        batchResultsList.appendChild(frag);
    }

    filterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            batchFilter = btn.dataset.filter || "ALL";
            filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
            renderBatchList();
        });
    });

    batchSearchInput?.addEventListener("input", renderBatchList);
    batchSortSelect?.addEventListener("change", renderBatchList);

    function buildRollQueue() {
        if (batchMode === "list") {
            const raw = (customRollList.value || "").trim();
            const tokens = raw.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
            const unique = [...new Set(tokens)];
            if (unique.length === 0) throw new Error("Enter at least one registration number.");
            if (unique.length > MAX_RANGE_LIMIT) throw new Error(`Maximum ${MAX_RANGE_LIMIT} roll numbers per scan.`);
            return unique;
        }

        const startStr = startRegInput.value.trim();
        const endStr = endRegInput.value.trim();

        if (!/^\d+$/.test(startStr) || !/^\d+$/.test(endStr)) {
            throw new Error("Enter valid numeric start and end roll numbers.");
        }

        const startNum = BigInt(startStr);
        const endNum = BigInt(endStr);
        if (endNum < startNum) throw new Error("End roll number must be greater than or equal to start roll number.");

        const totalBig = endNum - startNum + 1n;
        if (totalBig > BigInt(MAX_RANGE_LIMIT)) {
            throw new Error(`Maximum range per scan is ${MAX_RANGE_LIMIT} roll numbers.`);
        }

        const total = Number(totalBig);
        const padLen = startStr.length;
        const queue = [];
        for (let i = 0; i < total; i++) {
            queue.push((startNum + BigInt(i)).toString().padStart(padLen, "0"));
        }
        return queue;
    }

    async function waitIfPaused(signal) {
        while (batchPaused && !signal.aborted) {
            await new Promise((r) => setTimeout(r, 150));
        }
    }

    async function runBatchLookup() {
        let queue;
        try {
            queue = buildRollQueue();
        } catch (err) {
            showBatchError(err.message);
            return;
        }

        if (!navigator.onLine) {
            showBatchError("You appear to be offline. Please check your internet connection.");
            return;
        }

        const { concurrency, delayMs, stopOnMiss } = getSettings();
        const total = queue.length;

        if (batchController) batchController.abort();
        batchController = new AbortController();
        const { signal } = batchController;

        batchPaused = false;
        batchStartTime = Date.now();
        hideBatchError();
        batchResults = [];
        batchStats = { total, checked: 0, passed: 0, failed: 0, missing: 0 };
        batchResultsList.innerHTML = "";
        batchResultsSection.classList.remove("hidden");
        batchProgressBox.classList.remove("hidden");
        updateBatchProgress("Scanning");

        batchStartBtn.disabled = true;
        batchBtnLabel.textContent = "Scanning...";
        batchPauseBtn.textContent = "Pause";
        batchPauseBtn.classList.remove("hidden");
        batchStopBtn.classList.remove("hidden");

        let cursor = 0;
        let consecutiveMisses = 0;
        let autoStopped = false;

        async function worker() {
            while (!signal.aborted) {
                await waitIfPaused(signal);
                if (signal.aborted) break;

                const idx = cursor++;
                if (idx >= queue.length) break;
                const regNo = queue[idx];

                let record;
                try {
                    const { terms, selectedTerm, parsed } = await fetchStudentFull(regNo, signal);
                    consecutiveMisses = 0;
                    record = {
                        registrationNo: parsed.registrationNo || regNo,
                        studentName: parsed.studentName,
                        institutionName: parsed.institutionName,
                        course: parsed.course,
                        termName: parsed.termName,
                        examSession: parsed.examSession,
                        overallMarks: parsed.overallMarks,
                        status: parsed.overallResult,
                        terms,
                        selectedTerm,
                        parsed
                    };
                    if (parsed.overallResult === "PASS") batchStats.passed++;
                    else batchStats.failed++;
                } catch (err) {
                    if (signal.aborted || err.name === "AbortError") break;
                    consecutiveMisses++;
                    record = {
                        registrationNo: regNo,
                        studentName: "",
                        institutionName: "",
                        course: "",
                        termName: "",
                        examSession: "",
                        overallMarks: "",
                        status: "NOT FOUND",
                        error: err.message || "Not found"
                    };
                    batchStats.missing++;
                }

                batchStats.checked++;
                batchResults.push(record);
                updateBatchProgress(batchPaused ? "Paused" : "Scanning");
                renderBatchList();

                if (stopOnMiss > 0 && consecutiveMisses >= stopOnMiss) {
                    autoStopped = true;
                    batchController.abort();
                    break;
                }

                if (delayMs > 0 && !signal.aborted && cursor < queue.length) {
                    await new Promise((r) => setTimeout(r, delayMs));
                }
            }
        }

        const workers = Array.from({ length: Math.min(concurrency, total) }, () => worker());
        await Promise.all(workers);

        batchStartBtn.disabled = false;
        batchBtnLabel.textContent = batchMode === "range" ? "Start Scan" : "Start List Scan";
        batchPauseBtn.classList.add("hidden");
        batchStopBtn.classList.add("hidden");
        batchPaused = false;

        if (autoStopped) {
            updateBatchProgress(`Auto-stopped after ${stopOnMiss} misses`);
        } else if (signal.aborted) {
            updateBatchProgress("Stopped");
        } else {
            updateBatchProgress("Completed");
        }
    }

    function clearBatch() {
        if (batchController) batchController.abort();
        batchPaused = false;
        batchResults = [];
        batchStats = { total: 0, checked: 0, passed: 0, failed: 0, missing: 0 };
        batchResultsList.innerHTML = "";
        batchResultsSection.classList.add("hidden");
        batchProgressBox.classList.add("hidden");
        hideBatchError();
        startRegInput.value = "";
        endRegInput.value = "";
        customRollList.value = "";
        if (batchSearchInput) batchSearchInput.value = "";
        if (batchSortSelect) batchSortSelect.value = "order";
        batchStartBtn.disabled = false;
        batchBtnLabel.textContent = batchMode === "range" ? "Start Scan" : "Start List Scan";
        batchPauseBtn.classList.add("hidden");
        batchStopBtn.classList.add("hidden");
    }

    batchForm?.addEventListener("submit", (e) => {
        e.preventDefault();
        startRegInput.blur();
        endRegInput.blur();
        customRollList.blur();
        runBatchLookup();
    });

    batchPauseBtn?.addEventListener("click", () => {
        batchPaused = !batchPaused;
        batchPauseBtn.textContent = batchPaused ? "Resume" : "Pause";
        updateBatchProgress(batchPaused ? "Paused" : "Scanning");
    });

    batchStopBtn?.addEventListener("click", () => {
        batchPaused = false;
        if (batchController) batchController.abort();
    });

    clearBatchBtn?.addEventListener("click", clearBatch);

    // --- TAB 3: SETTINGS EVENTS ---
    [concurrencySelect, delaySelect, stopOnMissSelect, skipMissingSelect, apiBaseInput, timeoutSelect, retriesSelect].forEach((el) => {
        el?.addEventListener("change", () => {
            renderActiveConfigStrip();
            if (el === skipMissingSelect) renderBatchList();
        });
    });

    testConnBtn?.addEventListener("click", async () => {
        const { apiBase } = getSettings();
        testConnBtn.disabled = true;
        connTestResult.className = "alert";
        connTestText.textContent = "Testing connection...";
        connTestResult.classList.remove("hidden");

        const t0 = performance.now();
        try {
            const res = await fetch(`${apiBase}/Login/appLogin?registration_no=0&login_type=result`, {
                method: "GET",
                mode: "cors",
                credentials: "omit",
                referrerPolicy: "no-referrer",
                cache: "no-store"
            });
            const ms = Math.round(performance.now() - t0);
            if (res.ok) {
                connTestResult.className = "alert alert-success";
                connTestText.textContent = `Connected (HTTP ${res.status}) • ${ms} ms`;
            } else {
                connTestResult.className = "alert alert-error";
                connTestText.textContent = `Server responded with HTTP ${res.status} (${ms} ms)`;
            }
        } catch (err) {
            connTestResult.className = "alert alert-error";
            connTestText.textContent = `Connection failed: ${err.message || "Network error"}`;
        } finally {
            testConnBtn.disabled = false;
        }
    });

    resetSettingsBtn?.addEventListener("click", () => {
        concurrencySelect.value = "3";
        delaySelect.value = "0";
        stopOnMissSelect.value = "0";
        skipMissingSelect.value = "no";
        apiBaseInput.value = DEFAULT_API_BASE;
        timeoutSelect.value = "25000";
        retriesSelect.value = "2";
        connTestResult.classList.add("hidden");
        renderActiveConfigStrip();
        renderBatchList();
    });

    renderActiveConfigStrip();

    // --- CLIENT-SIDE EXPORTS (CSV + STYLED .XLSX) ---
    function triggerDownload(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    function downloadBatchCsv() {
        const list = getFilteredSortedBatch();
        if (!list.length) return;
        const headers = ["Roll No", "Student Name", "Institution", "Course", "Term", "Exam Session", "Result", "Marks %"];
        const esc = (val) => `"${String(val || "").replace(/"/g, '""')}"`;
        const lines = [headers.map(esc).join(",")];
        for (const r of list) {
            lines.push([r.registrationNo, r.studentName, r.institutionName, r.course, r.termName, r.examSession, r.status, r.overallMarks].map(esc).join(","));
        }
        triggerDownload(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" }), "results.csv");
    }

    const CRC_TABLE = (() => {
        const t = new Uint32Array(256);
        for (let i = 0; i < 256; i++) {
            let c = i;
            for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            t[i] = c >>> 0;
        }
        return t;
    })();

    function crc32(bytes) {
        let c = 0xFFFFFFFF;
        for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
        return (c ^ 0xFFFFFFFF) >>> 0;
    }

    function buildZip(entries) {
        const enc = new TextEncoder();
        const localParts = [];
        const centralParts = [];
        let offset = 0;

        for (const { name, content } of entries) {
            const nameBytes = enc.encode(name);
            const dataBytes = enc.encode(content);
            const crc = crc32(dataBytes);

            const lh = new ArrayBuffer(30 + nameBytes.length);
            const lv = new DataView(lh);
            lv.setUint32(0, 0x04034b50, true);
            lv.setUint16(4, 20, true);
            lv.setUint32(14, crc, true);
            lv.setUint32(18, dataBytes.length, true);
            lv.setUint32(22, dataBytes.length, true);
            lv.setUint16(26, nameBytes.length, true);
            new Uint8Array(lh, 30).set(nameBytes);
            localParts.push(new Uint8Array(lh), dataBytes);

            const ch = new ArrayBuffer(46 + nameBytes.length);
            const cv = new DataView(ch);
            cv.setUint32(0, 0x02014b50, true);
            cv.setUint16(4, 20, true);
            cv.setUint16(6, 20, true);
            cv.setUint32(16, crc, true);
            cv.setUint32(20, dataBytes.length, true);
            cv.setUint32(24, dataBytes.length, true);
            cv.setUint16(28, nameBytes.length, true);
            cv.setUint32(42, offset, true);
            new Uint8Array(ch, 46).set(nameBytes);
            centralParts.push(new Uint8Array(ch));

            offset += 30 + nameBytes.length + dataBytes.length;
        }

        const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
        const eocd = new ArrayBuffer(22);
        const ev = new DataView(eocd);
        ev.setUint32(0, 0x06054b50, true);
        ev.setUint16(8, entries.length, true);
        ev.setUint16(10, entries.length, true);
        ev.setUint32(12, centralSize, true);
        ev.setUint32(16, offset, true);

        return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        });
    }

    function xmlEsc(str) {
        return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function downloadBatchExcel() {
        const list = getFilteredSortedBatch();
        if (!list.length) return;

        const cols = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];
        const headers = ["S.No", "Register No", "Student Name", "Institution", "Course", "Term", "Exam Session", "Overall Result", "Marks %"];
        const cell = (ref, val, style) => `<c r="${ref}" t="inlineStr" s="${style}"><is><t>${xmlEsc(val)}</t></is></c>`;

        const rowsXml = [`<row r="1">${headers.map((h, i) => cell(`${cols[i]}1`, h, 1)).join("")}</row>`];
        list.forEach((r, idx) => {
            const rowNum = idx + 2;
            const statusStyle = r.status === "PASS" ? 2 : r.status === "FAIL" ? 3 : 4;
            const vals = [
                { v: String(idx + 1), s: 4 }, { v: r.registrationNo, s: 4 }, { v: r.studentName, s: 5 },
                { v: r.institutionName, s: 5 }, { v: r.course, s: 5 }, { v: r.termName, s: 4 },
                { v: r.examSession, s: 4 }, { v: r.status, s: statusStyle }, { v: r.overallMarks, s: 4 }
            ];
            rowsXml.push(`<row r="${rowNum}">${vals.map((c, i) => cell(`${cols[i]}${rowNum}`, c.v, c.s)).join("")}</row>`);
        });

        const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<cols><col min="1" max="1" width="8" customWidth="1"/><col min="2" max="2" width="16" customWidth="1"/><col min="3" max="3" width="26" customWidth="1"/><col min="4" max="4" width="35" customWidth="1"/><col min="5" max="5" width="30" customWidth="1"/><col min="6" max="7" width="20" customWidth="1"/><col min="8" max="9" width="15" customWidth="1"/></cols>
<sheetData>${rowsXml.join("")}</sheetData>
</worksheet>`;

        const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF276A3C"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF9C0006"/><name val="Calibri"/></font></fonts>
<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2F5597"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE2EFDA"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFC7CE"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders>
<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="3" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf></cellXfs>
</styleSheet>`;

        const blob = buildZip([
            { name: "[Content_Types].xml", content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>` },
            { name: "_rels/.rels", content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
            { name: "xl/workbook.xml", content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Batch Results" sheetId="1" r:id="rId1"/></sheets></workbook>` },
            { name: "xl/_rels/workbook.xml.rels", content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
            { name: "xl/styles.xml", content: stylesXml },
            { name: "xl/worksheets/sheet1.xml", content: sheetXml }
        ]);

        triggerDownload(blob, "results.xlsx");
    }

    exportCsvBtn?.addEventListener("click", downloadBatchCsv);
    exportExcelBtn?.addEventListener("click", downloadBatchExcel);
})();
