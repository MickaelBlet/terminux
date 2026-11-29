import { describe, expect, it } from "vitest";
import { encodeModifiedEnter, KittyKeyboard, kittyModifiers } from "./kitty-keyboard";

describe("KittyKeyboard", () => {
  it("answers the query with current flags", () => {
    const k = new KittyKeyboard();
    expect(k.handle("normal", "?", [])).toBe("\x1b[?0u");
    expect(k.handle("normal", ">", [1])).toBe("");
    expect(k.handle("normal", "?", [])).toBe("\x1b[?1u");
  });

  it("keeps separate stacks per screen and pops", () => {
    const k = new KittyKeyboard();
    k.handle("alternate", ">", [1]);
    k.handle("alternate", ">", [3]);
    expect(k.flags("normal")).toBe(0);
    expect(k.flags("alternate")).toBe(3);
    k.handle("alternate", "<", []);
    expect(k.flags("alternate")).toBe(1);
    k.handle("alternate", "<", [5]);
    expect(k.flags("alternate")).toBe(0);
  });

  it("set modes replace, or and clear", () => {
    const k = new KittyKeyboard();
    k.handle("normal", "=", [1]);
    expect(k.flags("normal")).toBe(1);
    k.handle("normal", "=", [8, 2]);
    expect(k.flags("normal")).toBe(9);
    k.handle("normal", "=", [1, 3]);
    expect(k.flags("normal")).toBe(8);
  });

  it("ignores other prefixes", () => {
    expect(new KittyKeyboard().handle("normal", "", [])).toBeNull();
  });
});

describe("encodeModifiedEnter", () => {
  const mods = (o: Partial<Record<"shiftKey" | "altKey" | "ctrlKey" | "metaKey", boolean>>) =>
    kittyModifiers({ shiftKey: false, altKey: false, ctrlKey: false, metaKey: false, ...o });

  it("encodes when enabled", () => {
    expect(encodeModifiedEnter(1, mods({ shiftKey: true }))).toBe("\x1b[13;2u");
    expect(encodeModifiedEnter(1, mods({ ctrlKey: true }))).toBe("\x1b[13;5u");
  });

  it("falls back when disabled or unmodified", () => {
    expect(encodeModifiedEnter(0, mods({ shiftKey: true }))).toBeNull();
    expect(encodeModifiedEnter(1, mods({}))).toBeNull();
  });
});
