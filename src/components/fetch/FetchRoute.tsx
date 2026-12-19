import type {
  SelectTabData,
  SelectTabEvent,
  TabValue,
} from "@fluentui/react-components";
import {
  Accordion,
  Link as LinkFluent,
  Switch,
  Tab,
  TabList,
  Text,
  Title1,
} from "@fluentui/react-components";
import { useQuery } from "@tanstack/react-query";
import { type JSX, useCallback, useMemo, useState } from "react";
import { Trans, useTranslation } from "react-i18next";

import type { LineStopElement } from "../../models/etaObjects.js";
import { useSettingsStore } from "../../store/index.js";
import {
  StopAccordions,
  UnifiedStopList,
} from "../accordions/StopAccordions.js";
import { SubwayAccordions } from "../accordions/SubwayAccordions.js";
import { stopsParser } from "../parser/stopsParser.js";
import { unifyRouteStops } from "../parser/unifiedRouteStops.js";
import RawDisplay from "../rawDisplay/RawDisplay.js";
import style from "./FetchRoute.module.css";
import { ttcRoute, ttcRouteBasic } from "./queries.js";

function RouteInfo(props: { line: number }): JSX.Element {
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number>(Date.now());
  const [enabledDir, setEnabledDir] = useState<TabValue>("");
  const { t } = useTranslation();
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

  const ttcRouteResponse = useQuery({
    ...ttcRoute(props.line),
    queryKey: [`ttc-route-${props.line}`, lastUpdatedAt.toString()],
    retry: 1,
  });

  const ttcRouteBasicResponse = useQuery({
    ...ttcRouteBasic(props.line),
    enabled: !!ttcRouteResponse.error,
  });

  const stopDb = useMemo(() => {
    if (ttcRouteResponse.data) {
      return stopsParser(ttcRouteResponse.data);
    }
    return [];
  }, [ttcRouteResponse.data]);

  const createStopList = useCallback(
    (stuff: { stop: { tag: string }[] }) => {
      const result: LineStopElement[] = [];

      for (const element of stuff.stop) {
        const matchingStop = stopDb.find(
          (searching) => Number.parseInt(element.tag) === searching.id
        );

        // skip not found data
        if (!matchingStop) {
          continue;
        }

        result.push({
          ...matchingStop,
          key: matchingStop?.id ?? 0,
        });
      }
      return result;
    },
    [stopDb]
  );

  const unifiedStopsByDirection = useMemo(() => {
    const unifiedStops = new Map<string, ReturnType<typeof unifyRouteStops>>();
    if (!ttcRouteResponse.data || ttcRouteResponse.data.Error) {
      return unifiedStops;
    }

    const variantsByDirection = new Map<
      string,
      { branch: string; stops: LineStopElement[] }[]
    >();

    for (const line of ttcRouteResponse.data.route.direction) {
      const variants = variantsByDirection.get(line.name) ?? [];
      variants.push({ branch: line.branch, stops: createStopList(line) });
      variantsByDirection.set(line.name, variants);
    }

    for (const [direction, variants] of variantsByDirection) {
      unifiedStops.set(direction, unifyRouteStops(variants));
    }

    return unifiedStops;
  }, [createStopList, ttcRouteResponse.data]);

  const handleFetchBusClick = useCallback(() => {
    setLastUpdatedAt(Date.now());
  }, [lastUpdatedAt]);

  const handleDirClick = useCallback(
    (_event: SelectTabEvent, data: SelectTabData) => setEnabledDir(data.value),
    [enabledDir]
  );

  if (ttcRouteBasicResponse.data) {
    const data = ttcRouteBasicResponse.data;
    if (!data.Error) {
      const accordionList: JSX.Element[] = data.routeBranchesWithStops
        .filter((element) => element.routeBranch.headsign)
        .map((element) => {
          return (
            <li key={element.routeBranch.gtfsId}>
              <SubwayAccordions
                title={element.routeBranch.headsign}
                lineNum={props.line}
                result={element.routeBranchStops}
                tag={element.routeBranch.gtfsId}
              />
            </li>
          );
        });

      return (
        <div className="stop-prediction-page">
          <Title1>{data.routeBranchesWithStops[0].routeBranch.headsign}</Title1>
          <ul>
            <Accordion collapsible>{accordionList}</Accordion>
            <li>
              <RawDisplay data={data} />
            </li>
          </ul>
        </div>
      );
    }
    return (
      <div className="stop-prediction-page">
        <ul>
          <li>
            <RawDisplay data={data} />
          </li>
        </ul>
      </div>
    );
  }
  if (ttcRouteResponse.data) {
    const data = ttcRouteResponse.data;
    if (!data.Error) {
      const directions: Set<string> = new Set();
      data.route.direction.forEach((line) => {
        directions.add(line.name);
      });
      const directionsArr = Array.from(directions.values());
      const hasMultipleVariants = directionsArr.some(
        (direction) =>
          data.route.direction.filter((line) => line.name === direction)
            .length > 1
      );
      const useUnifiedStopsView = unifiedRouteStops || !hasMultipleVariants;
      if (enabledDir === "") {
        setEnabledDir(directionsArr[0]);
      }

      return (
        <div className={`stop-prediction-page ${style["route-stops-page"]}`}>
          <div className={style["route-options"]}>
            <TabList
              defaultSelectedValue={enabledDir}
              className="direction-buttons"
              onTabSelect={handleDirClick}
            >
              {directionsArr.map((direction) => (
                <Tab key={direction} value={direction}>
                  {direction}
                </Tab>
              ))}
            </TabList>
            {hasMultipleVariants && (
              <Switch
                checked={unifiedRouteStops}
                onChange={handleUnifiedRouteStopsChange}
                label={t("settings.unifiedRouteStops")}
              />
            )}
          </div>

          {useUnifiedStopsView
            ? directionsArr.map((direction) => {
                const line = data.route.direction.find(
                  (routeLine) => routeLine.name === direction
                );
                return line ? (
                  <div
                    className={
                      enabledDir !== direction ? style.hide : undefined
                    }
                    key={direction}
                  >
                    <UnifiedStopList
                      title={line.title}
                      direction={direction}
                      lineNum={props.line}
                      result={unifiedStopsByDirection.get(direction) ?? []}
                    />
                  </div>
                ) : null;
              })
            : directionsArr.map((direction) => {
                const variants = data.route.direction.filter(
                  (line) => line.name === direction
                );
                return (
                  <Accordion
                    collapsible
                    defaultOpenItems={
                      variants.length === 1 ? `${direction}-0` : ""
                    }
                    className={
                      enabledDir !== direction ? style.hide : undefined
                    }
                    key={direction}
                  >
                    {variants.map((line, index) => (
                      <StopAccordions
                        key={line.tag}
                        index={`${direction}-${index}`}
                        title={line.title}
                        direction={direction}
                        lineNum={line.branch}
                        result={createStopList(line)}
                        tag={line.tag}
                      />
                    ))}
                  </Accordion>
                );
              })}
          <RawDisplay data={data} />
        </div>
      );
    }
    const noRouteRegex = /Could not get route /;
    const errorString = data.Error?.["#text"];
    if (noRouteRegex.test(errorString)) {
      return (
        <div className="stop-prediction-page">
          <Text as="h1" weight="semibold">
            <Trans>{t("lines.noLineInDb")}</Trans>
          </Text>
          <RawDisplay data={data} />
        </div>
      );
    }
    return (
      <div className="stop-prediction-page">
        <LinkFluent onClick={handleFetchBusClick}>
          <Text as="h1" weight="semibold">
            {`Error: ${errorString}`}
          </Text>
        </LinkFluent>
        <RawDisplay data={data} />
      </div>
    );
  }
  if (navigator.onLine) {
    return (
      <LinkFluent appearance="subtle" onClick={handleFetchBusClick}>
        <Text as="h1" weight="semibold">
          {t("reminder.loading")}
        </Text>
      </LinkFluent>
    );
  }
  return (
    <Text>Your device seems to be offline, and no cache has been found.</Text>
  );
}
export default RouteInfo;
