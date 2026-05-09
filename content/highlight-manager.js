ADA.ui.clearHighlights = () => {
  ADA.state.highlightedElements.forEach((element) => {
    element.style.outline = "";
    element.style.outlineOffset = "";
    element.removeAttribute("data-ada-highlight");
  });

  ADA.state.highlightedElements = [];
};

ADA.ui.applyHighlights = () => {
  ADA.ui.clearHighlights();
  if (!ADA.state.report || !ADA.state.highlightEnabled) {
    return;
  }

  ADA.state.elementToIssues.forEach((issueList, element) => {
    if (!issueList?.length || !element?.isConnected) {
      return;
    }

    element.style.outline = "3px solid #ff4d67";
    element.style.outlineOffset = "2px";
    element.setAttribute("data-ada-highlight", "true");
    ADA.state.highlightedElements.push(element);
  });
};
