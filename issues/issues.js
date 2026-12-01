window.LocaleCreator.initializeNavScribbles();

function initializeIssueButtons() {
  document.querySelectorAll(".issue-thumb").forEach((link) => {
    const scribble = window.LocaleCreator.createScribble({
      label: link.getAttribute("aria-label") || link.getAttribute("href"),
      viewBox: [118, 150],
      radius: [54, 56],
      wobble: [2.5, 2.5],
      squareness: 6,
      tiltScale: 0.2,
      className: "thumb-scribble",
    });
    link.append(scribble.element);

    function drawScribble() {
      if (!scribble.isShown()) scribble.draw();
    }

    function hideScribble() {
      if (link.matches(":hover, :focus-visible") || link.classList.contains("is-selected")) return;
      scribble.hide();
    }

    function markSelected(instant) {
      document.querySelectorAll(".issue-thumb.is-selected").forEach((other) => {
        if (other === link) return;
        other.classList.remove("is-selected");
        other.removeAttribute("aria-current");
        other.hideScribble?.();
      });

      link.classList.add("is-selected");
      link.setAttribute("aria-current", "true");
      if (instant) scribble.show();
      else drawScribble();
    }

    function selectThumb(event) {
      event.preventDefault();
      const issueId = link.getAttribute("href").slice(1);
      if (!document.getElementById(issueId)) return;

      showIssue(issueId);
      history.replaceState(null, "", `#${issueId}`);
    }

    link.markSelected = markSelected;
    link.hideScribble = () => scribble.hide();

    link.addEventListener("click", selectThumb);
    link.addEventListener("pointerenter", drawScribble);
    link.addEventListener("focus", drawScribble);
    link.addEventListener("pointerleave", hideScribble);
    link.addEventListener("blur", hideScribble);
  });
}

function showIssue(issueId, instant = false) {
  const sections = [...document.querySelectorAll(".issue-layout")];
  const target =
    sections.find((section) => section.id === issueId) || sections[0];

  sections.forEach((section) => {
    section.hidden = section !== target;
  });

  const thumb = document.querySelector(`.issue-thumb[href="#${target.id}"]`);
  thumb?.markSelected?.(instant);
}

initializeIssueButtons();
showIssue(location.hash.slice(1), true);
window.addEventListener("hashchange", () => showIssue(location.hash.slice(1)));

function initializeSpreadLightbox() {
  const spreads = document.querySelectorAll(".editorial-grid img");
  if (!spreads.length) return;

  const dialog = document.createElement("dialog");
  dialog.className = "spread-lightbox";

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "spread-lightbox-close";
  closeButton.setAttribute("aria-label", "Close enlarged spread");
  closeButton.textContent = "\u00d7";

  const previousButton = document.createElement("button");
  previousButton.type = "button";
  previousButton.className = "spread-lightbox-nav spread-lightbox-previous";
  previousButton.setAttribute("aria-label", "Previous spread");
  previousButton.textContent = "\u2039";

  const nextButton = document.createElement("button");
  nextButton.type = "button";
  nextButton.className = "spread-lightbox-nav spread-lightbox-next";
  nextButton.setAttribute("aria-label", "Next spread");
  nextButton.textContent = "\u203a";

  const enlargedImage = document.createElement("img");
  dialog.append(closeButton, previousButton, enlargedImage, nextButton);
  document.body.append(dialog);

  let activeSpreads = [];
  let currentIndex = 0;

  function showSpread(index) {
    const image = activeSpreads[index];
    if (!image) return;

    currentIndex = index;
    enlargedImage.src = image.currentSrc || image.src;
    enlargedImage.alt = image.alt;
    dialog.setAttribute("aria-label", image.alt || "Enlarged issue spread");
    previousButton.disabled = currentIndex === 0;
    nextButton.disabled = currentIndex === activeSpreads.length - 1;
  }

  function openSpread(image) {
    const issue = image.closest(".issue-layout");
    activeSpreads = Array.from(
      issue?.querySelectorAll(".editorial-grid img") || spreads,
    );
    showSpread(activeSpreads.indexOf(image));
    dialog.showModal();
  }

  function closeSpread() {
    dialog.close();
  }

  spreads.forEach((image) => {
    image.tabIndex = 0;
    image.setAttribute("role", "button");
    image.setAttribute("aria-label", `Open ${image.alt || "issue spread"}`);
    image.addEventListener("click", () => openSpread(image));
    image.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      openSpread(image);
    });
  });

  closeButton.addEventListener("click", closeSpread);
  previousButton.addEventListener("click", () => showSpread(currentIndex - 1));
  nextButton.addEventListener("click", () => showSpread(currentIndex + 1));
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" && !previousButton.disabled) {
      event.preventDefault();
      showSpread(currentIndex - 1);
    }
    if (event.key === "ArrowRight" && !nextButton.disabled) {
      event.preventDefault();
      showSpread(currentIndex + 1);
    }
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeSpread();
  });
}

initializeSpreadLightbox();
