import { expect, test } from "vitest";
import { unifyRouteStops } from "./unifiedRouteStops.js";

const stop = (id: number) => ({
  id,
  name: `Stop ${id}`,
  latlong: [0, 0],
  stopId: id,
  key: id,
});

test("unifies shared stops and retains each variant's stop order", () => {
  expect(
    unifyRouteStops([
      { branch: "25A", stops: [stop(1), stop(2), stop(4)] },
      { branch: "25B", stops: [stop(1), stop(3), stop(4)] },
    ])
  ).toEqual([
    {
      ...stop(1),
      branches: ["25A", "25B"],
      terminalBranches: ["25A", "25B"],
      startingBranches: ["25A", "25B"],
    },
    { ...stop(2), branches: ["25A"], throughBranches: ["25B"] },
    { ...stop(3), branches: ["25B"], throughBranches: ["25A"] },
    {
      ...stop(4),
      branches: ["25A", "25B"],
      terminalBranches: ["25A", "25B"],
      endingBranches: ["25A", "25B"],
    },
  ]);
});

test("keeps all branch sequences ordered when merging several variants", () => {
  expect(
    unifyRouteStops([
      { branch: "25A", stops: [stop(1), stop(2), stop(4)] },
      { branch: "25B", stops: [stop(1), stop(3), stop(4)] },
      { branch: "25C", stops: [stop(1), stop(2), stop(3), stop(4)] },
    ])
  ).toEqual([
    {
      ...stop(1),
      branches: ["25A", "25B", "25C"],
      terminalBranches: ["25A", "25B", "25C"],
      startingBranches: ["25A", "25B", "25C"],
    },
    {
      ...stop(2),
      branches: ["25A", "25C"],
      throughBranches: ["25B"],
    },
    {
      ...stop(3),
      branches: ["25B", "25C"],
      throughBranches: ["25A"],
    },
    {
      ...stop(4),
      branches: ["25A", "25B", "25C"],
      terminalBranches: ["25A", "25B", "25C"],
      endingBranches: ["25A", "25B", "25C"],
    },
  ]);
});

test("places the 25C South Don Mills Station terminal after Esterbrooke", () => {
  const sharedStops = [
    638, 5457, 2404, 3889, 4184, 3207, 1743, 8230, 24785, 25284, 1329, 6878,
    3480,
  ];

  const unifiedStops = unifyRouteStops([
    {
      branch: "25A",
      stops: [...sharedStops, 14145, 4596, 24368].map(stop),
    },
    {
      branch: "25C",
      stops: [...sharedStops, 14147].map(stop),
    },
  ]);
  const esterbrookeIndex = unifiedStops.findIndex(
    (unifiedStop) => unifiedStop.id === 3480
  );

  expect(unifiedStops[esterbrookeIndex + 1]).toMatchObject({
    id: 14147,
    branches: ["25C"],
  });
});

test("marks the start and terminal stops with their branch badges", () => {
  const unifiedStops = unifyRouteStops([
    { branch: "25A", stops: [stop(1), stop(2), stop(3)] },
    { branch: "25C", stops: [stop(1), stop(2), stop(4)] },
  ]);

  expect(unifiedStops).toEqual([
    {
      ...stop(1),
      branches: ["25A", "25C"],
      terminalBranches: ["25A", "25C"],
      startingBranches: ["25A", "25C"],
    },
    { ...stop(2), branches: ["25A", "25C"] },
    {
      ...stop(3),
      branches: ["25A"],
      terminalBranches: ["25A"],
      endingBranches: ["25A"],
      throughBranches: ["25C"],
    },
    {
      ...stop(4),
      branches: ["25C"],
      terminalBranches: ["25C"],
      endingBranches: ["25C"],
    },
  ]);
});

test("keeps a solid through-line where another branch has a stop", () => {
  const unifiedStops = unifyRouteStops([
    { branch: "25A", stops: [stop(1), stop(3)] },
    { branch: "25C", stops: [stop(1), stop(2), stop(3)] },
  ]);

  expect(unifiedStops[1]).toMatchObject({
    id: 2,
    branches: ["25C"],
    throughBranches: ["25A"],
  });
});
