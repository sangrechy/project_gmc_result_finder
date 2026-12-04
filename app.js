(() => {
    "use strict";

    const API_BASE = "https://cms2api.tnmgrmu.ac.in/Api/index.php";
    const REQUEST_TIMEOUT_MS = 25000;
    const MAX_RETRIES = 2;
    const MAX_RANGE_LIMIT = 500;

    // Theme elements
    const themeToggle = document.getElementById("themeToggle");
    const themeIcon = document.getElementById("themeIcon");
    const themeColorMeta = document.getElementById("themeColorMeta");

    // Tab elements
    const tabBtns = document.querySelectorAll(".tab-btn");
    const tabPanels = document.querySelectorAll(".tab-panel");

    // Single Search elements
    const searchForm = document.getElementById("searchForm");
    const regNoInput = document.getElementById("regNoInput");
    const clearInputBtn = document.getElementById("clearInputBtn");
    const searchBtn = document.getElementById("searchBtn");
    const searchBtnLabel = document.getElementById("searchBtnLabel");

    const loadingBox = document.getElementById("loadingBox");
    const loadingText = document.getElementById("loadingText");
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

    // Batch Range elements
    const modePills = document.querySelectorAll("[data-batch-mode]");
    const rangeInputsBox = document.getElementById("rangeInputsBox");
    const listInputsBox = document.getElementById("listInputsBox");
    const batchForm = document.getElementById("batchForm");
    const startRegInput = document.getElementById("startReg");
    const endRegInput = document.getElementById("endReg");
    const customRollList = document.getElementById("customRollList");
    const concurrencySelect = document.getElementById("concurrencySelect");
    const delaySelect = document.getElementById("delaySelect");
    const skipMissingSelect = document.getElementById("skipMissingSelect");
    const batchStartBtn = document.getElementById("batchStartBtn");
    const batchBtnLabel = document.getElementById("batchBtnLabel");
    const batchStopBtn = document.getElementById("batchStopBtn");

    const batchErrorBox = document.getElementById("batchErrorBox");
    const batchErrorText = document.getElementById("batchErrorText");
    const batchProgressBox = document.getElementById("batchProgressBox");
    const batchProgressFill = document.getElementById("batchProgressFill");
    const batchProgressText = document.getElementById("batchProgressText");
    const batchPercentPill = document.getElementById("batchPercentPill");

    const batchResultsSection = document.getElementById("batchResultsSection");
    const batchStatsText = document.getElementById("batchStatsText");
    const batchSearchInput = document.getElementById("batchSearchInput");
    const batchSortSelect = document.getElementById("batchSortSelect");
    const batchResultsList = document.getElementById("batchResultsList");
    const filterBtns = document.querySelectorAll(".filter-bar .term-chip");
    const exportCsvBtn = document.getElementById("exportCsvBtn");
    const exportExcelBtn = document.getElementById("exportExcelBtn");
    const clearBatchBtn = document.getElementById("clearBatchBtn");

    // Strict zero-storage runtime state (nothing cached, nothing persisted)
    let activeController = null;
    let currentRegNo = "";
    let currentTerms = [];
    let currentTerm = "";

    let batchMode = "range";
    let batchController = null;
    let batchResults = [];
    let batchFilter = "ALL";
    let batchStats = { total: 0, checked: 0, passed: 0, failed: 0, missing: 0 };

    // Theme handling (matches system preference; toggled in-memory only)
    function applyTheme(dark) {
        if (dark) {
            document.documentElement.setAttribute("data-theme", "dark");
            themeIcon.textContent = "☀️";
            themeColorMeta?.setAttribute("content", "#1e212b");
        } else {
            document.documentElement.removeAttribute("data-theme");
            themeIcon.textContent = "🌙";
            themeColorMeta?.setAttribute("content", "#e6ebf4");
        }
    }

    const systemDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(systemDark);

    themeToggle?.addEventListener("click", () => {
        const isDark = document.documentElement.getAttribute("data-theme") === "dark";
        applyTheme(!isDark);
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

    // Batch input mode switching (Roll Range vs Custom List)
    modePills.forEach((btn) => {
        btn.addEventListener("click", () => {
            batchMode = btn.dataset.batchMode || "range";
            modePills.forEach((b) => b.classList.toggle("active", b === btn));
            rangeInputsBox.classList.toggle("hidden", batchMode !== "range");
            listInputsBox.classList.toggle("hidden", batchMode !== "list");
            batchBtnLabel.textContent = batchMode === "range" ? "Start Batch Query" : "Start List Query";
            hideBatchError();
        });
    });

    // Input clear button
    function syncClearInputBtn() {
        clearInputBtn.classList.toggle("hidden", regNoInput.value.length === 0);
    }

    regNoInput?.addEventListener("input", syncClearInputBtn);
    clearInputBtn?.addEventListener("click", () => {
        regNoInput.value = "";
        syncClearInputBtn();
        regNoInput.focus();
    });

    // Direct browser fetch helper (always live, no credentials, no referrer, no cache)
    async function fetchJson(url, signal, retries = MAX_RETRIES) {
        let lastErr = null;

        for (let attempt = 1; attempt <= retries; attempt++) {
            const timeoutController = new AbortController();
            const onAbort = () => timeoutController.abort();
            signal?.addEventListener("abort", onAbort, { once: true });

            const timer = setTimeout(() => timeoutController.abort(), REQUEST_TIMEOUT_MS);

            try {
                const res = await fetch(url, {
                    method: "GET",
                    mode: "cors",
                    credentials: "omit",
                    referrerPolicy: "no-referrer",
                    cache: "no-store",
                    signal: timeoutController.signal,
                    headers: {
                        "Accept": "application/json, text/plain, */*"
                    }
                });

                clearTimeout(timer);
                signal?.removeEventListener("abort", onAbort);

                if (!res.ok) {
                    throw new Error(`Upstream server returned HTTP ${res.status}`);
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

                if (signal?.aborted) {
                    throw err;
                }

                lastErr = err.name === "AbortError"
                    ? new Error("Request timed out. Please check your connection and try again.")
                    : err;

                if (attempt < retries) {
                    await new Promise((r) => setTimeout(r, 800 * attempt));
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

            if (subjectResult !== "PASS") {
                allPassed = false;
            }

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

        const overallResult = allPassed && subjects.length > 0 ? "PASS" : "FAIL";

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
            overallResult,
            overallMarks: overallPercentage
        };
    }

    async function fetchStudentFull(regNo, signal, onStatus) {
        onStatus?.("Connecting to result server...");
        const loginUrl = `${API_BASE}/Login/appLogin?registration_no=${encodeURIComponent(regNo)}&login_type=result`;
        const loginData = await fetchJson(loginUrl, signal);

        if (String(loginData?.resultcode) !== "200") {
            throw new Error(loginData?.resultmessage || "Registration number not found or not published.");
        }

        const examSession = loginData?.result?.exam_session;
        if (!examSession) {
            throw new Error("Exam session could not be resolved.");
        }

        onStatus?.("Loading available terms...");
        const termsUrl = `${API_BASE}/Login/loadCourseTerm?registration_no=${encodeURIComponent(regNo)}&exam_session=${encodeURIComponent(examSession)}`;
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

        onStatus?.("Fetching marks...");
        const resultUrl = `${API_BASE}/StudentPreview/previewGradeMarkAllCourse?registration_no=${encodeURIComponent(regNo)}&term_code=${encodeURIComponent(terms[0])}`;
        const rawResult = await fetchJson(resultUrl, signal);

        if (String(rawResult?.resultcode) !== "200") {
            throw new Error(rawResult?.resultmessage || "No exam results found for this registration number.");
        }

        return {
            terms,
            selectedTerm: terms[0],
            parsed: parseResultPayload(rawResult)
        };
    }

    // --- SINGLE SEARCH UI ---
    function setLoading(isLoading, message = "Connecting...") {
        searchBtn.disabled = isLoading;
        searchBtnLabel.textContent = isLoading ? "Loading..." : "Get Result";
        loadingText.textContent = message;
        loadingBox.classList.toggle("hidden", !isLoading);
    }

    function showError(message) {
        errorText.textContent = message;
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
            btn.className = `term-chip${term === selectedTerm ? " active" : ""}`;
            btn.textContent = term;
            btn.addEventListener("click", () => {
                if (term !== currentTerm && currentRegNo) {
                    loadTermResult(currentRegNo, term);
                }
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
        overallBadgeEl.className = `result-badge ${isPass ? "pass" : "fail"}`;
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
            const sPass = subj.result === "PASS";
            pill.className = `status-pill ${sPass ? "pass" : "fail"}`;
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
        if (activeController) activeController.abort();
        activeController = new AbortController();
        const { signal } = activeController;

        hideError();
        setLoading(true, `Fetching marks (${termCode})...`);

        try {
            const resultUrl = `${API_BASE}/StudentPreview/previewGradeMarkAllCourse?registration_no=${encodeURIComponent(regNo)}&term_code=${encodeURIComponent(termCode)}`;
            const raw = await fetchJson(resultUrl, signal);

            if (String(raw?.resultcode) !== "200") {
                throw new Error(raw?.resultmessage || "No exam results found for this term.");
            }

            currentTerm = termCode;
            renderTermChips(currentTerms, currentTerm);
            renderResult(parseResultPayload(raw));
        } catch (err) {
            if (err.name !== "AbortError") {
                showError(err.message || "Unable to fetch marks.");
            }
        } finally {
            setLoading(false);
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
        setLoading(true, "Connecting to result server...");

        try {
            const { terms, selectedTerm, parsed } = await fetchStudentFull(
                cleanReg,
                signal,
                (msg) => setLoading(true, msg)
            );
            currentRegNo = cleanReg;
            currentTerms = terms;
            currentTerm = selectedTerm;
            renderTermChips(currentTerms, currentTerm);
            renderResult(parsed);
        } catch (err) {
            if (err.name !== "AbortError") {
                showError(err.message || "Unable to retrieve student result.");
            }
        } finally {
            setLoading(false);
        }
    }

    function clearEverything() {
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
    clearResultBtn?.addEventListener("click", clearEverything);

    // --- BATCH RANGE LOOKUP (100% BROWSER, ZERO STORAGE) ---
    function showBatchError(msg) {
        batchErrorText.textContent = msg;
        batchErrorBox.classList.remove("hidden");
    }

    function hideBatchError() {
        batchErrorBox.classList.add("hidden");
        batchErrorText.textContent = "";
    }

    function updateBatchProgress() {
        const pct = batchStats.total > 0 ? Math.round((batchStats.checked / batchStats.total) * 100) : 0;
        batchProgressFill.style.width = `${pct}%`;
        batchPercentPill.textContent = `${pct}%`;
        batchProgressText.textContent = `${pct}% (${batchStats.checked} out of ${batchStats.total} checked)`;
        batchStatsText.textContent = `Checked: ${batchStats.checked}/${batchStats.total} • Passed: ${batchStats.passed} • Failed: ${batchStats.failed} • Not Found: ${batchStats.missing}`;
    }

    function buildBatchCard(item) {
        const card = document.createElement("article");
        card.className = "batch-item";
        card.dataset.status = item.status;

        const top = document.createElement("div");
        top.className = "batch-item-top";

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
            const termSpan = document.createElement("span");
            termSpan.textContent = item.termName;
            metaEl.appendChild(termSpan);
        }

        if (item.institutionName) {
            const instSpan = document.createElement("span");
            instSpan.textContent = item.institutionName;
            metaEl.appendChild(instSpan);
        }

        if (item.error) {
            const errSpan = document.createElement("span");
            errSpan.textContent = item.error;
            metaEl.appendChild(errSpan);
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

        top.append(left, right);
        card.appendChild(top);

        if (item.parsed) {
            card.style.cursor = "pointer";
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
        const skipMissing = skipMissingSelect.value === "yes";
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
        for (const item of list) {
            frag.appendChild(buildBatchCard(item));
        }
        batchResultsList.appendChild(frag);
    }

    filterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            batchFilter = btn.dataset.filter || "ALL";
            filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
            renderBatchList();
        });
    });

    skipMissingSelect?.addEventListener("change", renderBatchList);
    batchSearchInput?.addEventListener("input", renderBatchList);
    batchSortSelect?.addEventListener("change", renderBatchList);

    function buildRollQueue() {
        if (batchMode === "list") {
            const raw = (customRollList.value || "").trim();
            const tokens = raw.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
            const unique = [...new Set(tokens)];
            if (unique.length === 0) {
                throw new Error("Enter at least one registration number.");
            }
            if (unique.length > MAX_RANGE_LIMIT) {
                throw new Error(`Maximum ${MAX_RANGE_LIMIT} roll numbers per lookup.`);
            }
            return unique;
        }

        const startStr = startRegInput.value.trim();
        const endStr = endRegInput.value.trim();

        if (!/^\d+$/.test(startStr) || !/^\d+$/.test(endStr)) {
            throw new Error("Enter valid numeric start and end roll numbers.");
        }

        const startNum = BigInt(startStr);
        const endNum = BigInt(endStr);

        if (endNum < startNum) {
            throw new Error("End roll number must be greater than or equal to start roll number.");
        }

        const totalBig = endNum - startNum + 1n;
        if (totalBig > BigInt(MAX_RANGE_LIMIT)) {
            throw new Error(`Maximum range per lookup is ${MAX_RANGE_LIMIT} roll numbers.`);
        }

        const total = Number(totalBig);
        const padLen = startStr.length;
        const queue = [];
        for (let i = 0; i < total; i++) {
            queue.push((startNum + BigInt(i)).toString().padStart(padLen, "0"));
        }
        return queue;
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

        const total = queue.length;
        const concurrency = Math.max(1, Math.min(5, parseInt(concurrencySelect.value, 10) || 3));
        const delayMs = Math.max(0, parseInt(delaySelect.value, 10) || 0);

        if (batchController) batchController.abort();
        batchController = new AbortController();
        const { signal } = batchController;

        hideBatchError();
        batchResults = [];
        batchStats = { total, checked: 0, passed: 0, failed: 0, missing: 0 };
        batchResultsList.innerHTML = "";
        batchResultsSection.classList.remove("hidden");
        batchProgressBox.classList.remove("hidden");
        updateBatchProgress();

        batchStartBtn.disabled = true;
        batchBtnLabel.textContent = "Running...";
        batchStopBtn.classList.remove("hidden");

        let cursor = 0;

        async function worker() {
            while (!signal.aborted) {
                const idx = cursor++;
                if (idx >= queue.length) break;
                const regNo = queue[idx];

                let record;
                try {
                    const { terms, selectedTerm, parsed } = await fetchStudentFull(regNo, signal);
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
                    if (parsed.overallResult === "PASS") {
                        batchStats.passed++;
                    } else {
                        batchStats.failed++;
                    }
                } catch (err) {
                    if (signal.aborted || err.name === "AbortError") break;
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
                updateBatchProgress();
                renderBatchList();

                if (delayMs > 0 && !signal.aborted && cursor < queue.length) {
                    await new Promise((r) => setTimeout(r, delayMs));
                }
            }
        }

        const workers = Array.from({ length: Math.min(concurrency, total) }, () => worker());
        await Promise.all(workers);

        batchStartBtn.disabled = false;
        batchBtnLabel.textContent = batchMode === "range" ? "Start Batch Query" : "Start List Query";
        batchStopBtn.classList.add("hidden");
    }

    function clearBatch() {
        if (batchController) batchController.abort();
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
        batchBtnLabel.textContent = batchMode === "range" ? "Start Batch Query" : "Start List Query";
        batchStopBtn.classList.add("hidden");
    }

    // --- CLIENT-SIDE EXPORTS (CSV + PURE-JS STYLED .XLSX, ZERO SERVER) ---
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
            lines.push([
                r.registrationNo,
                r.studentName,
                r.institutionName,
                r.course,
                r.termName,
                r.examSession,
                r.status,
                r.overallMarks
            ].map(esc).join(","));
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
        for (let i = 0; i < bytes.length; i++) {
            c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
        }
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

            const localHeader = new ArrayBuffer(30 + nameBytes.length);
            const lv = new DataView(localHeader);
            lv.setUint32(0, 0x04034b50, true);
            lv.setUint16(4, 20, true);
            lv.setUint16(6, 0, true);
            lv.setUint16(8, 0, true);
            lv.setUint16(10, 0, true);
            lv.setUint16(12, 0, true);
            lv.setUint32(14, crc, true);
            lv.setUint32(18, dataBytes.length, true);
            lv.setUint32(22, dataBytes.length, true);
            lv.setUint16(26, nameBytes.length, true);
            lv.setUint16(28, 0, true);
            new Uint8Array(localHeader, 30).set(nameBytes);

            localParts.push(new Uint8Array(localHeader), dataBytes);

            const centralHeader = new ArrayBuffer(46 + nameBytes.length);
            const cv = new DataView(centralHeader);
            cv.setUint32(0, 0x02014b50, true);
            cv.setUint16(4, 20, true);
            cv.setUint16(6, 20, true);
            cv.setUint16(8, 0, true);
            cv.setUint16(10, 0, true);
            cv.setUint16(12, 0, true);
            cv.setUint16(14, 0, true);
            cv.setUint32(16, crc, true);
            cv.setUint32(20, dataBytes.length, true);
            cv.setUint32(24, dataBytes.length, true);
            cv.setUint16(28, nameBytes.length, true);
            cv.setUint16(30, 0, true);
            cv.setUint16(32, 0, true);
            cv.setUint16(34, 0, true);
            cv.setUint16(36, 0, true);
            cv.setUint32(38, 0, true);
            cv.setUint32(42, offset, true);
            new Uint8Array(centralHeader, 46).set(nameBytes);

            centralParts.push(new Uint8Array(centralHeader));
            offset += 30 + nameBytes.length + dataBytes.length;
        }

        const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
        const eocd = new ArrayBuffer(22);
        const ev = new DataView(eocd);
        ev.setUint32(0, 0x06054b50, true);
        ev.setUint16(4, 0, true);
        ev.setUint16(6, 0, true);
        ev.setUint16(8, entries.length, true);
        ev.setUint16(10, entries.length, true);
        ev.setUint32(12, centralSize, true);
        ev.setUint32(16, offset, true);
        ev.setUint16(20, 0, true);

        return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        });
    }

    function xmlEsc(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function downloadBatchExcel() {
        const list = getFilteredSortedBatch();
        if (!list.length) return;

        const cols = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];
        const headers = [
            "S.No", "Register No", "Student Name", "Institution",
            "Course", "Term", "Exam Session", "Overall Result", "Marks %"
        ];

        const cell = (ref, val, style) =>
            `<c r="${ref}" t="inlineStr" s="${style}"><is><t>${xmlEsc(val)}</t></is></c>`;

        const rowsXml = [];
        rowsXml.push(`<row r="1">${headers.map((h, i) => cell(`${cols[i]}1`, h, 1)).join("")}</row>`);

        list.forEach((r, idx) => {
            const rowNum = idx + 2;
            const statusStyle = r.status === "PASS" ? 2 : r.status === "FAIL" ? 3 : 4;
            const vals = [
                { v: String(idx + 1), s: 4 },
                { v: r.registrationNo, s: 4 },
                { v: r.studentName, s: 5 },
                { v: r.institutionName, s: 5 },
                { v: r.course, s: 5 },
                { v: r.termName, s: 4 },
                { v: r.examSession, s: 4 },
                { v: r.status, s: statusStyle },
                { v: r.overallMarks, s: 4 }
            ];
            rowsXml.push(`<row r="${rowNum}">${vals.map((c, i) => cell(`${cols[i]}${rowNum}`, c.v, c.s)).join("")}</row>`);
        });

        const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<cols>
<col min="1" max="1" width="8" customWidth="1"/>
<col min="2" max="2" width="16" customWidth="1"/>
<col min="3" max="3" width="26" customWidth="1"/>
<col min="4" max="4" width="35" customWidth="1"/>
<col min="5" max="5" width="30" customWidth="1"/>
<col min="6" max="7" width="20" customWidth="1"/>
<col min="8" max="9" width="15" customWidth="1"/>
</cols>
<sheetData>${rowsXml.join("")}</sheetData>
</worksheet>`;

        const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="4">
<font><sz val="11"/><name val="Calibri"/></font>
<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
<font><b/><sz val="11"/><color rgb="FF276A3C"/><name val="Calibri"/></font>
<font><b/><sz val="11"/><color rgb="FF9C0006"/><name val="Calibri"/></font>
</fonts>
<fills count="5">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF2F5597"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFE2EFDA"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFFFC7CE"/></patternFill></fill>
</fills>
<borders count="2">
<border><left/><right/><top/><bottom/><diagonal/></border>
<border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border>
</borders>
<cellXfs count="6">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
</cellXfs>
</styleSheet>`;

        const blob = buildZip([
            {
                name: "[Content_Types].xml",
                content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`
            },
            {
                name: "_rels/.rels",
                content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
            },
            {
                name: "xl/workbook.xml",
                content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets><sheet name="Batch Results" sheetId="1" r:id="rId1"/></sheets>
</workbook>`
            },
            {
                name: "xl/_rels/workbook.xml.rels",
                content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
            },
            { name: "xl/styles.xml", content: stylesXml },
            { name: "xl/worksheets/sheet1.xml", content: sheetXml }
        ]);

        triggerDownload(blob, "results.xlsx");
    }

    batchForm?.addEventListener("submit", (e) => {
        e.preventDefault();
        startRegInput.blur();
        endRegInput.blur();
        customRollList.blur();
        runBatchLookup();
    });

    batchStopBtn?.addEventListener("click", () => {
        if (batchController) batchController.abort();
    });

    exportCsvBtn?.addEventListener("click", downloadBatchCsv);
    exportExcelBtn?.addEventListener("click", downloadBatchExcel);
    clearBatchBtn?.addEventListener("click", clearBatch);
})();
