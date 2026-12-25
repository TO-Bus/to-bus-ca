import {
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  Badge,
  Button,
} from "@fluentui/react-components";
import { Map24Filled, VehicleBus16Filled } from "@fluentui/react-icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { LineStopElement } from "../../models/etaObjects.js";
import type { YRTStop } from "../../models/yrt.js";
import { fluentStyles } from "../../styles/fluent.js";
import { getTtcBadgeDotStyle, TtcBadge } from "../badges.js";
import { parseRoute } from "../parser/routeName.js";
import type { UnifiedRouteStop } from "../parser/unifiedRouteStops.js";
import style from "./StopAccordions.module.css";

export function StopAccordions(props: {
  result: LineStopElement[];
  title: string;
  direction: string;
  lineNum: string;
  tag: string;
  index: string;
}) {
  const fluentStyle = fluentStyles();

  const stops = props.result.map((lineStop) => {
    return (
      <li key={`${props.lineNum}-${props.direction}-${lineStop.key}`}>
        <AccordionPanel className={style["accordion-panel"]}>
          <div className="line-details">
            <ETAButton stopId={lineStop.stopId} operator="TTC" />
          </div>
          <div className="line-details">
            <LocationButton
              latlon={{
                lat: lineStop.latlong[0],
                lon: lineStop.latlong[1],
              }}
            />
          </div>
          <div className="line-details expand">
            <ETAButton
              stopId={lineStop.stopId}
              name={lineStop.name}
              operator="TTC"
            />
          </div>
        </AccordionPanel>
      </li>
    );
  });

  return (
    <AccordionItem value={props.index}>
      <AccordionHeader className={fluentStyle.accordionHeader}>
        <Badge className={style["direction-badge"]}>{props.direction}</Badge>
        <TtcBadge key={props.lineNum} lineNum={props.lineNum} />
        {parseRoute(props.title).name}
      </AccordionHeader>
      <ul>{stops}</ul>
    </AccordionItem>
  );
}

export function UnifiedStopList(props: {
  result: UnifiedRouteStop[];
  title: string;
  direction: string;
  lineNum: number;
  hideHeader?: boolean;
  activeStopId?: number;
  showLocation?: boolean;
  search?: string;
}) {
  const branches = Array.from(
    new Set(props.result.flatMap((lineStop) => lineStop.branches))
  );
  const stops = props.result.map((lineStop) => (
    <li
      className={style["unified-stop"]}
      key={`${props.lineNum}-${props.direction}-${lineStop.key}`}
    >
      <div className={style["variant-tracks"]} aria-hidden="true">
        {branches.map((branch) => (
          <span
            style={getTtcBadgeDotStyle(branch)}
            className={
              lineStop.terminalBranches?.includes(branch)
                ? [
                    style["variant-track-terminal"],
                    lineStop.startingBranches?.includes(branch) &&
                    lineStop.endingBranches?.includes(branch)
                      ? style["variant-track-terminal-both"]
                      : lineStop.startingBranches?.includes(branch)
                        ? style["variant-track-terminal-start"]
                        : style["variant-track-terminal-end"],
                  ].join(" ")
                : lineStop.branches.includes(branch)
                  ? style["variant-track-active"]
                  : lineStop.throughBranches?.includes(branch)
                    ? style["variant-track-through"]
                    : style["variant-track"]
            }
            key={branch}
          >
            {lineStop.terminalBranches?.includes(branch) && (
              <TtcBadge lineNum={branch} type="compact" />
            )}
          </span>
        ))}
      </div>
      {props.showLocation !== false && (
        <div className="line-details">
          <LocationButton
            latlon={{
              lat: lineStop.latlong[0],
              lon: lineStop.latlong[1],
            }}
          />
        </div>
      )}
      <div className="line-details expand">
        {props.activeStopId === lineStop.stopId ? (
          <span aria-current="location">{lineStop.name}</span>
        ) : (
          <ETAButton
            stopId={lineStop.stopId}
            name={lineStop.name}
            operator="TTC"
            search={props.search}
          />
        )}
      </div>
    </li>
  ));

  return (
    <section
      className={[
        style["unified-stop-list"],
        props.hideHeader ? style["unified-stop-list-dialog"] : "",
      ].join(" ")}
    >
      {!props.hideHeader && (
        <header className={style["unified-stop-header"]}>
          <h2 className={style["unified-stop-heading"]}>
            <Badge className={style["direction-badge"]}>
              {props.direction}
            </Badge>
            <TtcBadge lineNum={props.lineNum.toString()} type="compact" />
            {parseRoute(props.title).name}
          </h2>
          <div className={style["variant-labels"]}>
            {branches.map((branch) => (
              <div className={style["variant-label"]} key={branch}>
                <TtcBadge lineNum={branch} type="compact" />
              </div>
            ))}
          </div>
        </header>
      )}
      <ul>{stops}</ul>
    </section>
  );
}

export function YRTStopAccordions(props: {
  result: YRTStop[];
  title: string;
  direction: string;
  lineNum: number;
  tag: string;
}) {
  const stops = props.result.map((lineStop) => {
    return (
      <AccordionPanel
        className={style["accordion-panel"]}
        key={`${props.lineNum}-${props.direction}-${lineStop.stopId}`}
      >
        <div className="line-details">
          <LocationButton latlon={lineStop.coordinate} />
        </div>
        <div className="line-details expand">
          <ETAButton
            stopId={lineStop.stopId}
            name={lineStop.name}
            operator="YRT"
          />
        </div>
      </AccordionPanel>
    );
  });

  return (
    <AccordionItem value={props.tag}>
      <AccordionHeader>{props.title}</AccordionHeader>
      {stops}
    </AccordionItem>
  );
}

export function ETAButton(props: {
  stopId: number;
  name?: string;
  operator: string;
  search?: string;
}) {
  const { t } = useTranslation();

  const operatorLink = new Map([
    ["YRT", "/yrt/stops/"],
    ["TTC", "/stops/"],
  ]);

  const link = `${operatorLink.get(props.operator || "TTC")}${props.stopId}${props.search ?? ""}`;

  return (
    <Link
      to={link}
      title={
        props.name ? props.name : (t("buttons.busIcon") ?? "View stop ETA")
      }
    >
      <Button
        icon={props.name ? undefined : <VehicleBus16Filled />}
        appearance={props.name ? "subtle" : "outline"}
      >
        {props.name?.replace("At", "\nAt")}
      </Button>
    </Link>
  );
}

export function LocationButton(props: {
  latlon: { lat: number; lon: number };
}) {
  const { t } = useTranslation();

  return (
    <a
      title={t("buttons.mapPin") ?? "View location in Google Maps"}
      href={`http://maps.google.com/maps?z=12&t=m&q=loc:${props.latlon.lat}+${props.latlon.lon}`}
    >
      <Button icon={<Map24Filled />} />
    </a>
  );
}
