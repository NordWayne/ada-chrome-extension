const state = {
  activeTabId: null,
  report: null,
  highlightEnabled: false
};

const ext = globalThis.browser || globalThis.chrome;

const severityOrder = ["critical", "serious", "moderate", "minor"];

const elements = {
  runAuditButton: document.getElementById("runAuditButton"),
  toggleHighlightButton: document.getElementById("toggleHighlightButton"),
  copyReportButton: document.getElementById("copyReportButton"),
  exportJsonButton: document.getElementById("exportJsonButton"),
  exportCsvButton: document.getElementById("exportCsvButton"),
  openDockLeftButton: document.getElementById("openDockLeftButton"),
  openDockRightButton: document.getElementById("openDockRightButton"),
  closeDockButton: document.getElementById("closeDockButton"),
  severityFilter: document.getElementById("severityFilter"),
  categoryFilter: document.getElementById("categoryFilter"),
  issueSearchInput: document.getElementById("issueSearchInput"),
  issuesScrollRegion: document.getElementById("issuesScrollRegion"),
  issuesListSummary: document.getElementById("issuesListSummary"),
  scrollIssuesTopButton: document.getElementById("scrollIssuesTopButton"),
  issuesList: document.getElementById("issuesList"),
  statusMessage: document.getElementById("statusMessage"),
  scoreValue: document.getElementById("scoreValue"),
  scoreCircle: document.getElementById("scoreCircle"),
  auditedPageTitle: document.getElementById("auditedPageTitle"),
  auditedPageUrl: document.getElementById("auditedPageUrl"),
  generatedAtText: document.getElementById("generatedAtText"),
  criticalCount: document.getElementById("criticalCount"),
  seriousCount: document.getElementById("seriousCount"),
  moderateCount: document.getElementById("moderateCount"),
  minorCount: document.getElementById("minorCount"),
  perceivableCount: document.getElementById("perceivableCount"),
  operableCount: document.getElementById("operableCount"),
  understandableCount: document.getElementById("understandableCount"),
  robustCount: document.getElementById("robustCount")
};

const setStatus = (message) => {
  elements.statusMessage.textContent = message;
};

const isDockedMode = () => {
  const search = new URLSearchParams(window.location.search);
  return search.get("mode") === "docked";
};

const applyLayoutMode = () => {
  if (!isDockedMode()) {
    return;
  }

  document.body.classList.add("docked-mode");
};

const getActiveTab = async () => {
  const tabs = await ext.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
};

const sendMessageToActiveTab = async (payload) => {
  if (!state.activeTabId) {
    throw new Error("Нет активной вкладки для проверки.");
  }

  return ext.tabs.sendMessage(state.activeTabId, payload);
};

const getScoreColor = (score) => {
  if (score >= 90) {
    return "#61d095";
  }
  if (score >= 70) {
    return "#ffd166";
  }
  if (score >= 50) {
    return "#ff8c42";
  }
  return "#ff4d67";
};

