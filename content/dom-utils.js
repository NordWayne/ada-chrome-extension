ADA.dom.getSelector = (element) => {
  if (!element || !(element instanceof Element)) {
    return "unknown";
  }

  if (element.id) {
    const id = element.id;
    if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
      return `#${CSS.escape(id)}`;
    }

    if (/^[a-zA-Z_][\w.-]*$/.test(id)) {
      return `#${id}`;
    }
  }

  const parts = [];
  let currentNode = element;

  while (currentNode && currentNode.nodeType === Node.ELEMENT_NODE && parts.length < 4) {
    let part = currentNode.nodeName.toLowerCase();

    if (currentNode.classList.length > 0) {
      const className = currentNode.classList.item(0);
      if (className) {
        part += `.${className}`;
      }
    }

    const parent = currentNode.parentElement;
    if (parent) {
      const siblings = [...parent.children].filter(
        (sibling) => sibling.nodeName === currentNode.nodeName
      );
      if (siblings.length > 1) {
        part += `:nth-of-type(${siblings.indexOf(currentNode) + 1})`;
      }
    }

    parts.unshift(part);
    currentNode = currentNode.parentElement;
  }

  return parts.join(" > ");
};

ADA.dom.hasAccessibleName = (element) => {
  if (!element) {
    return false;
  }

  const ariaLabel = element.getAttribute("aria-label");
  const ariaLabelledby = element.getAttribute("aria-labelledby");
  const title = element.getAttribute("title");
  const text = element.textContent?.trim();
  const value = element.getAttribute("value");

  return Boolean(
    (ariaLabel && ariaLabel.trim()) ||
      (ariaLabelledby && ariaLabelledby.trim()) ||
      (title && title.trim()) ||
      (text && text.trim()) ||
      (value && value.trim())
  );
};

ADA.dom.hasFormControlLabel = (doc, control) => {
  if (control.closest("label")) {
    return true;
  }

  const controlId = control.getAttribute("id");
  if (controlId) {
    const linked = [...doc.getElementsByTagName("label")].some(
      (label) => label.htmlFor === controlId
    );
    if (linked) {
      return true;
    }
  }

  const hasAriaLabel = control.getAttribute("aria-label")?.trim();
  const hasAriaLabelledby = control.getAttribute("aria-labelledby")?.trim();

  return Boolean(hasAriaLabel || hasAriaLabelledby);
};

ADA.dom.getMainTargetId = (doc) => {
  const main = doc.querySelector("main[id],[role='main'][id]");
  return main?.id || null;
};

ADA.dom.hasSkipLinkToTarget = (doc, targetId) => {
  if (!targetId) {
    return false;
  }

  return [...doc.querySelectorAll("a[href^='#']")].some((anchor) => {
    const href = (anchor.getAttribute("href") || "").trim();
    if (!href || href.charAt(0) !== "#") {
      return false;
    }

    const fragment = href.slice(1);
    try {
      return decodeURIComponent(fragment) === targetId;
    } catch (e) {
      return fragment === targetId;
    }
  });
};
