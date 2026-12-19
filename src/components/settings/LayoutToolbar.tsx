import {
  Toolbar,
  ToolbarRadioButton,
  ToolbarRadioGroup,
} from "@fluentui/react-components";
import { ArrowSplit20Regular, Merge20Regular } from "@fluentui/react-icons";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useSettingsStore } from "../../store/index.js";
import style from "./LayoutToolbar.module.css";

export default function LayoutToolbar() {
  const { t } = useTranslation();

  const changeSettings = useSettingsStore((state) => state.changeSettings);
  const unifiedEtaValue = useSettingsStore(
    (state) => state.entities?.unifiedEta?.value === "true"
  );

  const handleUnifiedEtaChange = useCallback(
    (_, data) => {
      const value = data.checkedItems[0];
      changeSettings({
        id: "unifiedEta",
        name: "unifiedEta",
        value: (value === "true").toString(),
      });
    },
    [changeSettings]
  );
  return (
    <Toolbar
      className={style.toolbar}
      defaultCheckedValues={{
        listStyle: [unifiedEtaValue.toString()],
      }}
      onCheckedValueChange={handleUnifiedEtaChange}
    >
      <ToolbarRadioGroup>
        <ToolbarRadioButton
          aria-label={t("settings.singleList")}
          name="listStyle"
          value="true"
          icon={<Merge20Regular />}
        />
        <ToolbarRadioButton
          aria-label={t("settings.separateLines")}
          name="listStyle"
          value="false"
          icon={<ArrowSplit20Regular />}
        />
      </ToolbarRadioGroup>
    </Toolbar>
  );
}
