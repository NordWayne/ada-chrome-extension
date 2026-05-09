ADA.color.clamp255 = (value) => Math.min(255, Math.max(0, value));

ADA.color.clamp01 = (value) => Math.min(1, Math.max(0, value));

ADA.color.parseCssColor = (value) => {
  if (!value || typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim().toLowerCase();
  if (trimmed === "transparent") {
    return null;
  }

  const funcMatch = trimmed.match(/^rgba?\(\s*(.+)\s*\)$/i);
  if (!funcMatch) {
    return null;
  }

  const parts = funcMatch[1]
    .split(",")
    .map((part) => Number.parseFloat(part.trim()))
    .filter((n) => !Number.isNaN(n));

  if (parts.length < 3) {
    return null;
  }

  const [rRaw, gRaw, bRaw, aRaw = 1] = parts;
  const a = ADA.color.clamp01(aRaw);
  if (a < 0.001) {
    return null;
  }

  return {
    r: ADA.color.clamp255(rRaw),
    g: ADA.color.clamp255(gRaw),
    b: ADA.color.clamp255(bRaw),
    a
  };
};

ADA.color.getEffectiveOpaqueBackgroundRgb = (element) => {
  const chain = [];
  let node = element;

  while (node && node.nodeType === Node.ELEMENT_NODE) {
    chain.push(node);
    node = node.parentElement;
  }

  const rootToElement = [...chain].reverse();

  let baseR = 255;
  let baseG = 255;
  let baseB = 255;

  rootToElement.forEach((el) => {
    const parsed = ADA.color.parseCssColor(getComputedStyle(el).backgroundColor);
    if (!parsed) {
      return;
    }

    const { r, g, b, a } = parsed;
    baseR = r * a + baseR * (1 - a);
    baseG = g * a + baseG * (1 - a);
    baseB = b * a + baseB * (1 - a);
  });

  return {
    r: ADA.color.clamp255(Math.round(baseR)),
    g: ADA.color.clamp255(Math.round(baseG)),
    b: ADA.color.clamp255(Math.round(baseB))
  };
};

ADA.color.getEffectiveOpaqueForegroundRgb = (foreground, backgroundRgb) => {
  const { r, g, b, a } = foreground;
  const alpha = ADA.color.clamp01(a);
  return {
    r: ADA.color.clamp255(Math.round(r * alpha + backgroundRgb.r * (1 - alpha))),
    g: ADA.color.clamp255(Math.round(g * alpha + backgroundRgb.g * (1 - alpha))),
    b: ADA.color.clamp255(Math.round(b * alpha + backgroundRgb.b * (1 - alpha)))
  };
};

ADA.color.relativeLuminance = ({ r, g, b }) => {
  const normalize = (channel) => {
    const c = channel / 255;
    if (c <= 0.03928) {
      return c / 12.92;
    }

    return ((c + 0.055) / 1.055) ** 2.4;
  };

  return 0.2126 * normalize(r) + 0.7152 * normalize(g) + 0.0722 * normalize(b);
};

ADA.color.getContrastRatio = (foreground, background) => {
  const l1 = ADA.color.relativeLuminance(foreground);
  const l2 = ADA.color.relativeLuminance(background);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
};
