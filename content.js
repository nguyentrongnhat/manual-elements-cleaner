(() => {
  if (window.__elementInspectorInjected) return;
  window.__elementInspectorInjected = true;

  let lastElement = null;
  let overlay = null;
  let hoverLocked = false;
  const undoStack = [];
  let active = false; // mặc định disable
  let toggleBadge = null;

  // ================= OVERLAY =================
  function createOverlay() {
    overlay = document.createElement("div");
    Object.assign(overlay.style, {
      position: "fixed",
      pointerEvents: "all", // chặn click xuống DOM
      zIndex: "2147483647",
      border: "5px solid red",
      background: "transparent",
      transition: "all 0.2s ease"
    });
    document.body.appendChild(overlay);

    // Ngăn mọi click/scroll trigger trên overlay
    overlay.addEventListener("click", e => e.stopPropagation(), true);
    overlay.addEventListener("mousedown", e => e.stopPropagation(), true);
    overlay.addEventListener("mouseup", e => e.stopPropagation(), true);
    overlay.addEventListener("contextmenu", e => e.stopPropagation(), true);
  }

  function updateOverlay(el) {
    if (!overlay) createOverlay();
    const rect = el.getBoundingClientRect();
    overlay.style.top = rect.top + "px";
    overlay.style.left = rect.left + "px";
    overlay.style.width = rect.width + "px";
    overlay.style.height = rect.height + "px";
    lastElement = el;
  }

  function removeOverlay() {
    overlay?.remove();
    overlay = null;
  }

  function highlight(el) {
    if (!el || el === document || el === window || el === document.documentElement || el === document.body) return;
    updateOverlay(el);
  }

  function deleteElement(el) {
    if (!el) return;
    undoStack.push({
      element: el,
      parent: el.parentNode,
      nextSibling: el.nextSibling
    });
    el.remove();
    lastElement = null;
    hoverLocked = false;
    removeOverlay();
  }

  // ================= BADGE =================
  function createToggleBadge() {
    toggleBadge = document.createElement("div");
    toggleBadge.innerText = active ? "A" : "D";
    toggleBadge.style.visibility = "hidden";
    Object.assign(toggleBadge.style, {
      position: "fixed",
      top: "5px",
      right: "5px",
      width: "25px",
      height: "25px",
      background: "black",
      color: "white",
      fontWeight: "bold",
      textAlign: "center",
      lineHeight: "25px",
      zIndex: "2147483650",
      borderRadius: "4px",
      userSelect: "none",
      cursor: "pointer"
    });
    document.body.appendChild(toggleBadge);

    toggleBadge.addEventListener("click", () => setActive(!active));
  }

  function setActive(state) {
    active = state;
    toggleBadge.innerText = active ? "A" : "D";
    if (!active) disableInspector();
  }

  // ================= HELPER =================
  function getElementIgnoringOverlay(x, y) {
    if (!active) return null;
    let el = document.elementFromPoint(x, y);
    while (el && el === overlay) {
      if (el) el.style.pointerEvents = "none";
      el = document.elementFromPoint(x, y);
      if (el && el !== overlay) break;
    }
    if (overlay) overlay.style.pointerEvents = "all"; // restore overlay
    return el;
  }

  // ================= EVENTS =================
  function onMouseMove(e) {
    if (!active || hoverLocked) return;
    const el = getElementIgnoringOverlay(e.clientX, e.clientY);
    if (el) highlight(el);
  }

  function onMouseDownUnlock() { if(active) hoverLocked = false; }

  function onKeyDown(e) {
    if (!active || !lastElement) return;

    // Ctrl/Cmd + Z → undo
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      const snapshot = undoStack.pop();
      if (!snapshot) return;
      const { element, parent, nextSibling } = snapshot;
      if (!parent) return;
      nextSibling ? parent.insertBefore(element, nextSibling) : parent.appendChild(element);
      hoverLocked = true;
      highlight(element);
      return;
    }

    if (e.key === "ArrowUp") {
      const parent = lastElement.parentElement;
      if (!parent) return;
      hoverLocked = true;
      highlight(parent);
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    if (e.key === "ArrowDown") {
      const children = lastElement.children;
      if (!children.length) return;
      hoverLocked = true;
      highlight(children[0]);
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    if (e.key.toLowerCase() === "t") {
      setActive(!active);
      e.preventDefault();
      e.stopPropagation();
    }
  }

  function onDoubleClick(e) {
    if (!active) return;
    e.preventDefault();
    e.stopPropagation();
    deleteElement(lastElement);
  }

  // ================= LISTENERS =================
  document.addEventListener("mousemove", onMouseMove);
  document.addEventListener("mousedown", onMouseDownUnlock, true);
  document.addEventListener("dblclick", onDoubleClick, true);
  document.addEventListener("keydown", onKeyDown, true);

  // ================= INITIALIZE =================
  createToggleBadge();

  // ================= CLEANUP =================
  function disableInspector() {
    removeOverlay();
    lastElement = null;
    undoStack.length = 0;
    hoverLocked = false;
  }

  // ================= MESSAGE FROM BACKGROUND =================
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "TOGGLE_INSPECTOR") setActive(msg.active);
  });

  window.__disableElementInspector = () => {
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mousedown", onMouseDownUnlock, true);
    document.removeEventListener("dblclick", onDoubleClick, true);
    document.removeEventListener("keydown", onKeyDown, true);
    removeOverlay();
    if (toggleBadge) toggleBadge.remove();
    lastElement = null;
    undoStack.length = 0;
    hoverLocked = false;
    window.__elementInspectorInjected = false;
  };
})();
