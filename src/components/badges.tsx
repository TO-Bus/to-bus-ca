import { Badge } from "@fluentui/react-components";
import type { CSSProperties } from "react";

import style from "./badges.module.css";

const badgeColor = (text: string) => {
  switch (true) {
    case /9[\d]{2}.*/.test(text):
      return "success";
    case /3[\d]{2}.*/.test(text):
      return "brand";
    case /^1$/.test(text):
    case /[2,4][\d]{2}.*/.test(text):
      return "important";
    default:
      return "danger";
  }
};

const customBgColor = (text: string) => {
  switch (true) {
    case /^1$/.test(text):
      return "yellow";
    case /^2$/.test(text):
      return "green";
    case /^4$/.test(text):
      return "purple";
    case /^5$/.test(text):
      return "orange";
    case /^6$/.test(text):
      return "gray";
    case /2[\d]{2}.*/.test(text):
      return "pink";
    default:
      return "";
  }
};

const occasionalRoutes = new Set([
  10, 99, 101, 115, 119, 160, 162, 167, 169, 176,
]);

const isOccasionalRoute = (text: string) => {
  const routeNumber = /^\d+/.exec(text)?.[0];
  return routeNumber !== undefined && occasionalRoutes.has(Number(routeNumber));
};

export function getTtcBadgeDotStyle(text: string): CSSProperties & {
  "--line-dot-background": string;
  "--line-dot-border": string;
} {
  const accent = getTtcBadgeAccent(text);
  const border = accent ? accent : "var(--colorNeutralForeground1)";
  const customColor = customBgColor(text);
  if (customColor) {
    return {
      "--line-dot-background": customColor,
      "--line-dot-border": border,
    };
  }

  switch (badgeColor(text)) {
    case "brand":
      return {
        "--line-dot-background": "var(--colorBrandBackground)",
        "--line-dot-border": border,
      };
    case "success":
      return {
        "--line-dot-background": "var(--colorPaletteGreenBackground3)",
        "--line-dot-border": border,
      };
    default:
      return {
        "--line-dot-background": "var(--colorPaletteRedBackground3)",
        "--line-dot-border": border,
      };
  }
}

const badgeOutline = (text: string) => {
  switch (true) {
    case /[9][\d]{2}.*/.test(text):
      return "filled";
    case /[3,4][\d]{2}.*/.test(text):
      return "outline";
    default:
      if (isOccasionalRoute(text)) {
        return "outline";
      }
      return "filled";
  }
};

const badgeBackground = (text: string) => {
  const customColor = customBgColor(text);
  if (customColor) {
    return customColor;
  }

  switch (badgeColor(text)) {
    case "brand":
      return "var(--colorBrandBackground)";
    case "success":
      return "var(--colorPaletteGreenBackground3)";
    case "important":
      return "var(--colorPaletteRedBackground3)";
    default:
      return "var(--colorPaletteRedBackground3)";
  }
};

const getTtcBadgeAccent = (text: string) => {
  if (!text) {
    return undefined;
  }
  if (Number.parseInt(text) <= 6) {
    return undefined;
  }
  if (/^3[\d]{2}.*/.test(text)) {
    return "#0078d4";
  }
  if (/^9[\d]{2}.*/.test(text)) {
    return undefined;
  }
  if (
    /^1$/.test(text) ||
    /^2[\d]{2}.*/.test(text) ||
    /^4[\d]{2}.*/.test(text)
  ) {
    return undefined;
  }
  return "#d13438";
};

export function DirectionBadge(props: { direction: string }) {
  return <Badge className={style["line-badge"]}>{props.direction}</Badge>;
}

export function TtcBadge(props: {
  lineNum: string;
  type?: "standalone" | "compact";
}) {
  const classList = [style["line-badge"]];
  if (props.type === "standalone") {
    classList.push(style.standalone);
  }
  if (props.type === "compact") {
    classList.push(style.compact);
  }
  const background = badgeBackground(props.lineNum);
  const accent = getTtcBadgeAccent(props.lineNum);
  const customColor = customBgColor(props.lineNum);
  const hasLocalBackground =
    accent === "#d13438" && !isOccasionalRoute(props.lineNum);
  return (
    <Badge
      style={{
        backgroundColor: hasLocalBackground
          ? "var(--colorPaletteRedBackground3)"
          : accent || isOccasionalRoute(props.lineNum)
            ? "transparent"
            : customColor || undefined,
        border: `1px solid ${accent || "var(--colorNeutralForeground1)"}`,
        color: hasLocalBackground
          ? `contrast-color(${background})`
          : accent
            ? accent
            : `contrast-color(${background})`,
      }}
      className={classList.join(" ")}
      color={badgeColor(props.lineNum)}
      appearance={
        accent && !hasLocalBackground ? "outline" : badgeOutline(props.lineNum)
      }
      shape="rounded"
    >
      {props.lineNum}
    </Badge>
  );
}

export function YRTBadge(props: { lineAbbr: string; color?: string }) {
  const vivaBgColor = new Map([
    ["601", "#009cdb"],
    ["603", "#9461a8"],
    ["605", "#fbaf33"],
  ]);
  const vivaColor = new Map([
    ["008", "white"],
    ["720", "white"],
    ["760", "white"],
  ]);

  const bgColor = vivaBgColor.get(props.lineAbbr);
  const textColor = vivaColor.get(props.lineAbbr);

  return (
    <Badge
      style={{
        backgroundColor: props.color ? props.color : bgColor,
        color: textColor || "black",
      }}
    >
      {props.lineAbbr}
    </Badge>
  );
}
