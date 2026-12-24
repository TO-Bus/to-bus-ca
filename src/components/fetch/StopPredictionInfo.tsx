import { Button, Title1 } from "@fluentui/react-components";
import { ArrowClockwise24Regular } from "@fluentui/react-icons";
import { useQueries, useQuery } from "@tanstack/react-query";
import {
  lazy,
  type ReactElement,
  Suspense,
  useCallback,
  useMemo,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";

import type { EtaBusWithID } from "../../models/etaObjects.js";
import { useSettingsStore } from "../../store/index.js";
import { getStop } from "../../store/ttcStopsDb.js";
import { DirectionBadge } from "../badges.js";
import { BookmarkButton } from "../bookmarks/BookmarkButton.js";
import CountdownGroup from "../countdown/CountdownGroup.js";
import { CountdownRow } from "../countdown/CountdownRow.js";
import SMSButton from "../eta/SMSButton.js";
import { etaParser } from "../parser/etaParser.js";
import {
  getRouteStopNavigation,
  normalizeRouteDirection,
} from "../parser/routeStopNavigation.js";
import RawDisplay from "../rawDisplay/RawDisplay.js";
import LayoutToolbar from "../settings/LayoutToolbar.js";
import style from "./FetchStop.module.css";
import { ttcRoute, ttcStopPrediction } from "./queries.js";
import {
  StopNavigationDialog,
  type StopNavigationItem,
} from "./StopNavigationDialog.js";

const TtcAlertList = lazy(() => import("../alerts/TtcAlertList.js"));
const StopVehiclesPosition = lazy(
  () => import("../map/StopVehiclesPosition.js")
);

function RefreshButton({
  handleRefreshClick,
}: {
  handleRefreshClick: () => void;
}) {
  const { t } = useTranslation();

  return (
    <Button onClick={handleRefreshClick} icon={<ArrowClockwise24Regular />}>
      {t("buttons.refresh")}
    </Button>
  );
}

function StopHeader(props: {
  stopId: number;
  directions: Set<string>;
}): ReactElement {
  const { stopId, directions } = props;

  return (
    <span className={style["top-row"]}>
      Stop {stopId}
      {directions.size === 1 && (
        <DirectionBadge direction={Array.from(directions.values())[0]} />
      )}
    </span>
  );
}

export default function StopPredictionInfo(props: {
  stopId: number;
}): ReactElement {
  const stopData = useQuery({
    queryKey: ["stop-data", props.stopId],
    queryFn: async () => {
      const stopData = await getStop(props.stopId.toString());
      return stopData ?? null;
    },
  });
  const stopId = props.stopId;
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number>(Date.now());
  const [isStopDialogOpen, setIsStopDialogOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation();
  const ttcStopPredictionResponse = useQuery({
    ...ttcStopPrediction(stopId),
    queryKey: [`ttc-stop-${stopId}`, lastUpdatedAt.toString()],
  });

  const handleRefreshClick = useCallback(() => {
    setLastUpdatedAt(Date.now());
  }, []);

  const unifiedEtaValue = useSettingsStore(
    (state) => state.entities?.unifiedEta?.value === "true"
  );

  const etaDb = useMemo(() => {
    if (ttcStopPredictionResponse.data) {
      return etaParser(ttcStopPredictionResponse.data);
    }
    return [];
  }, [ttcStopPredictionResponse.data]);

  const directionsList = useMemo(() => {
    return etaDb.flatMap((item) => {
      if (!item.direction) {
        return [];
      }
      const direction = item.direction;
      const lines = Array.isArray(item.line) ? item.line : [item.line];
      return lines.map((line) => ({
        direction,
        line,
      }));
    });
  }, [etaDb]);

  const unifiedEta = useMemo(() => {
    let templist: EtaBusWithID[] = [];
    for (const list of etaDb) {
      if (list.etas) {
        templist = templist.concat(list.etas);
      }
    }
    return templist.sort((a, b) => a.epochTime - b.epochTime);
  }, [etaDb]);

  const vehiclesList = useMemo(() => {
    return unifiedEta.map((eta) => eta.vehicle);
  }, [unifiedEta]);

  const lineList = useMemo(() => {
    return [
      ...new Set(etaDb.map((item) => Number.parseInt(item.line.toString()))),
    ];
  }, [etaDb]);
  const preferredLine = Number.parseInt(searchParams.get("line") ?? "");
  const preferredDirection = normalizeRouteDirection(
    searchParams.get("direction") ?? undefined
  );
  const routeLineList = useMemo(() => {
    const lines = [...lineList];
    if (Number.isFinite(preferredLine)) {
      lines.push(preferredLine);
    }
    return [...new Set(lines)]
      .filter((line) => Number.isFinite(line))
      .sort((a, b) => b - a);
  }, [lineList, preferredLine]);
  const routeResponses = useQueries({
    queries: routeLineList.map((line) => ttcRoute(line)),
  });
  const stopNavigation = useMemo(
    () =>
      routeResponses.flatMap((response, index) => {
        const line = routeLineList[index];
        if (!response.data || line === undefined) {
          return [];
        }

        return getRouteStopNavigation(response.data, stopId).flatMap(
          (navigation) => {
            const matchingEta = etaDb.filter(
              (item) =>
                Number.parseInt(item.line.toString()) === line &&
                normalizeRouteDirection(item.direction) ===
                  normalizeRouteDirection(navigation.direction)
            );
            if (matchingEta.length === 0) {
              if (
                line === preferredLine &&
                normalizeRouteDirection(navigation.direction) ===
                  preferredDirection
              ) {
                return [
                  {
                    ...navigation,
                    line,
                    routeLabels: [line.toString()],
                    hasEta: false,
                  },
                ];
              }
              return [];
            }

            return [
              {
                ...navigation,
                line,
                routeLabels: [
                  ...new Set(matchingEta.map((item) => item.line.toString())),
                ],
                hasEta: matchingEta.some(
                  (item) => (item.etas ?? []).length > 0
                ),
              },
            ];
          }
        );
      }),
    [
      etaDb,
      preferredDirection,
      preferredLine,
      routeLineList,
      routeResponses,
      stopId,
    ]
  );
  const selectedNavigation =
    stopNavigation.find(
      (navigation) =>
        navigation.line === preferredLine &&
        normalizeRouteDirection(navigation.direction) === preferredDirection
    ) ??
    stopNavigation
      .filter((navigation) => navigation.hasEta)
      .sort((a, b) => {
        const getNextEta = (item: StopNavigationItem) => {
          const etaTimes = etaDb
            .filter(
              (eta) =>
                Number.parseInt(eta.line.toString()) === item.line &&
                normalizeRouteDirection(eta.direction) ===
                  normalizeRouteDirection(item.direction)
            )
            .flatMap((eta) =>
              (eta.etas ?? []).map((prediction) => prediction.epochTime)
            );
          return etaTimes.length > 0
            ? Math.min(...etaTimes)
            : Number.POSITIVE_INFINITY;
        };
        return getNextEta(a) - getNextEta(b) || b.line - a.line;
      })[0] ??
    stopNavigation.sort((a, b) => b.line - a.line)[0];
  const handleNavigationSelect = (navigation: StopNavigationItem) => {
    setSearchParams({
      line: navigation.line.toString(),
      direction: navigation.direction,
    });
  };

  if (ttcStopPredictionResponse.data) {
    const data = ttcStopPredictionResponse.data;
    if (data.Error === undefined) {
      let listContent: ReactElement[] = [];
      if (unifiedEtaValue) {
        listContent = unifiedEta.map((element, index) => {
          return (
            <li key={element.tripTag}>
              <CountdownRow item={element} index={index} />
            </li>
          );
        });
      } else {
        listContent = etaDb
          .filter((element) => (element.etas ?? []).length > 0)
          .map((element) => {
            return (
              <CountdownGroup
                key={`line-group-${element.line}-${element.direction}-${element.stopTag}`}
                detail={element}
              />
            );
          });
      }

      const directions: Set<string> = new Set();

      for (const item of etaDb) {
        if (item.direction) {
          directions.add(item.direction);
        }
      }
      return (
        <div className="countdown-list-container">
          {etaDb[0] && (
            <>
              <div className={style["stop-header-row"]}>
                <StopHeader stopId={stopId} directions={directions} />
                {stopNavigation.length > 0 && (
                  <StopNavigationDialog
                    stopNavigation={stopNavigation}
                    selectedNavigation={selectedNavigation}
                    stopId={stopId}
                    open={isStopDialogOpen}
                    onOpenChange={setIsStopDialogOpen}
                    onNavigationSelect={handleNavigationSelect}
                  />
                )}
              </div>
              <div className={style["stop-name"]}>
                <Title1 as="h1">
                  {etaDb[0].stopName.replace("At", "\nAt")}
                </Title1>
              </div>
            </>
          )}
          <Suspense fallback={<div>Loading alerts...</div>}>
            <TtcAlertList lineNum={lineList} type="compact" />
          </Suspense>
          <details>
            <summary>See the vehicles on the map instead (BETA)</summary>
            <Suspense fallback={<div>Loading map...</div>}>
              {stopData.data && (
                <StopVehiclesPosition
                  vehicles={vehiclesList}
                  stop={stopData.data}
                />
              )}
            </Suspense>
          </details>
          <div className={style["countdown-button-group"]}>
            <RefreshButton handleRefreshClick={handleRefreshClick} />
            {etaDb[0] && (
              <BookmarkButton
                stopId={stopId}
                name={etaDb[0].stopName}
                ttcId={etaDb[0].stopTag}
                lines={etaDb.flatMap((item) => item.line)}
                directions={directionsList}
                direction={etaDb[0].direction}
              />
            )}
            <LayoutToolbar />
          </div>
          {navigator.onLine ? null : (
            <span>Device seems to be offline. Results may be inaccurate.</span>
          )}
          {listContent.length > 0 ? (
            <ul>{listContent}</ul>
          ) : (
            <>
              <Title1>{t("reminder.noEta")}</Title1>
              <br />
              <SMSButton stopId={stopId} />
            </>
          )}
          <RawDisplay data={ttcStopPredictionResponse.data} />
        </div>
      );
    }
    // if (data.Error)
    return (
      <div>
        <Title1>{t("reminder.failToLocate")}</Title1>
        <div className={style["countdown-button-group"]}>
          <RefreshButton handleRefreshClick={handleRefreshClick} />
          <SMSButton stopId={stopId} />
        </div>
        <span>{ttcStopPredictionResponse.data.Error?.["#text"]}</span>
        <RawDisplay data={ttcStopPredictionResponse.data} />
      </div>
    );
  }
  return (
    <div>
      {ttcStopPredictionResponse.status === "pending" ? (
        <Title1>{t("reminder.loading")}</Title1>
      ) : (
        <>
          <Title1>Stop {stopId}</Title1>
          <br />
          <Title1>Your device seems to be offline.</Title1>
        </>
      )}
      <div className={style["countdown-button-group"]}>
        <RefreshButton handleRefreshClick={handleRefreshClick} />
        <SMSButton stopId={stopId} />
      </div>
    </div>
  );
}
