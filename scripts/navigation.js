window.LocaleCreator = window.LocaleCreator || {};

window.LocaleCreator.createScribble = function createScribble({
  label,
  viewBox,
  radius,
  wobble,
  squareness = 2,
  tiltScale = 1,
  className,
}) {
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  const seed = Array.from(label.trim().toLowerCase()).reduce(
    (value, character) => (value * 31 + character.charCodeAt(0)) >>> 0,
    7,
  );
  const phase = ((seed % 360) * Math.PI) / 180;
  const tilt = ((((seed % 13) - 6) * Math.PI) / 180) * tiltScale;
  const loops = 5 + (seed % 3);

  const [width, height] = viewBox;
  const centerX = width / 2;
  const centerY = height / 2;
  const shape = (value) =>
    Math.sign(value) * Math.abs(value) ** (2 / squareness);

  const points = [];
  const steps = loops * 100;
  for (let step = 0; step <= steps; step++) {
    const progress = step / steps;
    const angle = Math.PI + phase + progress * Math.PI * 2 * loops;
    const radiusX = radius[0] + wobble[0] * Math.sin(progress * 17 + phase);
    const radiusY = radius[1] + wobble[1] * Math.cos(progress * 23 + phase);
    const x = radiusX * shape(Math.cos(angle));
    const y = radiusY * shape(Math.sin(angle));
    const px = centerX + x * Math.cos(tilt) - y * Math.sin(tilt);
    const py = centerY + x * Math.sin(tilt) + y * Math.cos(tilt);
    points.push(`${step === 0 ? "M" : "L"} ${px.toFixed(2)} ${py.toFixed(2)}`);
  }

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add(className);

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", points.join(" "));
  svg.append(path);

  let length = null;
  function prepare() {
    if (length === null) {
      length = path.getTotalLength();
      path.style.strokeDasharray = `${length}`;
    }
    path.getAnimations().forEach((animation) => animation.cancel());
  }

  return {
    element: svg,
    draw() {
      prepare();
      svg.classList.add("is-active");
      path.style.strokeDashoffset = `${length}`;
      if (reducedMotion) {
        path.style.strokeDashoffset = "0";
        return;
      }
      path.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], {
        duration: loops * 220,
        easing: "linear",
        fill: "forwards",
      });
    },
    show() {
      prepare();
      path.style.strokeDashoffset = "0";
      svg.classList.add("is-active");
    },
    hide() {
      svg.classList.remove("is-active");
    },
    isShown() {
      return svg.classList.contains("is-active");
    },
  };
};

window.LocaleCreator.initializeNavScribbles =
  function initializeNavScribbles() {
    document.querySelectorAll(".site-nav a").forEach((link) => {
      if (link.querySelector(".nav-scribble")) return;
      if (link.hasAttribute("data-inert")) {
        link.addEventListener("click", (event) => event.preventDefault());
      }
      const isCurrentPage = link.getAttribute("aria-current") === "page";

      const scribble = window.LocaleCreator.createScribble({
        label: link.textContent,
        viewBox: [140, 56],
        radius: [54, 17],
        wobble: [3, 2],
        className: "nav-scribble",
      });
      link.append(scribble.element);

      if (isCurrentPage) {
        scribble.show();
        return;
      }

      function hideScribble() {
        if (link.matches(":hover, :focus-visible")) return;
        scribble.hide();
      }

      link.addEventListener("pointerenter", scribble.draw);
      link.addEventListener("focus", scribble.draw);
      link.addEventListener("pointerleave", hideScribble);
      link.addEventListener("blur", hideScribble);
    });
  };

// Use a disclosure button on mobile; desktop keeps the full navigation.
(() => {
  const header = document.querySelector('.site-header');
  const nav = header?.querySelector('.site-nav');
  if (!nav) return;
  const mobile = window.matchMedia('(max-width: 700px)');
  nav.id = nav.id || 'main-navigation';

  // On small screens, keep the footer compact by surfacing its secondary
  // contact details at the bottom of the navigation drawer instead.
  const footer = document.querySelector('.site-footer');
  const footerEmail = footer?.querySelector('a[href^="mailto:"]');
  const footerCopyright = footer?.querySelector('.site-footer-copyright');
  if (footerEmail || footerCopyright) {
    const mobileDetails = document.createElement('div');
    mobileDetails.className = 'mobile-nav-details';
    if (footerEmail) {
      const email = footerEmail.cloneNode(true);
      email.classList.add('mobile-nav-email');
      mobileDetails.append(email);
    }
    if (footerCopyright) {
      const copyright = footerCopyright.cloneNode(true);
      copyright.classList.add('mobile-nav-copyright');
      mobileDetails.append(copyright);
    }
    nav.append(mobileDetails);
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'nav-toggle';
  button.setAttribute('aria-controls', nav.id);
  button.innerHTML = '<span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span>';
  const backdrop = document.createElement('div');
  backdrop.className = 'nav-backdrop';
  backdrop.setAttribute('aria-hidden', 'true');
  header.append(backdrop);
  header.insertBefore(button, nav);
  header.classList.add('has-mobile-menu');
  let savedScroll = null;
  const pageContent = [...document.querySelectorAll('.page-shell > main, .page-shell > footer, .site-logo-wrap, .team-link')];
  function setOpen(open, restoreFocus = false) {
    open = open && mobile.matches;
    nav.inert = mobile.matches && !open;
    pageContent.forEach(element => { element.inert = open; });
    if (open && !savedScroll) {
      savedScroll = { y: window.scrollY, style: document.body.getAttribute('style') };
      Object.assign(document.body.style, { position: 'fixed', top: `-${savedScroll.y}px`, width: '100%' });
    } else if (!open && savedScroll) {
      const previous = savedScroll;
      savedScroll = null;
      if (previous.style === null) document.body.removeAttribute('style');
      else document.body.setAttribute('style', previous.style);
      window.scrollTo(0, previous.y);
    }
    header.classList.toggle('is-menu-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (restoreFocus) button.focus();
  }
  backdrop.addEventListener('click', () => setOpen(false, true));
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setOpen(false);
  });
  button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
  header.addEventListener('keydown', event => {
    if (event.key === 'Tab' && mobile.matches && button.getAttribute('aria-expanded') === 'true') {
      const targets = [button, ...nav.querySelectorAll('a[href]')];
      const first = targets[0];
      const last = targets[targets.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    if (event.key === 'Escape'  && mobile.matches && button.getAttribute('aria-expanded') === 'true') {
      setOpen(false, true);
    }
  });
  nav.addEventListener('click', event => {
    if (event.target.closest('a') && mobile.matches) setOpen(false);
  });
  document.addEventListener('click', event => {
    if (mobile.matches && !header.contains(event.target)) setOpen(false);
  });
  mobile.addEventListener('change', () => {
    const focusWasInNav = nav.contains(document.activeElement);
    const focusWasOnToggle = document.activeElement === button;
    setOpen(false, mobile.matches && focusWasInNav);
    if (!mobile.matches && focusWasOnToggle) nav.querySelector('a')?.focus();
  });
  setOpen(false);
})();
