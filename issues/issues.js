window.LocaleCreator.initializeNavScribbles();

/* ---------- Hand-drawn underline ---------- */
function createUnderline(className) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", className);
  svg.setAttribute("viewBox", "0 0 200 12");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");

  const path = document.createElementNS(ns, "path");
  path.setAttribute("pathLength", "1");
  svg.append(path);

  let shown = false;
  const j = (n) => (n + (Math.random() * 3 - 1.5)).toFixed(1);

  // Wavy line across, then a looser stroke back over it
  function newPath() {
    return `M2 ${j(8)} C 45 ${j(10)}, 90 ${j(7)}, 140 ${j(6)} S 185 ${j(3)}, 198 ${j(5)} C 160 ${j(3)}, 110 ${j(8)}, 2 ${j(6)}`;
  }

  return {
    element: svg,
    isShown: () => shown,
    draw() {
      path.setAttribute("d", newPath());
      path.style.transition = "none";
      path.style.strokeDashoffset = "1";
      svg.classList.add("is-active");
      path.getBoundingClientRect();
      path.style.transition = "stroke-dashoffset 0.5s ease-out";
      path.style.strokeDashoffset = "0";
      shown = true;
    },
    show() {
      if (!path.getAttribute("d")) path.setAttribute("d", newPath());
      path.style.transition = "none";
      path.style.strokeDashoffset = "0";
      svg.classList.add("is-active");
      shown = true;
    },
    hide() {
      svg.classList.remove("is-active");
      shown = false;
    },
  };
}

/* ---------- Issue buttons ---------- */
function initializeIssueButtons() {
  document.querySelectorAll(".issue-thumb").forEach((link) => {
    const scribble = createUnderline("thumb-scribble");
    link.append(scribble.element);

    function drawScribble() {
      // hide the selected issue's underline while another issue is hovered
      document.querySelectorAll(".issue-thumb.is-selected").forEach((other) => {
        if (other !== link) other.hideScribble?.();
      });
      if (!scribble.isShown()) scribble.draw();
    }

    function hideScribble() {
      if (link.matches(":hover, :focus-visible") || link.classList.contains("is-selected")) return;
      scribble.hide();
      // bring the selected issue's underline back
      document.querySelector(".issue-thumb.is-selected")?.showScribble?.();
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

    link.showScribble = () => { if (!scribble.isShown()) scribble.draw(); };

    link.addEventListener("click", selectThumb);
    link.addEventListener("pointerenter", drawScribble);
    link.addEventListener("focus", drawScribble);
    link.addEventListener("pointerleave", hideScribble);
    link.addEventListener("blur", hideScribble);
  });
}

function revealGrid(section) {
  const grid = section.querySelector(".editorial-grid");
  if (!grid) return;

  [...grid.children].forEach((item, i) => {
    item.style.setProperty("--delay", `${i * 0.06}s`); // each image starts 0.06s after the one before
  });

  grid.classList.remove("is-revealing");
  void grid.offsetWidth;            // restart the animation
  grid.classList.add("is-revealing");
}

function showIssue(issueId, instant = false) {
  const sections = [...document.querySelectorAll(".issue-layout")];
    const latest = document.querySelector("[data-latest]")?.dataset.latest;
  const target =
    sections.find((section) => section.id === issueId) ||
    sections.find((section) => section.id === latest) ||
    sections[0];

  sections.forEach((section) => {
    section.hidden = section !== target;
  });

    revealGrid(target);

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
  previousButton.innerHTML = '<img src="../issues/nav/arrow.png" alt="">';

  const nextButton = document.createElement("button");
  nextButton.type = "button";
  nextButton.className = "spread-lightbox-nav spread-lightbox-next";
  nextButton.setAttribute("aria-label", "Next spread");
  nextButton.innerHTML = '<img src="../issues/nav/arrow.png" alt="">';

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
  // true if the click landed on the visible picture, not the empty space around it
  function clickIsOnPicture(event) {
    const box = enlargedImage.getBoundingClientRect();
    const ratio = enlargedImage.naturalWidth / enlargedImage.naturalHeight;
    let w = box.width;
    let h = box.height;
    if (w / h > ratio) w = h * ratio;   // picture is narrower than its box
    else h = w / ratio;                 // picture is shorter than its box
    const left = box.left + (box.width - w) / 2;
    const top = box.top + (box.height - h) / 2;
    return (
      event.clientX >= left && event.clientX <= left + w &&
      event.clientY >= top && event.clientY <= top + h
    );
  }

  dialog.addEventListener("click", (event) => {
    if (event.target.closest("button")) return;                          // arrows and ×
    if (event.target === enlargedImage && clickIsOnPicture(event)) return; // the spread itself
    closeSpread();                                                       // anywhere else
  });
}

initializeSpreadLightbox();

function initializeCountdown() {
  const box = document.querySelector(".countdown");
  if (!box) return;

  const target = new Date(box.dataset.target).getTime();
  const units = {
    hours: box.querySelector('[data-unit="hours"]'),
    minutes: box.querySelector('[data-unit="minutes"]'),
    seconds: box.querySelector('[data-unit="seconds"]'),
  };
  const pad = (n) => String(n).padStart(2, "0");
  let timer;

  function tick() {
    const left = Math.max(0, target - Date.now());   // milliseconds remaining
    const s = Math.floor(left / 1000);

    units.hours.textContent = pad(Math.floor(s / 3600));
    units.minutes.textContent = pad(Math.floor((s % 3600) / 60));
    units.seconds.textContent = pad(s % 60);

    if (left === 0) {
      clearInterval(timer);
      box.querySelector(".countdown-label").textContent = "Issue #3 is out!";
    }
  }

  tick();                           // show right away
  timer = setInterval(tick, 1000);  // then update every second
}

initializeCountdown();