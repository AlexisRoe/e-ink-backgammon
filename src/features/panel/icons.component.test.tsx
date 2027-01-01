import { render } from "@testing-library/react";
import { BLACK, WHITE } from "@/engine/position.utils";
import { Chip } from "./icons.component";

// Snapshots guard the exact SVG output of the panel icons.

describe("panel icons", () => {
  it("draws both chips", () => {
    const markup = render(
      <>
        <Chip player={WHITE} />
        <Chip player={BLACK} />
      </>,
    ).container.innerHTML;
    expect(markup).toMatchSnapshot();
  });
});
