import type { TargetOption } from "@/engine/game.types";
import { BLACK, WHITE } from "@/engine/position.utils";
import { routeChoices } from "./game-controller.hook";

describe("routeChoices", () => {
  const options: TargetOption[] = [
    {
      signature: "9:4|3:6",
      moves: [
        { from: 13, to: 9, die: 4, hit: true },
        { from: 9, to: 3, die: 6, hit: false },
      ],
    },
    {
      signature: "7:6|3:4",
      moves: [
        { from: 13, to: 7, die: 6, hit: false },
        { from: 7, to: 3, die: 4, hit: false },
      ],
    },
  ];

  it("lists one choice per hit pattern with stops from the mover's view", () => {
    expect(routeChoices(options, WHITE).map(({ via, hits }) => ({ via, hits }))).toEqual([
      { via: "9", hits: "9" },
      { via: "7", hits: "" },
    ]);
    expect(routeChoices(options, BLACK)[0]).toMatchObject({ via: "16", hits: "16" });
  });
});
