import { render } from "@testing-library/react";
import { Die, dieSize } from "./die.component";

// Snapshots guard the exact SVG output of the dice.

describe("die", () => {
  it("draws every face, fresh and used", () => {
    for (const value of [1, 2, 3, 4, 5, 6]) {
      for (const used of [false, true]) {
        expect(
          render(<Die value={value} size={52} used={used} />).container.innerHTML,
        ).toMatchSnapshot();
      }
    }
  });

  it("draws a tilted, shifted die mid-roll", () => {
    const markup = render(<Die value={5} size={44} rotation={-12} offsetX={3} offsetY={-2} />)
      .container.innerHTML;
    expect(markup).toMatchSnapshot();
  });

  it("sizes single dice and doubles blocks per orientation", () => {
    expect([1, 2, 4].map((count) => [dieSize(count, false), dieSize(count, true)])).toEqual([
      [52, 52],
      [52, 52],
      [44, 40],
    ]);
  });
});
