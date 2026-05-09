ADA.audit.createContext = () => {
  ADA.state.elementToIssues = new Map();
  const issues = [];

  const add = (payload) => {
    const element = payload.element;
    const rule = payload.rule;
    const category = ADA.RULE_CATEGORY[rule] || "robust";

    const issue = {
      id: `${rule}-${Math.random().toString(36).slice(2, 9)}`,
      rule,
      category,
      severity: payload.severity,
      message: payload.message,
      recommendation: payload.recommendation,
      wcag: payload.wcag,
      selector: ADA.dom.getSelector(element)
    };

    if (element instanceof Element) {
      const bucket = ADA.state.elementToIssues.get(element);
      if (bucket) {
        bucket.push(issue);
      } else {
        ADA.state.elementToIssues.set(element, [issue]);
      }
    }

    issues.push(issue);
  };

  return { doc: document, add, issues };
};

ADA.audit.finalizeReport = (issues) => {
  const bySeverity = {
    critical: 0,
    serious: 0,
    moderate: 0,
    minor: 0
  };

  const byCategory = {
    perceivable: 0,
    operable: 0,
    understandable: 0,
    robust: 0
  };

  issues.forEach((issue) => {
    bySeverity[issue.severity] += 1;
    const cat = issue.category;
    if (Object.prototype.hasOwnProperty.call(byCategory, cat)) {
      byCategory[cat] += 1;
    } else {
      byCategory.robust += 1;
    }
  });

  const penalty = issues.reduce(
    (acc, issue) => acc + ADA.SEVERITY_PENALTY[issue.severity],
    0
  );
  const score = Math.max(0, 100 - penalty);

  return {
    title: document.title || "Untitled",
    url: window.location.href,
    generatedAt: new Date().toISOString(),
    score,
    totalIssues: issues.length,
    bySeverity,
    byCategory,
    issues
  };
};

ADA.audit.run = () => {
  const ctx = ADA.audit.createContext();
  ADA.ruleRunners.forEach((runner) => {
    runner(ctx);
  });
  const report = ADA.audit.finalizeReport(ctx.issues);
  ADA.state.report = report;
  return report;
};
