import {
  Link as LinkFluent,
  Switch,
  Text,
  Title1,
} from "@fluentui/react-components";
import { useQuery } from "@tanstack/react-query";
import { type ReactElement, useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import type { SubwayStopInfo } from "../../models/ttc.js";
import { useSettingsStore, useSubwayDbStore } from "../../store/index.js";
import { SubwayDirectionStopList } from "../accordions/SubwayAccordions.js";
import { unifyRouteStops } from "../parser/unifiedRouteStops.js";
import RawDisplay from "../rawDisplay/RawDisplay.js";
import styles from "./FetchSubwayRoute.module.css";
import { ttcRouteBasic } from "./queries.js";

const filterSubwayDirection = (input: string) => {
  const split = input.split("Line");
  return (split.length > 1 ? split[1] : split[0]).trim();
};

const filterSubwayTitle = (input: string) => {
  const split = input.split("Line");
  return `${split[0].toLowerCase()} Line`;
};

const line3Tribute = () => {
  const lines = new Map([
    [0, "It is no more."],
    [1, "It has ceased to be."],
    [2, "Bereft of life, it rests in peace."],
    [3, "It is an ex-line."],
    [4, "It is pining for the fjords."],
    [5, "It has kicked the bucket."],
    [
      6,
      "It has shuffled off its mortal coil, run down the curtain and joined the choir invisible.",
    ],
    [7, "Its metallic processes are now history."],
    [8, "It's definitely deceased."],
    [9, "It is expired and gone to meet its maker."],
    [10, "It's passed on."],
  ]);

  return lines.get(Math.floor(Math.random() * 11));
};

function RouteInfo(props: { line: number }): ReactElement {
  const lineNum = props.line;
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number>(Date.now());
  const [selectedDirection, setSelectedDirection] = useState("");
  const { t } = useTranslation();

  const addStops = useSubwayDbStore((state) => state.addStops);
  const unifiedRouteStops = useSettingsStore(
    (state) => state.entities?.unifiedRouteStops?.value !== "false"
  );
  const changeSettings = useSettingsStore((state) => state.changeSettings);

  const handleUnifiedRouteStopsChange = useCallback(
    (event: { currentTarget: { checked: boolean } }) => {
      changeSettings({
        id: "unifiedRouteStops",
        name: "unifiedRouteStops",
        value: event.currentTarget.checked.toString(),
      });
    },
    [changeSettings]
  );

  const ttcSubwayLineResponse = useQuery({
    ...ttcRouteBasic(lineNum),
    queryKey: [`ttc-subway-line-${lineNum}`, lastUpdatedAt.toString()],
    enabled: !!lineNum && lineNum !== 3,
  });

  function setSubwayDb(subwayApiRes: SubwayStopInfo[]) {
    const stops = subwayApiRes
      .filter((element) => element.routeBranch.headsign)
      .flatMap((route) =>
        route.routeBranchStops.map((stop) => ({
          id: Number.parseInt(stop.code),
          stop,
        }))
      );
    addStops(stops);
  }

  useEffect(() => {
    if (lineNum !== 3 && ttcSubwayLineResponse.data) {
      setSubwayDb(ttcSubwayLineResponse.data?.routeBranchesWithStops);
    }
  }, [lastUpdatedAt, ttcSubwayLineResponse.data]);

  const handleFetchBusClick = useCallback(() => {
    setLastUpdatedAt(Date.now());
  }, []);

  if (ttcSubwayLineResponse.data) {
    const data = ttcSubwayLineResponse.data;
    if (!data.Error) {
      const routeBranches = data.routeBranchesWithStops.filter(
        (element) => element.routeBranch.headsign
      );
      const branchesByDirection = new Map<string, SubwayStopInfo[]>();
      for (const routeBranch of routeBranches) {
        const direction = filterSubwayDirection(
          routeBranch.routeBranch.headsign
        );
        const variants = branchesByDirection.get(direction) ?? [];
        variants.push(routeBranch);
        branchesByDirection.set(direction, variants);
      }

      const directions = Array.from(branchesByDirection);
      const hasMultipleVariants = directions.some(
        ([, variants]) => variants.length > 1
      );
      const useUnifiedStopsView = unifiedRouteStops || !hasMultipleVariants;
      const directionNames = directions.map(([direction]) => direction);
      const activeDirection = directionNames.includes(selectedDirection)
        ? selectedDirection
        : directionNames[0];
      const activeVariants = activeDirection
        ? (branchesByDirection.get(activeDirection) ?? [])
        : [];
      const unifiedStops = unifyRouteStops(
        activeVariants.map((variant) => ({
          branch: variant.routeBranch.gtfsId,
          stops: variant.routeBranchStops,
        }))
      );
      const handleSwitchDirection = () => {
        const currentIndex = directionNames.indexOf(activeDirection ?? "");
        const nextDirection =
          directionNames[(currentIndex + 1) % directionNames.length];
        if (nextDirection) {
          setSelectedDirection(nextDirection);
        }
      };

      return (
        <div className={`stop-prediction-page ${styles["subway-route"]}`}>
          <Title1 className={styles["subway-title"]}>
            {filterSubwayTitle(
              data?.routeBranchesWithStops?.[0]?.routeBranch?.headsign
            )}
          </Title1>
          {hasMultipleVariants && (
            <div className={styles["route-options"]}>
              <Switch
                checked={unifiedRouteStops}
                onChange={handleUnifiedRouteStopsChange}
                label={t("settings.unifiedRouteStops")}
              />
            </div>
          )}
          {hasMultipleVariants && (
            <div className={styles["route-options"]}>
              <Switch
                checked={unifiedRouteStops}
                onChange={handleUnifiedRouteStopsChange}
                label={t("settings.unifiedRouteStops")}
              />
            </div>
          )}
          {activeDirection && (
            <SubwayDirectionStopList
              direction={activeDirection}
              lineNum={props.line}
              variants={activeVariants.map((variant) => ({
                branch: variant.routeBranch.gtfsId,
                title: variant.routeBranch.headsign,
                stops: variant.routeBranchStops,
              }))}
              unified={useUnifiedStopsView}
              result={unifiedStops}
              onSwitchDirection={handleSwitchDirection}
              switchDirectionLabel={t("buttons.switchDirection")}
              showSwitchDirection={directionNames.length > 1}
            />
          )}
          <RawDisplay data={data} />
        </div>
      );
    }
    return (
      <div className="stop-prediction-page no-data">
        <ul>
          {props.line === 3 && (
            <li>
              Line 3 is permanently closed. <br />
              {line3Tribute()}
            </li>
          )}
          <li>
            <RawDisplay data={data} />
          </li>
        </ul>
      </div>
    );
  }

  if (navigator.onLine) {
    return (
      <LinkFluent appearance="subtle" onClick={handleFetchBusClick}>
        <Text as="h1" weight="semibold">
          <div className="stop-prediction-page loading">
            <ul>
              {props.line === 3 && (
                <li>
                  Line 3 is permanently closed. <br />
                  {line3Tribute()}
                </li>
              )}
              {props.line !== 3 && t("reminder.loading")}
            </ul>
          </div>
        </Text>
      </LinkFluent>
    );
  }
  return (
    <Text>Your device seems to be offline, and no cache has been found.</Text>
  );
}
export default RouteInfo;
