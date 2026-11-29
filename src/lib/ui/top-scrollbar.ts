/**
 * Svelte action: thin horizontal scrollbar drawn along the top edge of a
 * horizontally scrolling element (native scrollbars can only sit at the bottom).
 * The element's offset parent must be positioned; the native scrollbar should be hidden.
 */
export function topScrollbar(node: HTMLElement) {
  const track = document.createElement("div");
  track.className = "top-scrollbar";
  const thumb = document.createElement("div");
  thumb.className = "top-scrollbar-thumb";
  track.appendChild(thumb);
  node.insertAdjacentElement("afterend", track);

  function update() {
    const { scrollWidth, clientWidth, scrollLeft, offsetLeft, offsetTop } = node;
    const overflow = scrollWidth - clientWidth > 1;
    track.hidden = !overflow;
    if (!overflow) return;
    track.style.left = `${offsetLeft}px`;
    track.style.top = `${offsetTop}px`;
    track.style.width = `${clientWidth}px`;
    const w = Math.max(24, (clientWidth * clientWidth) / scrollWidth);
    const x = (scrollLeft / (scrollWidth - clientWidth)) * (clientWidth - w);
    thumb.style.width = `${w}px`;
    thumb.style.transform = `translateX(${x}px)`;
  }

  let drag: { x: number; left: number } | null = null;
  function onDown(e: PointerEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (e.target === thumb) {
      drag = { x: e.clientX, left: node.scrollLeft };
      track.setPointerCapture(e.pointerId);
      track.classList.add("active");
    } else {
      // Click on the track: jump so the thumb centers on the pointer.
      const r = track.getBoundingClientRect();
      const ratio = (e.clientX - r.left) / r.width;
      node.scrollLeft = ratio * node.scrollWidth - node.clientWidth / 2;
    }
  }
  function onMove(e: PointerEvent) {
    if (!drag) return;
    const range = node.clientWidth - thumb.offsetWidth;
    if (range <= 0) return;
    node.scrollLeft = drag.left + ((e.clientX - drag.x) / range) * (node.scrollWidth - node.clientWidth);
  }
  function onUp() {
    drag = null;
    track.classList.remove("active");
  }

  track.addEventListener("pointerdown", onDown);
  track.addEventListener("pointermove", onMove);
  track.addEventListener("pointerup", onUp);
  track.addEventListener("pointercancel", onUp);
  node.addEventListener("scroll", update, { passive: true });
  const ro = new ResizeObserver(update);
  ro.observe(node);
  const observeChildren = () => {
    for (const c of node.children) ro.observe(c);
  };
  observeChildren();
  const mo = new MutationObserver(() => {
    observeChildren();
    update();
  });
  mo.observe(node, { childList: true });
  update();

  return {
    destroy() {
      ro.disconnect();
      mo.disconnect();
      node.removeEventListener("scroll", update);
      track.remove();
    },
  };
}