const ReportView = {
  updateIssuesListSummary: ({ shown, total, hasReport }) => {
    if (!elements.issuesListSummary) {
      return;
    }

    if (!hasReport) {
      elements.issuesListSummary.textContent =
        "Отчёт не загружен — нажмите «Проверить», чтобы получить список.";
      return;
    }

    if (total === 0) {
      elements.issuesListSummary.textContent = "Замечаний нет.";
      return;
    }

    if (shown === 0) {
      elements.issuesListSummary.textContent = `По фильтрам: 0 из ${total}`;
      return;
    }

    if (shown === total) {
      elements.issuesListSummary.textContent = `В списке: ${shown} замечаний`;
      return;
    }

    elements.issuesListSummary.textContent = `По фильтрам: ${shown} из ${total}`;
  },

  scrollIssuesListToTop: () => {
    elements.issuesScrollRegion?.scrollTo({ top: 0, behavior: "smooth" });
  },

  syncScrollTopButton: () => {
    if (!elements.scrollIssuesTopButton || !elements.issuesScrollRegion) {
      return;
    }

    elements.scrollIssuesTopButton.disabled =
      elements.issuesScrollRegion.scrollTop < 8;
  },

  renderSummary: (report) => {
    elements.scoreValue.textContent = String(report.score);
    elements.scoreCircle.style.borderColor = getScoreColor(report.score);
    elements.auditedPageTitle.textContent = report.title || "Untitled";
    elements.auditedPageUrl.textContent = report.url;
    elements.generatedAtText.textContent = `Обновлено: ${new Date(report.generatedAt).toLocaleString()}`;

    elements.criticalCount.textContent = String(report.bySeverity.critical);
    elements.seriousCount.textContent = String(report.bySeverity.serious);
    elements.moderateCount.textContent = String(report.bySeverity.moderate);
    elements.minorCount.textContent = String(report.bySeverity.minor);

    const bc = report.byCategory || {
      perceivable: 0,
      operable: 0,
      understandable: 0,
      robust: 0
    };
    elements.perceivableCount.textContent = String(bc.perceivable);
    elements.operableCount.textContent = String(bc.operable);
    elements.understandableCount.textContent = String(bc.understandable);
    elements.robustCount.textContent = String(bc.robust);
  },

  createIssueElement: (issue) => {
    const item = document.createElement("li");
    item.className = `issue ${issue.severity}`;

    const top = document.createElement("div");
    top.className = "issue-top";

    const tag = document.createElement("span");
    tag.className = `tag ${issue.severity}`;
    tag.textContent = issue.severity;

    const cat = document.createElement("span");
    cat.className = "tag-cat";
    cat.textContent = issue.category || "robust";

    const rule = document.createElement("span");
    rule.className = "issue-meta";
    rule.textContent = `${issue.rule} · WCAG ${issue.wcag}`;
    rule.style.flex = "1";
    rule.style.minWidth = "120px";

    top.append(tag, cat, rule);

    const message = document.createElement("p");
    message.textContent = issue.message;

    const recommendation = document.createElement("p");
    recommendation.textContent = `Решение: ${issue.recommendation}`;

    const selector = document.createElement("p");
    selector.className = "selector";
    selector.textContent = issue.selector;

    item.append(top, message, recommendation, selector);
    return item;
  },

  getSearchNeedle: () => {
    return elements.issueSearchInput.value.trim().toLowerCase();
  },

  renderIssues: () => {
    elements.issuesList.innerHTML = "";

    if (elements.issuesScrollRegion) {
      elements.issuesScrollRegion.scrollTop = 0;
    }

    if (!state.report) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = "Нажмите «Проверить», чтобы получить отчет.";
      elements.issuesList.append(empty);
      ReportView.updateIssuesListSummary({
        shown: 0,
        total: 0,
        hasReport: false
      });
      ReportView.syncScrollTopButton();
      return;
    }

    const severityValue = elements.severityFilter.value;
    const categoryValue = elements.categoryFilter.value;
    const needle = ReportView.getSearchNeedle();

    let issues = [...state.report.issues];
    const total = issues.length;

    issues.sort(
      (a, b) => severityOrder.indexOf(a.severity) - severityOrder.indexOf(b.severity)
    );

    if (severityValue !== "all") {
      issues = issues.filter((issue) => issue.severity === severityValue);
    }

    if (categoryValue !== "all") {
      issues = issues.filter((issue) => (issue.category || "robust") === categoryValue);
    }

    if (needle) {
      issues = issues.filter((issue) => {
        const hay = [
          issue.rule,
          issue.message,
          issue.recommendation,
          issue.selector,
          issue.wcag,
          issue.category || ""
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(needle);
      });
    }

    if (issues.length === 0) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = "По фильтрам ничего не найдено.";
      elements.issuesList.append(empty);
      ReportView.updateIssuesListSummary({
        shown: 0,
        total,
        hasReport: true
      });
      ReportView.syncScrollTopButton();
      return;
    }

    issues.forEach((issue) => {
      elements.issuesList.append(ReportView.createIssueElement(issue));
    });

    ReportView.updateIssuesListSummary({
      shown: issues.length,
      total,
      hasReport: true
    });
    ReportView.syncScrollTopButton();
  }
};

const downloadFile = (filename, content, mime) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

const toCsv = (report) => {
  const header = [
    "severity",
    "category",
    "rule",
    "wcag",
    "message",
    "recommendation",
    "selector"
  ];

  const escape = (value) => `"${String(value).replaceAll("\"", "\"\"")}"`;
  const rows = report.issues.map((issue) =>
    [
      issue.severity,
      issue.category || "robust",
      issue.rule,
      issue.wcag,
      issue.message,
      issue.recommendation,
      issue.selector
    ]
      .map(escape)
      .join(",")
  );

  return [header.join(","), ...rows].join("\n");
};

const handleRunAudit = async () => {
  setStatus("Запускаю аудит...");

  try {
    const response = await sendMessageToActiveTab({ type: "RUN_A11Y_AUDIT" });
    if (!response || !response.ok || !response.report) {
      setStatus("Не удалось получить отчет.");
      return;
    }

    state.report = response.report;
    ReportView.renderSummary(state.report);
    ReportView.renderIssues();
    setStatus(`Готово: найдено ${state.report.totalIssues} проблем.`);
  } catch (error) {
    setStatus("Не удалось проверить страницу. Откройте обычный сайт (не chrome://).");
  }
};

