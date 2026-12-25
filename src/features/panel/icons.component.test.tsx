import { render } from "@testing-library/react";
import { BLACK, WHITE } from "@/engine/position.utils";
import { Chip, Hourglass, MenuIcon, TurnIcon } from "./icons.component";

// Snapshots guard the exact SVG output of the panel icons.

describe("panel icons", () => {
  it("draws both chips, the hourglass and the menu icon", () => {
    const markup = render(
      <>
        <Chip player={WHITE} />
        <Chip player={BLACK} />
        <Hourglass />
        <MenuIcon />
      </>,
    ).container.innerHTML;
    expect(markup).toMatchSnapshot();
  });

  it("draws the turn icon", () => {
    expect(render(<TurnIcon />).container.innerHTML).toMatchSnapshot();
  });
});
