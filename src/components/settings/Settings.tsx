import {
  Button,
  Input,
  Radio,
  RadioGroup,
  Switch,
  Title1,
  Title2,
} from "@fluentui/react-components";
import {
  type FormEvent,
  type SetStateAction,
  useCallback,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useShallow } from "zustand/react/shallow";

import type { SettingsState } from "../../models/etaObjects.js";
import useNavigate from "../../routes/navigate.js";
import { useSettingsStore } from "../../store/index.js";
import { fluentStyles } from "../../styles/fluent.js";
import RawDisplay from "../rawDisplay/RawDisplay.js";
import style from "./Settings.module.css";

export function Settings() {
  const settings: SettingsState = useSettingsStore(
    useShallow((state) => ({ ids: state.ids, entities: state.entities }))
  );

  const devModeValue = settings.entities?.devMode;
  const [devMode, setDevMode] = useState(
    typeof devModeValue !== "undefined" ? devModeValue.value === "true" : false
  );
  const unifiedEtaValue = settings.entities?.unifiedEta;
  const [unifiedEta, setUnifiedEta] = useState(
    typeof unifiedEtaValue !== "undefined"
      ? unifiedEtaValue.value !== "false"
      : true
  );
  const unifiedRouteStopsValue = settings.entities?.unifiedRouteStops;
  const [unifiedRouteStops, setUnifiedRouteStops] = useState(
    typeof unifiedRouteStopsValue !== "undefined"
      ? unifiedRouteStopsValue.value !== "false"
      : true
  );
  const etasOnBookmarksValue = settings.entities?.etasOnBookmarks;
  const [etasOnBookmarks, setEtasOnBookmarks] = useState(
    typeof etasOnBookmarksValue !== "undefined"
      ? etasOnBookmarksValue.value
      : "1"
  );
  const { t, i18n } = useTranslation();
  const fluentStyle = fluentStyles();
  const changeSettings = useSettingsStore((state) => state.changeSettings);

  const handleLangChange = useCallback(
    (_: FormEvent<HTMLDivElement>, data: { value?: string }) => {
      i18n.changeLanguage(data.value);
    },
    []
  );

  const handleUnifiedEtaChange = useCallback(
    (_: FormEvent<HTMLDivElement>, data: { value?: string }) => {
      setUnifiedEta(data.value === "true");
      changeSettings({
        id: "unifiedEta",
        name: "unifiedEta",
        value: (data.value === "true").toString(),
      });
    },
    [changeSettings, setUnifiedEta]
  );

  const handleUnifiedRouteStopsChange = useCallback(
    (event: { currentTarget: { checked: boolean } }) => {
      const value = event.currentTarget.checked;
      setUnifiedRouteStops(value);
      changeSettings({
        id: "unifiedRouteStops",
        name: "unifiedRouteStops",
        value: value.toString(),
      });
    },
    [changeSettings]
  );

  const handleEtasOnBookmark = useCallback(
    (_: FormEvent<HTMLDivElement>, data: { value?: string }) => {
      setEtasOnBookmarks(data.value ?? "1");
      changeSettings({
        id: "etasOnBookmarks",
        name: "etasOnBookmarks",
        value: data.value ?? "1",
      });
    },
    [changeSettings, setEtasOnBookmarks]
  );

  const devModeChange = useCallback(
    (ev: {
      currentTarget: { checked: boolean | ((prevState: boolean) => boolean) };
    }) => {
      const valueString = ev.currentTarget.checked.toString();
      setDevMode(ev.currentTarget.checked);
      changeSettings({
        id: "devMode",
        name: "devMode",
        value: valueString,
      });
    },
    [changeSettings, setDevMode]
  );

  // Temp. search box
  const { navigate } = useNavigate();
  const [stopInput, setStopInput] = useState("");
  const handleStopChange = useCallback(
    (e: { currentTarget: { value: SetStateAction<string> } }) => {
      setStopInput(e.currentTarget.value);
    },
    []
  );
  const handleSearchClick = useCallback(() => {
    if (stopInput !== "") {
      if (stopInput === "yrt") {
        navigate("../yrt");
      } else {
        navigate(`../yrt/stops/${stopInput}`);
      }
    }
  }, [stopInput]);

  return (
    <main className={style["settings-page"]}>
      <Title1>{t("nav.label.settings")}</Title1>
      <Title2>{t("buttons.languageChange")}</Title2>
      <RadioGroup
        defaultValue={i18n.language}
        aria-labelledby={t("buttons.languageChange") ?? "Language selection"}
        onChange={handleLangChange}
      >
        <Radio value="en" label={t("lang.en")} />
        <Radio value="fr" label={t("lang.fr")} />
        <Radio value="zh" label={t("lang.zh")} />
      </RadioGroup>
      <Switch
        checked={devMode}
        onChange={devModeChange}
        label={t("settings.devMode")}
      />
      <Link to="/about" title={t("nav.label.about") ?? "About"}>
        <Button className={fluentStyle.navButtonLink}>
          {t("nav.label.about")}
        </Button>
      </Link>
      <Title2>{t("settings.etaLists")}</Title2>
      <RadioGroup
        defaultValue={unifiedEta.toString()}
        aria-labelledby={"Unifed ETA mode"}
        onChange={handleUnifiedEtaChange}
      >
        <Radio value="false" label={t("settings.separateLines")} />
        <Radio value="true" label={t("settings.singleList")} />
      </RadioGroup>
      <Title2>{t("settings.routeStops")}</Title2>
      <Switch
        checked={unifiedRouteStops}
        onChange={handleUnifiedRouteStopsChange}
        label={t("settings.unifiedRouteStops")}
      />
      <Title2 id="eta-numbers">Number of ETAs on bookmarks (BETA)</Title2>
      <RadioGroup
        defaultValue={etasOnBookmarks.toString()}
        aria-labelledby={"eta-numbers"}
        onChange={handleEtasOnBookmark}
      >
        <Radio value="1" label="1" />
        <Radio value="3" label="3" />
      </RadioGroup>
      <form className={style["search-block"]}>
        <Input
          value={stopInput}
          className={style["flex-grow"]}
          onChange={handleStopChange}
        />
        <Button type="submit" onClick={handleSearchClick}>
          ???
        </Button>
      </form>
      <RawDisplay data={settings} />
    </main>
  );
}
