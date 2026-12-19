import {
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  Button,
} from "@fluentui/react-components";
import { VehicleBus16Filled } from "@fluentui/react-icons";
import { Link } from "react-router";

import type { RouteBranchStops } from "../../models/ttc.js";
import { fluentStyles } from "../../styles/fluent.js";
import { getTtcBadgeDotStyle, TtcBadge } from "../badges.js";
import type { UnifiedRouteStop } from "../parser/unifiedRouteStops.js";
import { LocationButton } from "./StopAccordions.js";
import style from "./StopAccordions.module.css";
import { ArrowSort16Filled } from "@fluentui/react-icons/svg/arrow-sort";

export function SubwayAccordions(props: {
  result: RouteBranchStops[];
  title: string;
  lineNum: number;
  tag: string;
}) {
  const fluentStyle = fluentStyles();

  const stops = props.result.map((lineStop) => {
    return (
      <li key={lineStop.id.toString()}>
        <AccordionPanel className={style["accordion-panel"]}>
          <div className="line-details">
            <ETAButton code={lineStop.code} line={props.lineNum} />
          </div>
          <div className="line-details">
            <LocationButton
              latlon={{
                lat: lineStop.latitude,
                lon: lineStop.longitude,
              }}
            />
          </div>
          <div className="line-details">
            <ETAButton
              code={lineStop.code}
              line={props.lineNum}
              name={lineStop.name}
            />
          </div>
        </AccordionPanel>
      </li>
    );
  });

  return (
    <AccordionItem value={props.tag}>
      <AccordionHeader className={fluentStyle.accordionHeader}>
        <TtcBadge key={props.lineNum} lineNum={props.lineNum.toString()} />
        {props.title}
      </AccordionHeader>
      <ul>{stops}</ul>
    </AccordionItem>
  );
}

export function SubwayDirectionStopList(props: {
  result: UnifiedRouteStop<RouteBranchStops>[];
  direction: string;
  lineNum: number;
  unified: boolean;
  variants: {
    branch: string;
    title: string;
    stops: RouteBranchStops[];
  }[];
  onSwitchDirection: () => void;
  switchDirectionLabel: string;
  showSwitchDirection: boolean;
}) {
  const branches = Array.from(
    new Set(props.result.flatMap((lineStop) => lineStop.branches))
  );
  const stops = props.result.map((lineStop) => (
    <li
      className={style["unified-stop"]}
      key={`${props.lineNum}-${lineStop.code}`}
    >
      <div className={style["variant-tracks"]} aria-hidden="true">
        {branches.map((branch) => (
          <span
            style={getTtcBadgeDotStyle(props.lineNum.toString())}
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
              <TtcBadge lineNum={props.lineNum.toString()} type="compact" />
            )}
          </span>
        ))}
      </div>
      <div className="line-details">
        <LocationButton
          latlon={{
            lat: lineStop.latitude,
            lon: lineStop.longitude,
          }}
        />
      </div>
      <div className="line-details expand">
        <ETAButton
          code={lineStop.code}
          line={props.lineNum}
          name={lineStop.name}
        />
      </div>
    </li>
  ));

  return (
    <section className={style["unified-stop-list"]}>
      <header className={style["unified-stop-header"]}>
        <h2 className={style["unified-stop-heading"]}>
          <TtcBadge lineNum={props.lineNum.toString()} type="compact" />
          {props.direction}
          {props.showSwitchDirection && (
            <Button
              aria-label={props.switchDirectionLabel}
              icon={<ArrowSort16Filled/>}
              className={style["direction-switch"]}
              appearance="outline"
              onClick={props.onSwitchDirection}
            >
            </Button>
          )}
        </h2>
        {props.unified && (
          <div className={style["variant-labels"]}>
            {branches.map((branch) => (
              <div className={style["variant-label"]} key={branch}>
                <TtcBadge lineNum={props.lineNum.toString()} type="compact" />
              </div>
            ))}
          </div>
        )}
      </header>
      {props.unified ? (
        <ul>{stops}</ul>
      ) : (
        props.variants.map((variant) => (
          <section
            className={style["subway-variant-list"]}
            key={variant.branch}
          >
            <h3 className={style["subway-variant-heading"]}>
              <TtcBadge lineNum={props.lineNum.toString()} type="compact" />
              {variant.title}
            </h3>
            <ul>
              {variant.stops.map((lineStop) => (
                <li
                  className={style["unified-stop"]}
                  key={`${variant.branch}-${lineStop.code}`}
                >
                  <div className="line-details">
                    <LocationButton
                      latlon={{
                        lat: lineStop.latitude,
                        lon: lineStop.longitude,
                      }}
                    />
                  </div>
                  <div className="line-details expand">
                    <ETAButton
                      code={lineStop.code}
                      line={props.lineNum}
                      name={lineStop.name}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </section>
  );
}

function ETAButton(props: { line: number; code: string; name?: string }) {
  return (
    <Link
      to={`/ttc/lines/${props.line}/${props.code}`}
      title={props.name ? props.name : "View stop ETA"}
    >
      <Button
        icon={props.name ? undefined : <VehicleBus16Filled />}
        appearance={props.name ? "subtle" : "outline"}
      >
        {props.name?.replace(" - ", "\n")}
      </Button>
    </Link>
  );
}
