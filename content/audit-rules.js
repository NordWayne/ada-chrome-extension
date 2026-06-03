ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;
  const html = doc.documentElement;

  if (!html.getAttribute("lang")) {
    add({
      rule: "html-lang",
      severity: "moderate",
      message: "У тега html отсутствует атрибут lang.",
      recommendation: "Добавьте lang, например <html lang=\"ru\">.",
      wcag: "3.1.1",
      element: html
    });
  }
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  if (!doc.title || !doc.title.trim()) {
    add({
      rule: "document-title",
      severity: "serious",
      message: "У страницы отсутствует <title>.",
      recommendation: "Добавьте уникальный и понятный title в head.",
      wcag: "2.4.2",
      element: doc.head || doc.documentElement
    });
  }
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  if (doc.querySelector("meta[charset]")) {
    return;
  }

  const hasHttpCharset = [...doc.querySelectorAll("meta[http-equiv]")].some((meta) => {
    const he = (meta.getAttribute("http-equiv") || "").toLowerCase();
    const content = (meta.getAttribute("content") || "").toLowerCase();
    return he === "content-type" && content.includes("charset");
  });

  if (!hasHttpCharset) {
    add({
      rule: "meta-charset",
      severity: "minor",
      message: "Не найден meta charset или Content-Type с charset.",
      recommendation: "Добавьте <meta charset=\"utf-8\"> в начале head.",
      wcag: "4.1.1",
      element: doc.head || doc.documentElement
    });
  }
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;
  const viewport = doc.querySelector("meta[name=\"viewport\"]");

  if (!viewport) {
    add({
      rule: "meta-viewport",
      severity: "moderate",
      message: "Отсутствует meta viewport.",
      recommendation: "Добавьте meta viewport для корректного масштаба на мобильных устройствах.",
      wcag: "1.3.3",
      element: doc.head || doc.documentElement
    });
    return;
  }

  const raw = viewport.getAttribute("content") || "";
  const locksZoom = raw.split(",").some((pair) => {
    const segment = pair.trim();
    if (!segment) {
      return false;
    }

    const eq = segment.indexOf("=");
    if (eq === -1) {
      return false;
    }

    const key = segment.slice(0, eq).trim().toLowerCase();
    const value = segment.slice(eq + 1).trim().toLowerCase();

    if (key === "user-scalable" && (value === "no" || value === "0")) {
      return true;
    }

    if (key === "maximum-scale") {
      const num = Number.parseFloat(value);
      if (!Number.isNaN(num) && num < 2) {
        return true;
      }
    }

    return false;
  });

  if (locksZoom) {
    add({
      rule: "viewport-zoom-lock",
      severity: "serious",
      message: "Viewport ограничивает масштабирование (user-scalable=no или maximum-scale < 2).",
      recommendation: "Разрешите масштабирование до 200%: не блокируйте zoom и maximum-scale ≥ 2.",
      wcag: "1.4.4",
      element: viewport
    });
  }
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("img")].forEach((image) => {
    if (!image.hasAttribute("alt")) {
      add({
        rule: "image-alt",
        severity: "serious",
        message: "Изображение без alt-атрибута.",
        recommendation: "Добавьте alt для информативных изображений.",
        wcag: "1.1.1",
        element: image
      });
      return;
    }

    if (!image.getAttribute("alt")?.trim()) {
      const role = image.getAttribute("role");
      if (role !== "presentation") {
        add({
          rule: "image-empty-alt",
          severity: "moderate",
          message: "У изображения пустой alt без role=\"presentation\".",
          recommendation:
            "Заполните alt или укажите role=\"presentation\" для декоративного изображения.",
          wcag: "1.1.1",
          element: image
        });
      }
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("input, select, textarea")].forEach((control) => {
    const labeled = ADA.dom.hasFormControlLabel(doc, control);
    if (labeled) {
      return;
    }

    if (control.hasAttribute("placeholder")) {
      add({
        rule: "placeholder-not-label",
        severity: "serious",
        message: "У поля есть placeholder, но нет доступной подписи (label / aria).",
        recommendation: "Placeholder не заменяет label: добавьте связанный label или aria-label.",
        wcag: "3.3.2",
        element: control
      });
      return;
    }

    add({
      rule: "form-label",
      severity: "serious",
      message: "Элемент формы не имеет доступного label.",
      recommendation: "Свяжите элемент с label через for/id или aria-label.",
      wcag: "1.3.1",
      element: control
    });
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("button, [role=\"button\"]")].forEach((button) => {
    if (!ADA.dom.hasAccessibleName(button)) {
      add({
        rule: "button-name",
        severity: "serious",
        message: "Кнопка без доступного имени.",
        recommendation: "Добавьте текст кнопки или aria-label.",
        wcag: "4.1.2",
        element: button
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("form button:not([type])")].forEach((button) => {
    add({
      rule: "button-type-form",
      severity: "moderate",
      message: "Кнопка внутри формы без атрибута type (по умолчанию submit).",
      recommendation: "Укажите type=\"button\" или type=\"submit\" явно.",
      wcag: "3.2.2",
      element: button
    });
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("a[href]")].forEach((link) => {
    const href = link.getAttribute("href") || "";
    const text = link.textContent?.trim() || "";
    const ariaLabel = link.getAttribute("aria-label") || "";
    const isTextMissing = !text && !ariaLabel.trim();
    const isSuspiciousHref = href.startsWith("javascript:") || href === "#";

    if (isTextMissing || isSuspiciousHref) {
      add({
        rule: "link-purpose",
        severity: "moderate",
        message: "Ссылка имеет неочевидное назначение.",
        recommendation: "Добавьте понятный текст или aria-label и корректный href.",
        wcag: "2.4.4",
        element: link
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;
  const headingLevels = [...doc.querySelectorAll("h1, h2, h3, h4, h5, h6")].map((heading) => ({
    element: heading,
    level: Number(heading.tagName.slice(1))
  }));

  headingLevels.forEach((entry, index) => {
    if (index === 0) {
      return;
    }

    const prev = headingLevels[index - 1];
    if (entry.level - prev.level > 1) {
      add({
        rule: "heading-order",
        severity: "moderate",
        message: `Нарушен порядок заголовков: после h${prev.level} идет h${entry.level}.`,
        recommendation: "Используйте последовательную иерархию заголовков.",
        wcag: "1.3.1",
        element: entry.element
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;
  const h1List = [...doc.querySelectorAll("h1")];
  const anyHeading = doc.querySelector("h1, h2, h3, h4, h5, h6");

  if (anyHeading && h1List.length === 0) {
    add({
      rule: "h1-missing",
      severity: "moderate",
      message: "На странице есть заголовки, но нет единственного h1.",
      recommendation: "Добавьте h1 как главный заголовок страницы.",
      wcag: "1.3.1",
      element: doc.body
    });
  }

  if (h1List.length > 1) {
    h1List.slice(1).forEach((heading) => {
      add({
        rule: "h1-multiple",
        severity: "minor",
        message: "Несколько элементов h1 на одной странице.",
        recommendation: "Оставьте один h1, остальные замените на h2–h6.",
        wcag: "1.3.1",
        element: heading
      });
    });
  }
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;
  const duplicateMap = new Map();

  [...doc.querySelectorAll("[id]")].forEach((element) => {
    const id = element.id;
    if (!duplicateMap.has(id)) {
      duplicateMap.set(id, []);
    }
    duplicateMap.get(id).push(element);
  });

  duplicateMap.forEach((elements) => {
    if (elements.length < 2) {
      return;
    }

    elements.forEach((element) => {
      add({
        rule: "duplicate-id",
        severity: "moderate",
        message: `Дублирующийся id=\"${element.id}\".`,
        recommendation: "Используйте уникальные id в документе.",
        wcag: "4.1.1",
        element
      });
    });
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("iframe")].forEach((iframe) => {
    if (!iframe.getAttribute("title")?.trim()) {
      add({
        rule: "iframe-title",
        severity: "serious",
        message: "Iframe без title.",
        recommendation: "Добавьте информативный атрибут title для iframe.",
        wcag: "4.1.2",
        element: iframe
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("object")].forEach((objectEl) => {
    const title = objectEl.getAttribute("title")?.trim();
    const aria = objectEl.getAttribute("aria-label")?.trim();
    if (!title && !aria) {
      add({
        rule: "object-title",
        severity: "serious",
        message: "Элемент object без title или aria-label.",
        recommendation: "Добавьте title или aria-label с описанием встраиваемого объекта.",
        wcag: "4.1.2",
        element: objectEl
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("canvas")].forEach((canvas) => {
    const aria = canvas.getAttribute("aria-label")?.trim();
    const labelledBy = canvas.getAttribute("aria-labelledby")?.trim();
    const text = canvas.textContent?.trim();
    if (!aria && !labelledBy && !text) {
      add({
        rule: "canvas-name",
        severity: "moderate",
        message: "Canvas без текстовой альтернативы.",
        recommendation: "Добавьте aria-label, aria-labelledby или fallback-текст внутри canvas.",
        wcag: "1.1.1",
        element: canvas
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("svg")].forEach((svg) => {
    if (svg.getAttribute("aria-hidden") === "true") {
      return;
    }

    if (svg.getAttribute("role") === "presentation" || svg.getAttribute("role") === "none") {
      return;
    }

    const aria = svg.getAttribute("aria-label")?.trim();
    const labelledBy = svg.getAttribute("aria-labelledby")?.trim();
    const titleEl = svg.querySelector("title");
    const titleText = titleEl?.textContent?.trim();

    if (aria || labelledBy || titleText) {
      return;
    }

    add({
      rule: "svg-name",
      severity: "moderate",
      message: "SVG без доступного имени (title / aria-label / aria-labelledby).",
      recommendation: "Добавьте <title>, aria-label или aria-labelledby для информативной графики.",
      wcag: "1.1.1",
      element: svg
    });
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("video")].forEach((video) => {
    const tracks = [...video.querySelectorAll("track")];
    const hasCaptions = tracks.some((track) => {
      const kind = (track.getAttribute("kind") || "").toLowerCase();
      return kind === "captions" || kind === "subtitles";
    });

    if (!hasCaptions) {
      add({
        rule: "video-captions",
        severity: "serious",
        message: "Видео без дорожек субтитров или captions.",
        recommendation: "Добавьте track kind=\"captions\" или subtitles с VTT.",
        wcag: "1.2.2",
        element: video
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll(ADA.FOCUSABLE_SELECTOR)].forEach((element) => {
    if (element.getAttribute("aria-hidden") === "true") {
      add({
        rule: "aria-hidden-focusable",
        severity: "critical",
        message: "Фокусируемый элемент помечен aria-hidden=\"true\".",
        recommendation: "Удалите aria-hidden или сделайте элемент нефокусируемым.",
        wcag: "4.1.2",
        element
      });
    }

    const rect = element.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && (rect.width < 24 || rect.height < 24)) {
      add({
        rule: "target-size",
        severity: "minor",
        message: "Слишком маленькая область интерактивного элемента.",
        recommendation: "Сделайте интерактивные элементы минимум 24×24px.",
        wcag: "2.5.8",
        element
      });
    }

    const tabIndex = element.getAttribute("tabindex");
    if (tabIndex !== null && tabIndex !== "") {
      const value = Number.parseInt(tabIndex, 10);
      if (!Number.isNaN(value) && value > 0) {
        add({
          rule: "tabindex-positive",
          severity: "moderate",
          message: `Положительный tabindex=\"${tabIndex}\" нарушает порядок фокуса.`,
          recommendation: "Избегайте tabindex > 0; используйте 0 или естественный порядок DOM.",
          wcag: "2.4.3",
          element
        });
      }
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  if (!doc.querySelector("main, [role=\"main\"]")) {
    add({
      rule: "main-landmark",
      severity: "minor",
      message: "Отсутствует основной landmark (main).",
      recommendation: "Добавьте <main> или role=\"main\" для основной области.",
      wcag: "1.3.1",
      element: doc.body
    });
  }
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;
  const mainId = ADA.dom.getMainTargetId(doc);
  const focusableCount = doc.querySelectorAll(ADA.FOCUSABLE_SELECTOR).length;
  const tall = doc.documentElement.scrollHeight > 1600;

  if (mainId && tall && focusableCount > 18) {
    if (!ADA.dom.hasSkipLinkToTarget(doc, mainId)) {
      add({
        rule: "skip-link",
        severity: "moderate",
        message: "Длинная страница с main: рекомендуется ссылка «перейти к содержимому».",
        recommendation: `Добавьте ссылку в начале документа с href=\"#${mainId}\" и понятным текстом.`,
        wcag: "2.4.1",
        element: doc.body
      });
    }
  }
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("fieldset")].forEach((fieldset) => {
    if (!fieldset.querySelector("legend")) {
      add({
        rule: "fieldset-legend",
        severity: "moderate",
        message: "Fieldset без legend.",
        recommendation: "Добавьте legend с названием группы полей.",
        wcag: "1.3.1",
        element: fieldset
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("ul, ol")].forEach((list) => {
    [...list.children].forEach((child) => {
      if (child.nodeType !== Node.ELEMENT_NODE) {
        return;
      }

      if (
        child.tagName !== "LI" &&
        child.tagName !== "SCRIPT" &&
        child.tagName !== "TEMPLATE" &&
        child.tagName !== "STYLE"
      ) {
        add({
          rule: "list-structure",
          severity: "moderate",
          message: "В списке ul/ol есть прямой потомок не li.",
          recommendation: "Помещайте пункты списка только в li.",
          wcag: "1.3.1",
          element: child
        });
      }
    });
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("table")].forEach((table) => {
    const hasTh = table.querySelector("th");
    if (!hasTh) {
      const hasTd = table.querySelector("td");
      if (hasTd) {
        add({
          rule: "table-header",
          severity: "moderate",
          message: "Таблица с ячейками данных без заголовков th.",
          recommendation: "Добавьте th и при необходимости scope для заголовков.",
          wcag: "1.3.1",
          element: table
        });
      }
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("input[type=\"email\"], input[type=\"password\"]")].forEach(
    (input) => {
      if (!input.hasAttribute("autocomplete")) {
        add({
          rule: "autocomplete-missing",
          severity: "minor",
          message: "Поле email/password без autocomplete.",
          recommendation: "Укажите autocomplete=\"email\" или \"current-password\" / \"new-password\".",
          wcag: "1.3.5",
          element: input
        });
      }
    }
  );
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll(ADA.CONTRAST_TEXT_SELECTOR)].slice(0, ADA.CONTRAST_SAMPLE_LIMIT).forEach((element) => {
    const text = element.textContent?.trim();
    if (!text) {
      return;
    }

    const style = getComputedStyle(element);
    const fgParsed = ADA.color.parseCssColor(style.color);
    if (!fgParsed) {
      return;
    }

    const effectiveBg = ADA.color.getEffectiveOpaqueBackgroundRgb(element);
    const fgOpaque = ADA.color.getEffectiveOpaqueForegroundRgb(fgParsed, effectiveBg);

    const ratio = ADA.color.getContrastRatio(fgOpaque, effectiveBg);
    const fontSize = Number.parseFloat(style.fontSize || "0");
    const fontWeight = Number.parseInt(style.fontWeight || "400", 10);
    const isLargeText = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
    const threshold = isLargeText ? 3 : 4.5;

    if (ratio < threshold) {
      add({
        rule: "color-contrast",
        severity: "serious",
        message: `Недостаточный контраст текста (${ratio.toFixed(2)}:1).`,
        recommendation: "Увеличьте контраст текста и фона до требований WCAG.",
        wcag: "1.4.3",
        element
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;
  const body = doc.body;

  if (body && body.getAttribute("aria-hidden") === "true") {
    add({
      rule: "aria-hidden-body",
      severity: "critical",
      message: "Тег body помечен aria-hidden=\"true\" — вся страница скрыта от скринридеров.",
      recommendation: "Удалите aria-hidden с body; скрывайте только отдельные неактивные области.",
      wcag: "4.1.2",
      element: body
    });
  }
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("input[type=\"image\"]")].forEach((input) => {
    const alt = input.getAttribute("alt")?.trim();
    const ariaLabel = input.getAttribute("aria-label")?.trim();
    const ariaLabelledby = input.getAttribute("aria-labelledby")?.trim();
    const title = input.getAttribute("title")?.trim();

    if (!alt && !ariaLabel && !ariaLabelledby && !title) {
      add({
        rule: "input-image-alt",
        severity: "critical",
        message: "Кнопка-изображение <input type=\"image\"> без доступного имени.",
        recommendation: "Добавьте alt с описанием действия или aria-label.",
        wcag: "1.1.1",
        element: input
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("area[href]")].forEach((area) => {
    const alt = area.getAttribute("alt")?.trim();
    const ariaLabel = area.getAttribute("aria-label")?.trim();
    const ariaLabelledby = area.getAttribute("aria-labelledby")?.trim();
    const title = area.getAttribute("title")?.trim();

    if (!alt && !ariaLabel && !ariaLabelledby && !title) {
      add({
        rule: "area-alt",
        severity: "critical",
        message: "Активная область <area> карты-изображения без доступного имени.",
        recommendation: "Добавьте alt или aria-label, описывающий назначение ссылки.",
        wcag: "2.4.4",
        element: area
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("meta[http-equiv]")].forEach((meta) => {
    const httpEquiv = (meta.getAttribute("http-equiv") || "").toLowerCase();
    if (httpEquiv !== "refresh") {
      return;
    }

    const content = meta.getAttribute("content") || "";
    const seconds = Number.parseFloat(content.split(";")[0].trim());

    if (!Number.isNaN(seconds) && seconds > 0) {
      add({
        rule: "meta-refresh",
        severity: "critical",
        message: `Страница автоматически обновляется/перенаправляется через ${seconds} с (meta refresh).`,
        recommendation: "Уберите автообновление по таймеру или дайте пользователю управление временем.",
        wcag: "2.2.1",
        element: meta
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;
  const referencingAttributes = ["aria-labelledby", "aria-describedby"];

  [...doc.querySelectorAll("[aria-labelledby], [aria-describedby]")].forEach((element) => {
    referencingAttributes.forEach((attribute) => {
      const raw = element.getAttribute(attribute)?.trim();
      if (!raw) {
        return;
      }

      const missingIds = raw
        .split(/\s+/)
        .filter((id) => id && !doc.getElementById(id));

      if (missingIds.length > 0) {
        add({
          rule: "broken-aria-reference",
          severity: "critical",
          message: `Атрибут ${attribute} ссылается на несуществующий id: ${missingIds.join(", ")}.`,
          recommendation: "Укажите в ссылке id реально существующих элементов на странице.",
          wcag: "1.3.1",
          element
        });
      }
    });
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("h1, h2, h3, h4, h5, h6, [role=\"heading\"]")].forEach((heading) => {
    if (heading.getAttribute("aria-hidden") === "true") {
      return;
    }

    const text = heading.textContent?.trim();
    const ariaLabel = heading.getAttribute("aria-label")?.trim();
    const ariaLabelledby = heading.getAttribute("aria-labelledby")?.trim();
    const hasImageAlt = [...heading.querySelectorAll("img[alt]")].some(
      (image) => image.getAttribute("alt")?.trim()
    );

    if (!text && !ariaLabel && !ariaLabelledby && !hasImageAlt) {
      add({
        rule: "empty-heading",
        severity: "minor",
        message: "Пустой заголовок без текстового содержимого.",
        recommendation: "Добавьте текст заголовка или удалите пустой заголовочный элемент.",
        wcag: "1.3.1",
        element: heading
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;
  const lang = doc.documentElement.getAttribute("lang")?.trim();

  if (!lang) {
    return;
  }

  const isValidLanguageTag = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(lang);

  if (!isValidLanguageTag) {
    add({
      rule: "html-lang-valid",
      severity: "serious",
      message: `Некорректное значение атрибута lang: \"${lang}\".`,
      recommendation: "Используйте валидный языковой код BCP 47, например \"ru\" или \"en-US\".",
      wcag: "3.1.1",
      element: doc.documentElement
    });
  }
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;
  const validParents = ["UL", "OL", "MENU"];

  [...doc.querySelectorAll("li")].forEach((item) => {
    const parent = item.parentElement;
    if (!parent) {
      return;
    }

    const parentRole = parent.getAttribute("role");
    if (validParents.includes(parent.tagName) || parentRole === "list") {
      return;
    }

    add({
      rule: "listitem",
      severity: "serious",
      message: "Элемент li находится вне списка ul/ol/menu.",
      recommendation: "Размещайте li внутри ul, ol или menu (либо контейнера с role=\"list\").",
      wcag: "1.3.1",
      element: item
    });
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;

  [...doc.querySelectorAll("[role=\"img\"]")].forEach((element) => {
    if (element.getAttribute("aria-hidden") === "true") {
      return;
    }

    const ariaLabel = element.getAttribute("aria-label")?.trim();
    const ariaLabelledby = element.getAttribute("aria-labelledby")?.trim();
    const title = element.getAttribute("title")?.trim();

    if (!ariaLabel && !ariaLabelledby && !title) {
      add({
        rule: "role-img-alt",
        severity: "serious",
        message: "Элемент с role=\"img\" без доступного имени.",
        recommendation: "Добавьте aria-label, aria-labelledby или title с описанием графики.",
        wcag: "1.1.1",
        element
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;
  const interactiveSelector =
    "a[href], button, input:not([type=\"hidden\"]), select, textarea";

  [...doc.querySelectorAll(interactiveSelector)].forEach((element) => {
    const nestedInteractive = element.querySelector(interactiveSelector);
    if (nestedInteractive) {
      add({
        rule: "nested-interactive",
        severity: "serious",
        message: "Интерактивный элемент вложен в другой интерактивный элемент.",
        recommendation: "Не вкладывайте ссылки/кнопки/поля друг в друга — выносите их на один уровень.",
        wcag: "4.1.2",
        element
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;
  const validRoles = new Set([
    "alert", "alertdialog", "application", "article", "banner", "blockquote",
    "button", "caption", "cell", "checkbox", "code", "columnheader", "combobox",
    "complementary", "contentinfo", "definition", "deletion", "dialog",
    "directory", "document", "emphasis", "feed", "figure", "form", "generic",
    "grid", "gridcell", "group", "heading", "img", "insertion", "link", "list",
    "listbox", "listitem", "log", "main", "marquee", "math", "menu", "menubar",
    "menuitem", "menuitemcheckbox", "menuitemradio", "meter", "navigation",
    "none", "note", "option", "paragraph", "presentation", "progressbar",
    "radio", "radiogroup", "region", "row", "rowgroup", "rowheader",
    "scrollbar", "search", "searchbox", "separator", "slider", "spinbutton",
    "status", "strong", "subscript", "superscript", "switch", "tab", "table",
    "tablist", "tabpanel", "term", "textbox", "time", "timer", "toolbar",
    "tooltip", "tree", "treegrid", "treeitem"
  ]);

  [...doc.querySelectorAll("[role]")].forEach((element) => {
    const tokens = (element.getAttribute("role") || "")
      .split(/\s+/)
      .filter(Boolean);

    if (tokens.length === 0) {
      return;
    }

    const invalidRoles = tokens.filter((role) => !validRoles.has(role.toLowerCase()));

    if (invalidRoles.length > 0) {
      add({
        rule: "aria-valid-role",
        severity: "serious",
        message: `Недопустимая ARIA-роль: ${invalidRoles.join(", ")}.`,
        recommendation: "Используйте только существующие неабстрактные роли WAI-ARIA.",
        wcag: "4.1.2",
        element
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { doc, add } = ctx;
  const isValidLanguageTag = (value) => /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(value);

  [...doc.querySelectorAll("[lang]")].forEach((element) => {
    if (element === doc.documentElement) {
      return;
    }

    const lang = element.getAttribute("lang")?.trim();
    if (!lang) {
      return;
    }

    if (!isValidLanguageTag(lang)) {
      add({
        rule: "valid-lang",
        severity: "serious",
        message: `Некорректное значение lang на элементе: \"${lang}\".`,
        recommendation: "Используйте валидный языковой код BCP 47, например \"en\" или \"de-DE\".",
        wcag: "3.1.2",
        element
      });
    }
  });
});

ADA.ruleRunners.push((ctx) => {
  const { add } = ctx;
  const html = ctx.doc.documentElement;
  const lang = html.getAttribute("lang")?.trim();
  const xmlLang = html.getAttribute("xml:lang")?.trim();

  if (!lang || !xmlLang) {
    return;
  }

  const primary = (value) => value.split("-")[0].toLowerCase();

  if (primary(lang) !== primary(xmlLang)) {
    add({
      rule: "html-xml-lang-mismatch",
      severity: "moderate",
      message: `Атрибуты lang (\"${lang}\") и xml:lang (\"${xmlLang}\") указывают разный язык.`,
      recommendation: "Приведите базовый язык в lang и xml:lang к одному значению.",
      wcag: "3.1.1",
      element: html
    });
  }
});
