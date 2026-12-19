import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import type { EtaBusWithID, LineStopEta } from "../../models/etaObjects.js";
import { useSubwayDbStore } from "../../store/index.js";
import { EtaCard } from "../etaCard/EtaCard.js";
import { ttcStopPrediction, ttcSubwayPredictions } from "../fetch/queries.js";
import { etaParser } from "../parser/etaParser.js";

export function BookmarkCardEta(props: { item: LineStopEta }) {
  const stationType =
    Number.parseInt(props.item.line.toString()) > 6 ? "bus" : "subway";

  const getSubwayPredictionsResponse = useQuery({
    ...ttcSubwayPredictions(props.item.stopTag),
    queryKey: [`subway-${props.item.stopTag}`],
    enabled: stationType === "subway",
    refetchInterval: 60 * 1000,
  });

  const getStopPredictionsResponse = useQuery({
    ...ttcStopPrediction(props.item.stopTag),
    queryKey: [`nearby-stop-${props.item.stopTag}`],
    enabled: stationType === "bus",
    refetchInterval: 60 * 1000,
  });

  const unifiedEta = useMemo(() => {
    const data =
      stationType === "bus"
        ? getStopPredictionsResponse.data
        : getSubwayPredictionsResponse.data;
    if (data) {
      if (!Array.isArray(data)) {
        const etaDb = etaParser(data);

        let templist: EtaBusWithID[] = [];
        for (const list of etaDb) {
          if (list.etas) {
            templist = templist.concat(list.etas);
          }
        }
        return templist.sort((a, b) => a.epochTime - b.epochTime);
      }
    }
    return [];
  }, [getStopPredictionsResponse.data]);

  const filteredEta = useMemo(() => {
    if (stationType === "bus") {
      const busLines = Array.isArray(props.item.line)
        ? props.item.line.map((line) => Number.parseInt(line))
        : [Number.parseInt(props.item.line)];
      return unifiedEta.filter((eta) =>
        busLines.includes(Number.parseInt(eta.branch))
      );
    }
    return undefined;
  }, [props.item.line, unifiedEta]);

  const subwayEtas = useMemo(() => {
    if (stationType === "subway") {
      return getSubwayPredictionsResponse.data?.[0].nextTrains.split(",");
    }
    return undefined;
  }, [getSubwayPredictionsResponse.data]);

  const useLineStopPage =
    props.item.type === "ttc-subway" ||
    !Array.isArray(props.item.line) ||
    props.item.line.length === 1;

  const stopUrl = useLineStopPage
    ? `/ttc/lines/${props.item.type === "ttc-subway" ? props.item.line[0] : props.item.line}/${props.item.stopTag}`
    : `/stops/${props.item.stopTag}`;

  const item = props.item;
  const subwayStopName = useSubwayDbStore((state) =>
    item.type === "ttc-subway" && props.item.stopTag
      ? state.entities?.[props.item.stopTag]?.stop?.name
      : undefined
  );

  const name =
    item.type === "ttc-subway" && props.item.stopTag
      ? (subwayStopName ?? props.item.routeName)
      : props.item.stopName;

  const direction = useMemo(() => {
    if (!item.directions) {
      return item.direction;
    }
    return (
      item.directions.find((line) => line.line === props.item.line)
        ?.direction ?? item.direction
    );
  }, [item, props.item.line]);

  return (
    <EtaCard
      id={props.item.stopName + props.item.stopTag}
      etas={filteredEta}
      subwayEtas={subwayEtas}
      lines={
        Array.isArray(props.item.line) ? props.item.line : [props.item.line]
      }
      direction={direction}
      name={name}
      editable={false}
      onDelete={undefined}
      stopUrl={stopUrl}
    />
  );
}
