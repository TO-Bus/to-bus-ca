import { expect, test } from "vitest";

import type { RouteJson } from "../../models/etaJson.js";
import { getRouteStopNavigation } from "./routeStopNavigation.js";

const route: RouteJson = {
  route: {
    color: "",
    direction: [
      {
        title: "Eastbound",
        name: "Eastbound",
        branch: "25A",
        stop: [{ tag: "1" }, { tag: "2" }, { tag: "3" }],
        tag: "25A",
      },
      {
        title: "Westbound",
        name: "Westbound",
        branch: "25A",
        stop: [{ tag: "3" }, { tag: "2" }, { tag: "1" }],
        tag: "25A",
      },
    ],
    latMax: "0",
    lonMax: "0",
    lonMin: "0",
    oppositeColor: "",
    tag: "25",
    title: "25",
    path: [],
    stop: [1, 2, 3].map((id) => ({
      stopId: `${id + 100}`,
      tag: id.toString(),
      title: `Stop ${id}`,
      lat: "0",
      lon: "0",
    })),
  },
};

test("gets adjacent stops by public stop ID for each route direction", () => {
  expect(getRouteStopNavigation(route, 102)).toEqual([
    {
      direction: "Eastbound",
      previous: expect.objectContaining({ id: 1, stopId: 101 }),
      next: expect.objectContaining({ id: 3, stopId: 103 }),
    },
    {
      direction: "Westbound",
      previous: expect.objectContaining({ id: 3, stopId: 103 }),
      next: expect.objectContaining({ id: 1, stopId: 101 }),
    },
  ]);
});
