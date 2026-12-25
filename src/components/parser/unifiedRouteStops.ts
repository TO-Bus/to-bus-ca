import type { LineStopElement } from "../../models/etaObjects.js";

export type UnifiedRouteStop<T extends { id: number } = LineStopElement> = T & {
  branches: string[];
  terminalBranches?: string[];
  startingBranches?: string[];
  endingBranches?: string[];
  throughBranches?: string[];
};

export interface RouteVariantStops<T extends { id: number } = LineStopElement> {
  branch: string;
  stops: T[];
}

export function unifyRouteStops<T extends { id: number }>(
  variants: RouteVariantStops<T>[]
): UnifiedRouteStop<T>[] {
  const stopsById = new Map<number, UnifiedRouteStop<T>>();
  const stopOrder: number[] = [];
  const nextStops = new Map<number, Set<number>>();
  const previousCount = new Map<number, number>();
  const stopsWithPredecessors = new Set<number>();
  const terminalStops = new Set<number>();

  for (const variant of variants) {
    let previousStopId: number | undefined;

    for (const stop of variant.stops) {
      let unifiedStop = stopsById.get(stop.id);
      if (unifiedStop) {
        if (!unifiedStop.branches.includes(variant.branch)) {
          unifiedStop.branches.push(variant.branch);
        }
      } else {
        unifiedStop = { ...stop, branches: [variant.branch] };
        stopsById.set(stop.id, unifiedStop);
        stopOrder.push(stop.id);
        nextStops.set(stop.id, new Set());
        previousCount.set(stop.id, 0);
      }

      if (previousStopId !== undefined && previousStopId !== stop.id) {
        const successors = nextStops.get(previousStopId);
        if (successors && !successors.has(stop.id)) {
          successors.add(stop.id);
          stopsWithPredecessors.add(stop.id);
          previousCount.set(stop.id, (previousCount.get(stop.id) ?? 0) + 1);
        }
      }

      previousStopId = stop.id;
    }

    const terminalStopId = variant.stops.at(-1)?.id;
    if (terminalStopId !== undefined) {
      terminalStops.add(terminalStopId);
    }

    const startStopId = variant.stops[0]?.id;
    const startStop =
      startStopId === undefined ? undefined : stopsById.get(startStopId);
    if (startStop) {
      startStop.terminalBranches ??= [];
      startStop.startingBranches ??= [];
      if (!startStop.terminalBranches.includes(variant.branch)) {
        startStop.terminalBranches.push(variant.branch);
      }
      if (!startStop.startingBranches.includes(variant.branch)) {
        startStop.startingBranches.push(variant.branch);
      }
    }

    const endStop =
      terminalStopId === undefined ? undefined : stopsById.get(terminalStopId);
    if (endStop) {
      endStop.terminalBranches ??= [];
      endStop.endingBranches ??= [];
      if (!endStop.terminalBranches.includes(variant.branch)) {
        endStop.terminalBranches.push(variant.branch);
      }
      if (!endStop.endingBranches.includes(variant.branch)) {
        endStop.endingBranches.push(variant.branch);
      }
    }
  }

  const readyStops = stopOrder.filter((id) => previousCount.get(id) === 0);
  const orderedStops: UnifiedRouteStop<T>[] = [];
  const stopOrderIndex = new Map<number, number>();
  for (let index = 0; index < stopOrder.length; index += 1) {
    const stopId = stopOrder[index];
    if (stopId !== undefined) {
      stopOrderIndex.set(stopId, index);
    }
  }

  while (readyStops.length > 0) {
    const stopId = readyStops.shift();
    if (stopId === undefined) {
      continue;
    }

    const stop = stopsById.get(stopId);
    if (stop) {
      orderedStops.push(stop);
    }

    for (const nextStopId of nextStops.get(stopId) ?? []) {
      const count = (previousCount.get(nextStopId) ?? 0) - 1;
      previousCount.set(nextStopId, count);
      if (count === 0) {
        readyStops.push(nextStopId);
      }
    }
    readyStops.sort((left, right) => {
      const leftIsBranchEnd =
        terminalStops.has(left) && stopsWithPredecessors.has(left);
      const rightIsBranchEnd =
        terminalStops.has(right) && stopsWithPredecessors.has(right);

      return (
        Number(rightIsBranchEnd) - Number(leftIsBranchEnd) ||
        (stopOrderIndex.get(left) ?? 0) - (stopOrderIndex.get(right) ?? 0)
      );
    });
  }

  if (orderedStops.length < stopsById.size) {
    for (const stopId of stopOrder) {
      const stop = stopsById.get(stopId);
      if (stop && !orderedStops.includes(stop)) {
        orderedStops.push(stop);
      }
    }
  }

  for (const variant of variants) {
    const firstStopId = variant.stops[0]?.id;
    const lastStopId = variant.stops.at(-1)?.id;
    const firstIndex = orderedStops.findIndex(
      (stop) => stop.id === firstStopId
    );
    const lastIndex = orderedStops.findIndex((stop) => stop.id === lastStopId);
    if (firstIndex < 0 || lastIndex < 0) {
      continue;
    }

    for (
      let index = Math.min(firstIndex, lastIndex) + 1;
      index < Math.max(firstIndex, lastIndex);
      index += 1
    ) {
      const stop = orderedStops[index];
      if (stop && !stop.branches.includes(variant.branch)) {
        stop.throughBranches ??= [];
        if (!stop.throughBranches.includes(variant.branch)) {
          stop.throughBranches.push(variant.branch);
        }
      }
    }
  }

  return orderedStops;
}
