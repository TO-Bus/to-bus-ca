import type { RouteJson, RouteLineJson } from "../../models/etaJson.js";
import type { LineStop, LineStopElement } from "../../models/etaObjects.js";
import { stopsParser } from "./stopsParser.js";
import { type UnifiedRouteStop, unifyRouteStops } from "./unifiedRouteStops.js";

export interface RouteStopNavigation {
  direction: string;
  previous?: LineStopElement;
  next?: LineStopElement;
  stops?: UnifiedRouteStop[];
}

export function createRouteStopList(
  route: Pick<RouteLineJson, "stop">,
  stopDb: LineStop[]
): LineStopElement[] {
  const result: LineStopElement[] = [];

  for (const element of route.stop) {
    const matchingStop = stopDb.find(
      (searching) => Number.parseInt(element.tag) === searching.id
    );
    if (matchingStop) {
      result.push({ ...matchingStop, key: matchingStop.id });
    }
  }

  return result;
}

export function normalizeRouteDirection(direction?: string): string {
  return (
    direction
      ?.trim()
      .toLowerCase()
      .replace(/bound$/, "") ?? ""
  );
}

export function getRouteStopNavigation(
  route: RouteJson,
  stopId: number
): RouteStopNavigation[] {
  if (route.Error) {
    return [];
  }

  const stopDb = stopsParser(route);
  const variantsByDirection = new Map<
    string,
    { branch: string; stops: LineStopElement[] }[]
  >();

  for (const direction of route.route.direction) {
    const variants = variantsByDirection.get(direction.name) ?? [];
    variants.push({
      branch: direction.branch,
      stops: createRouteStopList(direction, stopDb),
    });
    variantsByDirection.set(direction.name, variants);
  }

  return Array.from(variantsByDirection).flatMap(
    ([direction, variants]): RouteStopNavigation[] => {
      const stops = unifyRouteStops(variants);
      const stopIndex = stops.findIndex((stop) => stop.stopId === stopId);
      if (stopIndex === -1) {
        return [];
      }

      return [
        {
          direction,
          previous: stops[stopIndex - 1],
          next: stops[stopIndex + 1],
          stops,
        },
      ];
    }
  );
}
