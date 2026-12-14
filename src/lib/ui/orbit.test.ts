import { describe, expect, it } from "vitest";
import { orbitTracks } from "./orbit";

describe("orbitTracks", () => {
  it("phases edges clockwise from the top-left corner", () => {
    const { bar, tracks } = orbitTracks(300, 100, 0.1);
    expect(bar).toBeCloseTo(80);
    expect(tracks.map((t) => t.edge)).toEqual(["top", "right", "bottom", "left"]);
    // Top bar enters before t=0 (wraps), right enters `bar` before the top-right corner.
    expect(tracks[0].phase).toBeCloseTo(0.9);
    expect(tracks[1].phase).toBeCloseTo((300 - 80) / 800);
    expect(tracks[2].phase).toBeCloseTo((400 - 80) / 800);
    expect(tracks[3].phase).toBeCloseTo((700 - 80) / 800);
  });

  it("keeps a constant speed: active time is proportional to distance travelled", () => {
    const { tracks } = orbitTracks(300, 100, 0.1);
    expect(tracks[0].active).toBeCloseTo(380 / 800);
    expect(tracks[1].active).toBeCloseTo(180 / 800);
  });

  it("returns nothing for an empty box", () => {
    expect(orbitTracks(0, 0, 0.15).tracks).toEqual([]);
  });
});
