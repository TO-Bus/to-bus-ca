import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
} from "@fluentui/react-components";
import { useTranslation } from "react-i18next";

import type { StopWithDistance } from "../../models/db.js";
import type {
  EtaPredictionJson,
  RouteJson,
  RoutesJson,
} from "../../models/etaJson.js";
import type {
  SettingsState,
  StopBookmark,
  StopBookmarksState,
} from "../../models/etaObjects.js";
import type {
  parsedVehicleLocation,
  SubwayStations,
  SubwayStop,
} from "../../models/ttc.js";
import { useSettingsStore } from "../../store/index.js";
import { fluentStyles } from "../../styles/fluent.js";

export default function RawDisplay(props: {
  data:
    | StopBookmarksState
    | parsedVehicleLocation
    | StopBookmark[]
    | EtaPredictionJson
    | RouteJson
    | RoutesJson
    | SubwayStations
    | SubwayStop
    | SettingsState
    | StopWithDistance[];
}) {
  const fluentStyle = fluentStyles();
  const { t } = useTranslation();

  const isInDevMode = useSettingsStore(
    (state) => state.entities?.devMode?.value === "true"
  );

  const rawDisplay = (
    <Accordion collapsible className="raw-display">
      <AccordionItem value="raw">
        <AccordionHeader className={fluentStyle.accordionHeader}>
          {t("debug.showResponse")}
        </AccordionHeader>
        <AccordionPanel>
          <pre>{JSON.stringify(props.data, null, 1)}</pre>
        </AccordionPanel>
      </AccordionItem>
    </Accordion>
  );

  return isInDevMode ? rawDisplay : null;
}
