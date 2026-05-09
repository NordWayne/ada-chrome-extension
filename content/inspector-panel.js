ADA.ui.isClickInsideInspector = (event) => {
  return event.composedPath().some((node) => {
    return (
      node instanceof HTMLElement &&
      (node.id === ADA.INSPECTOR_HOST_ID || node.dataset?.adaInspector === "true")
    );
  });
};

ADA.ui.removeInspectorPanel = () => {
  document.getElementById(ADA.INSPECTOR_HOST_ID)?.remove();
  document.removeEventListener("keydown", ADA.ui.handleInspectorEscape, true);
};

ADA.ui.handleInspectorEscape = (event) => {
  if (event.key !== "Escape") {
    return;
  }

  ADA.ui.removeInspectorPanel();
};

ADA.ui.getIssuesForClickTarget = (target) => {
  if (!(target instanceof Element)) {
    return [];
  }

  const seen = new Set();
  const collected = [];
  let node = target;

  while (node && node.nodeType === Node.ELEMENT_NODE) {
    const bucket = ADA.state.elementToIssues.get(node);
    if (bucket?.length) {
      bucket.forEach((issue) => {
        if (!seen.has(issue.id)) {
          seen.add(issue.id);
          collected.push(issue);
        }
      });
    }
    node = node.parentElement;
  }

  collected.sort(
    (a, b) =>
      ADA.SEVERITY_ORDER.indexOf(a.severity) - ADA.SEVERITY_ORDER.indexOf(b.severity)
  );
  return collected;
};

ADA.ui.renderInspectorShadow = (shadowRoot, issues, selectorLabel) => {
  const panel = document.createElement("div");
  panel.className = "ada-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-label", "Замечания по доступности");

  const header = document.createElement("div");
  header.className = "ada-header";

  const title = document.createElement("strong");
  title.className = "ada-title";
  title.textContent =
    issues.length > 0
      ? `Замечаний: ${issues.length}`
      : "Замечаний по этому элементу нет";

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "ada-close";
  closeButton.textContent = "Закрыть";
  closeButton.setAttribute("aria-label", "Закрыть панель");

  const handleCloseClick = () => {
    ADA.ui.removeInspectorPanel();
  };

  closeButton.addEventListener("click", handleCloseClick);

  header.append(title, closeButton);

  const meta = document.createElement("p");
  meta.className = "ada-meta";
  meta.textContent = selectorLabel;

  const list = document.createElement("ul");
  list.className = "ada-list";

  issues.forEach((issue) => {
    const li = document.createElement("li");
    li.className = `ada-issue ada-severity-${issue.severity}`;

    const badge = document.createElement("span");
    badge.className = "ada-badge";
    badge.textContent = issue.severity;

    const rule = document.createElement("span");
    rule.className = "ada-rule";
    rule.textContent = `${issue.rule} · ${issue.category || "robust"} · WCAG ${issue.wcag}`;

    const msg = document.createElement("p");
    msg.className = "ada-msg";
    msg.textContent = issue.message;

    const rec = document.createElement("p");
    rec.className = "ada-rec";
    rec.textContent = `Решение: ${issue.recommendation}`;

    li.append(badge, rule, msg, rec);
    list.append(li);
  });

  if (issues.length === 0) {
    const hint = document.createElement("p");
    hint.className = "ada-hint";
    hint.textContent =
      "Попробуйте кликнуть по элементу с красной обводкой или по его родителю.";
    panel.append(header, meta, hint);
  } else {
    panel.append(header, meta, list);
  }

  shadowRoot.append(panel);
};

