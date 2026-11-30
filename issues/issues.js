window.LocaleCreator.initializeNavScribbles();

function initializeIssueButtons() {
  document.querySelectorAll(".issue-thumb").forEach((link) => {
    function markSelected() {
      document.querySelectorAll(".issue-thumb.is-selected").forEach((other) => {
        if (other === link) return;
        other.classList.remove("is-selected");
        other.removeAttribute("aria-current");
      });

      link.classList.add("is-selected");
      link.setAttribute("aria-current", "true");
    }

    function selectThumb(event) {
      event.preventDefault();
      const issueId = link.getAttribute("href").slice(1);
      if (!document.getElementById(issueId)) return;

      showIssue(issueId);
      history.replaceState(null, "", `#${issueId}`);
    }

    link.markSelected = markSelected;

    link.addEventListener("click", selectThumb);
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
