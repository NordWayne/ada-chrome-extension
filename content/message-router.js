ADA.ext.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "RUN_A11Y_AUDIT") {
    ADA.ui.detachInspectListeners();
    const report = ADA.audit.run();
    ADA.ui.applyHighlights();
    if (ADA.state.highlightEnabled) {
      ADA.ui.attachInspectListeners();
    }
    sendResponse({ ok: true, report });
    return true;
  }

  if (message.type === "TOGGLE_HIGHLIGHTS") {
    ADA.state.highlightEnabled = Boolean(message.enabled);
    ADA.ui.applyHighlights();
    if (ADA.state.highlightEnabled) {
      ADA.ui.attachInspectListeners();
    } else {
      ADA.ui.detachInspectListeners();
    }
    sendResponse({ ok: true, highlightEnabled: ADA.state.highlightEnabled });
    return true;
  }

  if (message.type === "GET_LAST_REPORT") {
    sendResponse({ ok: true, report: ADA.state.report });
    return true;
  }

  if (message.type === "OPEN_DOCKED_PANEL") {
    ADA.ui.openDockedPanel(message.side);
    sendResponse({ ok: true });
    return true;
  }

  if (message.type === "CLOSE_DOCKED_PANEL") {
    ADA.ui.removeDockedPanel();
    sendResponse({ ok: true });
    return true;
  }

  return false;
});
