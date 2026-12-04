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

  let count = 0;
  document.documentElement.classList.add("cashy-motion-ready");

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("motion-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.05, rootMargin: "0px 0px -16px 0px" });

  function register(root) {
    const candidates = root.matches?.(selectors) ? [root] : [];
    candidates.push(...root.querySelectorAll(selectors));
    candidates.forEach((element) => {
      if (element.classList.contains("motion-reveal")) return;
      if (element.closest("[hidden], details:not([open])")) return;
      const style = window.getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") return;
      element.classList.add("motion-reveal");
      element.style.setProperty("--motion-delay", `${(count % 4) * 45}ms`);
      count += 1;
      observer.observe(element);
    });
  }

  register(document);

  const mutationObserver = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === "attributes" && mutation.target instanceof Element) {
        register(mutation.target);
        return;
      }
      mutation.addedNodes.forEach((node) => {
        if (node instanceof Element) register(node);
      });
    });
  });
  if (document.body) mutationObserver.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["hidden", "style", "class"]
  });
})();
