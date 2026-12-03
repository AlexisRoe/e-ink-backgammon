import { makePosition } from "@/test/positions.utils";
import {
  allHome,
  BLACK,
  checkersOf,
  clonePosition,
  newPosition,
  opponent,
  pipCount,
  pipDistance,
  pointAtPip,
  WHITE,
} from "./position.utils";

describe("position", () => {
  it("sets up the standard start with 15 checkers each and 167 pips", () => {
    const s = newPosition();
    expect(s.pts.filter((v) => v > 0).reduce((a, v) => a + v, 0)).toBe(15);
    expect(s.pts.filter((v) => v < 0).reduce((a, v) => a - v, 0)).toBe(15);
    expect(pipCount(s, WHITE)).toBe(167);
    expect(pipCount(s, BLACK)).toBe(167);
  });

  it("counts own checkers per side", () => {
    const s = newPosition();
    expect(checkersOf(s, WHITE, 6)).toBe(5);
    expect(checkersOf(s, BLACK, 6)).toBe(0);
    expect(checkersOf(s, BLACK, 19)).toBe(5);
  });

  it("mirrors pips for Black", () => {
    expect(pipDistance(WHITE, 3)).toBe(3);
    expect(pipDistance(BLACK, 3)).toBe(22);
    expect(pointAtPip(BLACK, 1)).toBe(24);
    expect(opponent(WHITE)).toBe(BLACK);
    expect(opponent(BLACK)).toBe(WHITE);
  });

  it("clones deeply", () => {
    const s = newPosition();
    const c = clonePosition(s);
    c.pts[6] = 0;
    c.bar[0] = 3;
    expect(s.pts[6]).toBe(5);
    expect(s.bar[0]).toBe(0);
  });

  it("knows when all checkers are home", () => {
    expect(allHome(makePosition({ 6: 5, 1: 10 }), WHITE)).toBe(true);
    expect(allHome(makePosition({ 7: 1, 1: 14 }), WHITE)).toBe(false);
    expect(allHome(makePosition({ 1: 14 }, [1, 0]), WHITE)).toBe(false);
    expect(allHome(makePosition({ 19: -15 }), BLACK)).toBe(true);
  });

  it("counts the bar as 25 pips", () => {
    expect(pipCount(makePosition({ 1: 14 }, [1, 0]), WHITE)).toBe(14 + 25);
  });
});
