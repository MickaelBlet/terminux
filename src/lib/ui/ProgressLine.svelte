<script lang="ts">
  // OSC 9;4 progress as a thin line along the top edge of a pane.
  import type { Progress } from "../osc";

  let { progress }: { progress: Progress } = $props();
</script>

{#if progress.state === 3}
  <!-- Indeterminate: a segment runs clockwise around the pane edge (rect paths start top-left, clockwise). -->
  <svg class="spin" aria-hidden="true">
    <rect width="100%" height="100%" pathLength="100" />
  </svg>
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
    width: 100%;
    height: 100%;
    overflow: hidden;
    pointer-events: none;
    z-index: 4;
  }
  .spin rect {
    fill: none;
    stroke: var(--accent);
    /* Half the stroke is clipped by the svg bounds: 2px visible. */
    stroke-width: 4px;
    stroke-dasharray: 15 85;
    animation: orbit 2.4s linear infinite;
  }
  @keyframes orbit {
    from {
      stroke-dashoffset: 0;
    }
    to {
      stroke-dashoffset: -100;
    }
  }
</style>