ADA.ui.showInspectorPanel = (issues, clientX, clientY, targetElement) => {
  ADA.ui.removeInspectorPanel();

  const host = document.createElement("div");
  host.id = ADA.INSPECTOR_HOST_ID;
  host.dataset.adaInspector = "true";
  host.setAttribute("role", "presentation");

  const shadow = host.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = `
    :host { all: initial; }
    .ada-panel {
      font-family: system-ui, Segoe UI, Roboto, sans-serif;
      font-size: 13px;
      line-height: 1.45;
      color: #e8eefc;
      background: #111c35;
      border: 1px solid #2a4578;
      border-radius: 12px;
      box-shadow: 0 12px 40px rgba(0,0,0,0.45);
      max-width: min(420px, calc(100vw - 24px));
      max-height: min(70vh, 480px);
      overflow: auto;
      padding: 12px;
    }
    .ada-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }
    .ada-title { font-size: 14px; }
    .ada-close {
      cursor: pointer;
      border: 1px solid #3d5a94;
      background: #1c2f55;
      color: #e8eefc;
      border-radius: 8px;
      padding: 6px 10px;
      font-size: 12px;
    }
    .ada-close:focus-visible { outline: 2px solid #6fa8ff; outline-offset: 2px; }
    .ada-meta {
      margin: 0 0 10px;
      font-size: 11px;
      color: #9fb3d9;
      word-break: break-word;
      font-family: ui-monospace, Consolas, monospace;
    }
    .ada-list { list-style: none; margin: 0; padding: 0; }
    .ada-issue {
      border: 1px solid #2a4578;
      border-radius: 10px;
      padding: 10px;
      margin-bottom: 8px;
      background: #162748;
    }
    .ada-badge {
      display: inline-block;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      padding: 2px 8px;
      border-radius: 6px;
      margin-right: 8px;
    }
    .ada-severity-critical .ada-badge { background: #501928; color: #ff8fa2; }
    .ada-severity-serious .ada-badge { background: #4f2d11; color: #ffb88f; }
    .ada-severity-moderate .ada-badge { background: #514311; color: #ffe39d; }
    .ada-severity-minor .ada-badge { background: #153829; color: #a4f0c5; }
    .ada-rule { font-size: 11px; color: #9aa7c2; }
    .ada-msg { margin: 8px 0 4px; }
    .ada-rec { margin: 0; font-size: 12px; color: #c5d4f0; }
    .ada-hint { margin: 8px 0 0; color: #9aa7c2; font-size: 12px; }
  `;

  shadow.append(style);

  const selectorLabel =
    targetElement instanceof Element ? ADA.dom.getSelector(targetElement) : "unknown";

  ADA.ui.renderInspectorShadow(shadow, issues, selectorLabel);

  host.style.cssText = [
    "position: fixed",
    "z-index: 2147483646",
    "pointer-events: auto",
    "left: 0",
    "top: 0",
    "width: 0",
    "height: 0"
  ].join(";");

  document.documentElement.append(host);

  const panel = shadow.querySelector(".ada-panel");
  if (!panel) {
    return;
  }

  const margin = 12;
  const panelRect = panel.getBoundingClientRect();
  let left = clientX + margin;
  let top = clientY + margin;

  if (left + panelRect.width > window.innerWidth - margin) {
    left = Math.max(margin, window.innerWidth - panelRect.width - margin);
  }
  if (top + panelRect.height > window.innerHeight - margin) {
    top = Math.max(margin, window.innerHeight - panelRect.height - margin);
  }

  panel.style.position = "fixed";
  panel.style.left = `${left}px`;
  panel.style.top = `${top}px`;

  document.addEventListener("keydown", ADA.ui.handleInspectorEscape, true);

  requestAnimationFrame(() => {
    shadow.querySelector(".ada-close")?.focus();
  });
};

ADA.ui.handleInspectClick = (event) => {
  if (!ADA.state.highlightEnabled || !ADA.state.report) {
    return;
  }

  if (ADA.ui.isClickInsideInspector(event)) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();

  const issues = ADA.ui.getIssuesForClickTarget(event.target);
  ADA.ui.showInspectorPanel(issues, event.clientX, event.clientY, event.target);
};

ADA.ui.attachInspectListeners = () => {
  if (ADA.state.inspectListenersAttached) {
    return;
  }

  document.addEventListener("click", ADA.ui.handleInspectClick, true);
  ADA.state.inspectListenersAttached = true;
};

ADA.ui.detachInspectListeners = () => {
  if (!ADA.state.inspectListenersAttached) {
    return;
  }

  document.removeEventListener("click", ADA.ui.handleInspectClick, true);
  ADA.state.inspectListenersAttached = false;
  ADA.ui.removeInspectorPanel();
};
