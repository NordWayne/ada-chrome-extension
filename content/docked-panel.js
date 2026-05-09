ADA.ui.DOCKED_PANEL_ID = "ada-audit-docked-panel";

ADA.ui.removeDockedPanel = () => {
  document.getElementById(ADA.ui.DOCKED_PANEL_ID)?.remove();
};

ADA.ui.openDockedPanel = (side) => {
  const normalizedSide = side === "left" ? "left" : "right";
  ADA.ui.removeDockedPanel();

  const container = document.createElement("aside");
  container.id = ADA.ui.DOCKED_PANEL_ID;
  container.setAttribute("role", "complementary");
  container.setAttribute("aria-label", "Ada Audit");
  container.style.position = "fixed";
  container.style.top = "0";
  container.style.bottom = "0";
  container.style.width = "min(560px, 46vw)";
  container.style.maxWidth = "100vw";
  container.style.zIndex = "2147483645";
  container.style.background = "#0f172a";
  container.style.borderLeft = normalizedSide === "right" ? "1px solid #263c69" : "none";
  container.style.borderRight = normalizedSide === "left" ? "1px solid #263c69" : "none";
  container.style.boxShadow = normalizedSide === "right"
    ? "-12px 0 40px rgba(0, 0, 0, 0.35)"
    : "12px 0 40px rgba(0, 0, 0, 0.35)";
  container.style.overflow = "hidden";
  container.style.left = normalizedSide === "left" ? "0" : "auto";
  container.style.right = normalizedSide === "right" ? "0" : "auto";

  const iframe = document.createElement("iframe");
  iframe.src = ADA.ext.runtime.getURL("popup/popup.html?mode=docked");
  iframe.title = "Ada Audit Docked Panel";
  iframe.style.width = "100%";
  iframe.style.height = "100%";
  iframe.style.border = "0";
  iframe.style.background = "#0f172a";

  container.append(iframe);
  document.documentElement.append(container);
};
