import {
  Button,
  type SelectTabData,
  type SelectTabEvent,
  Tab,
  TabList,
  type TabValue,
} from "@fluentui/react-components";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import TtcAlertList from "../components/alerts/AlertsPage.js";
import FavouriteEta from "../components/eta/FavouriteEta.js";
import Nearby from "../components/nearby/Nearby.js";
import StopSearch from "../components/search/StopSearch.js";
import LayoutToolbar from "../components/settings/LayoutToolbar.js";
import { useSettingsStore, useStopBookmarksStore } from "../store/index.js";
import style from "./Home.module.css";
import useNavigate from "./navigate.js";
import Search from "./Search.js";

export default function Home() {
  const { t } = useTranslation();

  const changeSettings = useSettingsStore((state) => state.changeSettings);
  const defaultHomeTabValue = useSettingsStore(
    (state) => state.entities?.defaultHomeTab
  ) ?? { value: "favourites" };
  const [enabledTab, setEnabledTab] = useState<TabValue>(
    defaultHomeTabValue.value ?? "favourites"
  );

  const handleTabClick = useCallback(
    (_event: SelectTabEvent, data: SelectTabData) => {
      setEnabledTab(data.value);
      changeSettings({
        id: "defaultHomeTab",
        name: "defaultHomeTab",
        value: `${data.value}`,
      });
    },
    [changeSettings]
  );
  return (
    <main className="home-page">
      <Search />
      <div className={style["nav-controls"]}>
        <TabList
          defaultSelectedValue={enabledTab}
          className={style["direction-buttons"]}
          onTabSelect={handleTabClick}
        >
          <Tab value={"nearby"}>{t("nav.label.nearby")}</Tab>
          <Tab value={"favourites"}>{t("nav.label.bookmarks")}</Tab>
          <Tab value={"alerts"} className={style["button-with-badge"]}>
            {t("nav.label.serviceAlerts")}
          </Tab>
        </TabList>
        {enabledTab === "favourites" && <LayoutToolbar />}
      </div>
      <div className={enabledTab === "nearby" ? "" : style.hidden}>
        <Nearby />
      </div>
      <div className={enabledTab === "favourites" ? "" : style.hidden}>
        <HomeBookmarks />
      </div>
      <div className={enabledTab === "alerts" ? "" : style.hidden}>
        <TtcAlertList />
      </div>
    </main>
  );
}

function HomeBookmarks() {
  const { t } = useTranslation();
  const hasStopBookmarks = useStopBookmarksStore(
    (state) => state.ids.length > 0
  );
  const { navigate } = useNavigate();

  const onSearchSubmit = useCallback(
    (input: string) => {
      navigate(`stops/${input}`);
    },
    [navigate]
  );

  if (!hasStopBookmarks) {
    return (
      <section className="item-info-placeholder">
        <StopSearch onValidSubmit={onSearchSubmit} />
        <p>{t("home.headline")}</p>
        <p>{t("home.bookmarkReminder")}</p>
        <p>
          {t("home.orSee")}
          <Link
            style={{
              marginLeft: "1rem",
            }}
            to="/lines"
          >
            <Button>{t("home.allRoutes")}</Button>
          </Link>
        </p>
      </section>
    );
  }
  return <FavouriteEta />;
}
