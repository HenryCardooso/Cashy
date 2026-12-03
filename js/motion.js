(() => {
  "use strict";

  const prefersLessMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (prefersLessMotion || !("IntersectionObserver" in window)) return;

  const selectors = [
    ".summary-card", ".panel", ".lesson-card", ".topic-card", ".course-card",
    ".course-topic", ".course-quiz", ".scenario-card", ".practice-card",
    ".source-card", ".term-card", ".dictionary-card", ".company-card",
    ".member-home-card", ".challenge-section", ".checklist-card",
    ".diagnostic-suggestion", ".calculator-card", ".goal-item"
  ].join(",");

  const targets = [...document.querySelectorAll(selectors)].filter((element) => {
    if (element.closest("[hidden]")) return false;
    const style = window.getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden";
  });

  if (!targets.length) return;

  targets.forEach((element, index) => {
    element.classList.add("motion-reveal");
    element.style.setProperty("--motion-delay", `${(index % 4) * 55}ms`);
  });
  document.documentElement.classList.add("cashy-motion-ready");

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("motion-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -24px 0px" });

  targets.forEach((element) => observer.observe(element));
})();
