// Minimal kitty keyboard protocol (https://sw.kovidgoyal.net/kitty/keyboard-protocol/):
// tracks the progressive-enhancement flags programs push/pop/set and answers the
// `CSI ? u` query, so TUIs (Bubble Tea, crossterm, …) detect it and accept modified
// Enter. Only Enter with modifiers is re-encoded; other keys keep legacy encoding,
// which those parsers still accept.

const MAX_DEPTH = 32;

export type Screen = "normal" | "alternate";

export class KittyKeyboard {
  private stacks: Record<Screen, number[]> = { normal: [], alternate: [] };

  flags(screen: Screen): number {
    const s = this.stacks[screen];
    return s.length ? s[s.length - 1] : 0;
  }

  /**
   * Handle a `CSI <prefix> params u` sequence. Returns the reply to send to the
   * program (for the query), "" when handled without reply, or null when not ours.
   */
  handle(screen: Screen, prefix: string, params: number[]): string | null {
    const s = this.stacks[screen];
    switch (prefix) {
      case "?":
        return `\x1b[?${this.flags(screen)}u`;
      case ">": {
        s.push((params[0] ?? 0) & 0x1f);
        if (s.length > MAX_DEPTH) s.shift();
        return "";
      }
      case "<": {
        const n = Math.max(1, params[0] ?? 1);
        s.splice(Math.max(0, s.length - n));
        return "";
      }
      case "=": {
        const f = (params[0] ?? 0) & 0x1f;
        const mode = params[1] || 1;
        const cur = this.flags(screen);
        const next = mode === 1 ? f : mode === 2 ? cur | f : mode === 3 ? cur & ~f : cur;
        if (s.length) s[s.length - 1] = next;
        else s.push(next);
        return "";
      }
      default:
        return null;
    }
  }

  reset() {
    this.stacks = { normal: [], alternate: [] };
  }
}

/** kitty modifier parameter: 1 + shift(1) + alt(2) + ctrl(4) + super(8). */
export function kittyModifiers(e: { shiftKey: boolean; altKey: boolean; ctrlKey: boolean; metaKey: boolean }): number {
  return 1 + (e.shiftKey ? 1 : 0) + (e.altKey ? 2 : 0) + (e.ctrlKey ? 4 : 0) + (e.metaKey ? 8 : 0);
}

/** `CSI 13 ; mods u` for Enter with modifiers when enhancements are on, else null. */
export function encodeModifiedEnter(flags: number, mods: number): string | null {
  if (!flags || mods <= 1) return null;
  return `\x1b[13;${mods}u`;
}
