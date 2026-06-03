ADA.INSPECTOR_HOST_ID = "ada-audit-inspector-host";
ADA.SEVERITY_PENALTY = {
  critical: 12,
  serious: 8,
  moderate: 4,
  minor: 2
};
ADA.SEVERITY_ORDER = ["critical", "serious", "moderate", "minor"];
ADA.FOCUSABLE_SELECTOR =
  "a[href],button,input,select,textarea,[tabindex]:not([tabindex='-1'])";
ADA.CONTRAST_TEXT_SELECTOR = "p,span,li,a,button,label,h1,h2,h3,h4,h5,h6";
ADA.CONTRAST_SAMPLE_LIMIT = 250;
ADA.RULE_CATEGORY = {
  "html-lang": "understandable",
  "document-title": "operable",
  "meta-charset": "robust",
  "meta-viewport": "operable",
  "viewport-zoom-lock": "perceivable",
  "image-alt": "perceivable",
  "image-empty-alt": "perceivable",
  "form-label": "perceivable",
  "placeholder-not-label": "perceivable",
  "button-name": "operable",
  "button-type-form": "operable",
  "link-purpose": "operable",
  "heading-order": "perceivable",
  "h1-missing": "perceivable",
  "h1-multiple": "perceivable",
  "duplicate-id": "robust",
  "iframe-title": "robust",
  "object-title": "robust",
  "canvas-name": "perceivable",
  "svg-name": "perceivable",
  "video-captions": "perceivable",
  "aria-hidden-focusable": "robust",
  "aria-hidden-body": "robust",
  "input-image-alt": "perceivable",
  "area-alt": "operable",
  "meta-refresh": "operable",
  "broken-aria-reference": "robust",
  "empty-heading": "perceivable",
  "html-lang-valid": "understandable",
  "valid-lang": "understandable",
  "html-xml-lang-mismatch": "understandable",
  "listitem": "perceivable",
  "role-img-alt": "perceivable",
  "nested-interactive": "operable",
  "aria-valid-role": "robust",
  "target-size": "operable",
  "tabindex-positive": "operable",
  "main-landmark": "perceivable",
  "color-contrast": "perceivable",
  "fieldset-legend": "perceivable",
  "list-structure": "perceivable",
  "table-header": "perceivable",
  "skip-link": "operable",
  "autocomplete-missing": "perceivable"
};
