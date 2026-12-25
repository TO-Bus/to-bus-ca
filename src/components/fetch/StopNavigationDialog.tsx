import {
  Button,
  type SelectTabData,
  type SelectTabEvent,
  Tab,
  TabList,
} from "@fluentui/react-components";
import {
  ArrowLeft24Regular,
  ArrowRight24Regular,
  Dismiss24Regular,
} from "@fluentui/react-icons";
import { type ReactElement, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { UnifiedStopList } from "../accordions/StopAccordions.js";
import { DirectionBadge, TtcBadge } from "../badges.js";
import type { RouteStopNavigation } from "../parser/routeStopNavigation.js";
import style from "./FetchStop.module.css";

export interface StopNavigationItem extends RouteStopNavigation {
  line: number;
  routeLabels: string[];
  hasEta: boolean;
}

/** Previous / Next buttons */
function StopNavigationControls(props: {
  navigation: StopNavigationItem;
}): ReactElement {
  const { t } = useTranslation();
  const { navigation } = props;
  const search = new URLSearchParams({
    line: navigation.line.toString(),
    direction: navigation.direction,
  });

  return (
    <div className={style["stop-navigation-group"]}>
      {navigation.previous ? (
        <Link to={`/stops/${navigation.previous.stopId}?${search.toString()}`}>
          <Button icon={<ArrowLeft24Regular />}>
            {t("buttons.previousStop")}
          </Button>
        </Link>
      ) : (
        <Button disabled icon={<ArrowLeft24Regular />}>
          {t("buttons.previousStop")}
        </Button>
      )}
      {navigation.next ? (
        <Link to={`/stops/${navigation.next.stopId}?${search.toString()}`}>
          <Button icon={<ArrowRight24Regular />}>
            {t("buttons.nextStop")}
          </Button>
        </Link>
      ) : (
        <Button disabled icon={<ArrowRight24Regular />}>
          {t("buttons.nextStop")}
        </Button>
      )}
    </div>
  );
}

/** Content of the stop picking pane */
function StopNavigationDialogContent(props: {
  stopNavigation: StopNavigationItem[];
  selectedNavigation: StopNavigationItem | undefined;
  stopId: number;
  onNavigationSelect: (navigation: StopNavigationItem) => void;
}): ReactElement {
  const { t } = useTranslation();
  const { stopNavigation, selectedNavigation, stopId, onNavigationSelect } =
    props;
  const selectedNavigationKey = selectedNavigation
    ? `${selectedNavigation.line}:${selectedNavigation.direction}`
    : "";
  const stopSearch = selectedNavigation
    ? `?${new URLSearchParams({
        line: selectedNavigation.line.toString(),
        direction: selectedNavigation.direction,
      }).toString()}`
    : "";

  const handleNavigationSelect = (
    _event: SelectTabEvent,
    data: SelectTabData
  ) => {
    const navigation = stopNavigation.find(
      (item) => `${item.line}:${item.direction}` === data.value
    );
    if (navigation) {
      onNavigationSelect(navigation);
    }
  };

  return (
    <div className={style["stop-dialog-content"]}>
      <TabList
        aria-label={t("stops.selectLine")}
        className={style["direction-buttons"]}
        selectedValue={selectedNavigationKey}
        onTabSelect={handleNavigationSelect}
      >
        {stopNavigation
          .slice()
          .sort((a, b) => b.line - a.line)
          .map((navigation) => {
            const key = `${navigation.line}:${navigation.direction}`;
            return (
              <Tab key={key} value={key}>
                {navigation.routeLabels.map((line) => (
                  <TtcBadge key={line} lineNum={line} type="compact" />
                ))}
                <DirectionBadge direction={navigation.direction} />
                {!navigation.hasEta && <span>{t("reminder.noEta")}</span>}
              </Tab>
            );
          })}
      </TabList>
      {selectedNavigation && (
        <>
          <StopNavigationControls navigation={selectedNavigation} />
          {selectedNavigation.stops && (
            <UnifiedStopList
              result={selectedNavigation.stops}
              title=""
              direction={selectedNavigation.direction}
              lineNum={selectedNavigation.line}
              hideHeader
              activeStopId={stopId}
              showLocation={false}
              search={stopSearch}
            />
          )}
        </>
      )}
    </div>
  );
}

/** Stop picker dialog infrastructure */
export function StopNavigationDialog(props: {
  stopNavigation: StopNavigationItem[];
  selectedNavigation: StopNavigationItem | undefined;
  stopId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigationSelect: (navigation: StopNavigationItem) => void;
}): ReactElement {
  const { open, onOpenChange } = props;
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <>
      <Button onClick={() => onOpenChange(true)}>Change stop</Button>
      <dialog
        ref={dialogRef}
        closedby="any"
        onClose={() => onOpenChange(false)}
        className={style["stop-dialog-surface"]}
        aria-labelledby="stop-navigation-dialog-title"
      >
        <Button
          className={style["stop-dialog-close"]}
          aria-label="Close"
          icon={<Dismiss24Regular />}
          onClick={() => onOpenChange(false)}
        />
        <h2
          id="stop-navigation-dialog-title"
          className={style["stop-dialog-title"]}
        >
          Choose a stop
        </h2>
        <div className={style["stop-dialog-body"]}>
          <StopNavigationDialogContent {...props} />
        </div>
      </dialog>
    </>
  );
}
