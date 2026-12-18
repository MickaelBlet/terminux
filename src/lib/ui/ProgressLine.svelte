<script lang="ts">
  // OSC 9;4 progress as a thin line along the top edge of a pane.
  import type { Progress } from "../osc";
  import { orbitTracks, type Edge } from "./orbit";

  let { progress }: { progress: Progress } = $props();

  /** Indeterminate cycle (ms) and segment length (fraction of the perimeter). */
  const CYCLE = 2400;
  const SEG = 0.15;
  const EDGES: Edge[] = ["top", "right", "bottom", "left"];

  let w = $state(0);
  let h = $state(0);
  let bars: Partial<Record<Edge, HTMLDivElement>> = $state({});

  // Indeterminate: one bar per edge, animating `transform` only (composited, no repaint per frame).
  $effect(() => {
    const { bar, tracks } = orbitTracks(w, h, SEG);
    if (!tracks.length) return;
    // Only the app setting: OS reduced motion (e.g. Windows "Animation effects" off) would freeze
    // the only sign that something is running.
    const still = document.documentElement.classList.contains("no-animations");
    const anims: Animation[] = [];
    for (const t of tracks) {
      const el = bars[t.edge];
      if (!el) continue;
      const horizontal = t.edge === "top" || t.edge === "bottom";
      el.style.width = horizontal ? `${bar}px` : "";
      el.style.height = horizontal ? "" : `${bar}px`;
      const axis = horizontal ? "X" : "Y";
      // Top/right run forward from their start corner, bottom/left backward.
      const [from, to] = t.edge === "top" || t.edge === "right" ? [-bar, t.span] : [bar, -t.span];
      if (still) {
        el.style.transform = t.edge === "top" ? "none" : `translate${axis}(${to}px)`;
        continue;
      }
      const a = el.animate(
        [
          { transform: `translate${axis}(${from}px)`, offset: 0 },
          { transform: `translate${axis}(${to}px)`, offset: t.active },
          { transform: `translate${axis}(${to}px)`, offset: 1 },
        ],
        { duration: CYCLE, delay: t.phase * CYCLE - CYCLE, iterations: Infinity, easing: "linear", fill: "both" },
      );
      // Shared timeline origin: phase survives resizes and panes run in sync.
      a.startTime = 0;
      anims.push(a);
    }
    return () => anims.forEach((a) => a.cancel());
  });
</script>

{#if progress.state === 3}
  <!-- Indeterminate: a segment runs clockwise around the pane edge, starting top-left. -->
  <div class="spin" aria-hidden="true" bind:clientWidth={w} bind:clientHeight={h}>
    {#each EDGES as edge (edge)}
      <div class="bar {edge}" bind:this={bars[edge]}></div>
    {/each}
  </div>
{:else}
  <div class="line s{progress.state}" aria-hidden="true">
    <div class="fill" style:width="{Math.max(progress.value, 2)}%"></div>
  </div>
{/if}

<style>
  .line {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    overflow: hidden;
    pointer-events: none;
    z-index: 4;
  }
  .fill {
    height: 100%;
    background: var(--accent);
    transition: width 0.2s ease-out;
  }
  .s2 .fill {
    background: var(--danger);
  }
  .s4 .fill {
    background: var(--warn);
    opacity: 0.7;
  }
  .spin {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    z-index: 4;
  }
  .bar {
    position: absolute;
    background: var(--accent);
    will-change: transform;
  }
  .top {
    top: 0;
    left: 0;
    height: 2px;
  }
  .right {
    top: 0;
    right: 0;
    width: 2px;
  }
  .bottom {
    bottom: 0;
    right: 0;
    height: 2px;
  }
  .left {
    bottom: 0;
    left: 0;
    width: 2px;
  }
</style>