const handleToggleHighlight = async () => {
  if (!state.report) {
    setStatus("Сначала выполните проверку.");
    return;
  }

  state.highlightEnabled = !state.highlightEnabled;
  try {
    await sendMessageToActiveTab({
      type: "TOGGLE_HIGHLIGHTS",
      enabled: state.highlightEnabled
    });
    elements.toggleHighlightButton.textContent = `Подсветка: ${
      state.highlightEnabled ? "On" : "Off"
    }`;
    setStatus(
      state.highlightEnabled
        ? "Подсветка включена. Кликайте по элементам на странице — откроется панель с ошибками. Esc — закрыть."
        : "Подсветка выключена."
    );
  } catch (error) {
    setStatus("Не удалось переключить подсветку.");
  }
};

const handleCopyReport = async () => {
  if (!state.report) {
    setStatus("Нет отчета для копирования.");
    return;
  }

  try {
    await navigator.clipboard.writeText(JSON.stringify(state.report, null, 2));
    setStatus("Отчет скопирован в буфер обмена.");
  } catch (error) {
    setStatus("Не удалось скопировать отчет.");
  }
};

const handleExportJson = () => {
  if (!state.report) {
    setStatus("Нет отчета для экспорта.");
    return;
  }

  const filename = `ada-audit-${Date.now()}.json`;
  downloadFile(filename, JSON.stringify(state.report, null, 2), "application/json");
  setStatus("JSON-отчет сохранен.");
};

const handleExportCsv = () => {
  if (!state.report) {
    setStatus("Нет отчета для экспорта.");
    return;
  }

  const filename = `ada-audit-${Date.now()}.csv`;
  downloadFile(filename, toCsv(state.report), "text/csv;charset=utf-8");
  setStatus("CSV-отчет сохранен.");
};

const handleSeverityFilterChange = () => {
  ReportView.renderIssues();
};

const handleCategoryFilterChange = () => {
  ReportView.renderIssues();
};

const handleIssueSearchInput = () => {
  ReportView.renderIssues();
};

const handleScrollIssuesTop = () => {
  ReportView.scrollIssuesListToTop();
};

const handleIssuesScrollRegionScroll = () => {
  ReportView.syncScrollTopButton();
};

const handleOpenDockPanel = async (side) => {
  try {
    await sendMessageToActiveTab({
      type: "OPEN_DOCKED_PANEL",
      side
    });
    setStatus(`Панель открыта ${side === "left" ? "слева" : "справа"}.`);
  } catch (error) {
    setStatus("Не удалось открыть боковую панель на странице.");
  }
};

const handleCloseDockPanel = async () => {
  try {
    await sendMessageToActiveTab({
      type: "CLOSE_DOCKED_PANEL"
    });
    setStatus("Боковая панель закрыта.");
  } catch (error) {
    setStatus("Не удалось закрыть боковую панель.");
  }
};

const initialize = async () => {
  applyLayoutMode();

  const activeTab = await getActiveTab();
  if (!activeTab || !activeTab.id) {
    setStatus("Активная вкладка не найдена.");
    return;
  }

  state.activeTabId = activeTab.id;

  try {
    const response = await sendMessageToActiveTab({ type: "GET_LAST_REPORT" });
    if (response?.ok && response.report) {
      state.report = response.report;
      ReportView.renderSummary(state.report);
      ReportView.renderIssues();
      setStatus("Загружен последний отчет для текущей вкладки.");
      return;
    }
  } catch {}

  ReportView.renderIssues();
};

elements.runAuditButton.addEventListener("click", handleRunAudit);
elements.toggleHighlightButton.addEventListener("click", handleToggleHighlight);
elements.copyReportButton.addEventListener("click", handleCopyReport);
elements.exportJsonButton.addEventListener("click", handleExportJson);
elements.exportCsvButton.addEventListener("click", handleExportCsv);
elements.severityFilter.addEventListener("change", handleSeverityFilterChange);
elements.categoryFilter.addEventListener("change", handleCategoryFilterChange);
elements.issueSearchInput.addEventListener("input", handleIssueSearchInput);
elements.scrollIssuesTopButton?.addEventListener("click", handleScrollIssuesTop);
elements.issuesScrollRegion?.addEventListener("scroll", handleIssuesScrollRegionScroll);
elements.openDockLeftButton?.addEventListener("click", () => handleOpenDockPanel("left"));
elements.openDockRightButton?.addEventListener("click", () => handleOpenDockPanel("right"));
elements.closeDockButton?.addEventListener("click", handleCloseDockPanel);

initialize();
