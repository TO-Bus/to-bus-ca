import { Button, Input, Title1 } from "@fluentui/react-components";
import { ArrowRight12Filled } from "@fluentui/react-icons";
import { type SetStateAction, useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useStopBookmarksStore } from "../../store/index.js";
import style from "./StopSearch.module.css";

export default function StopSearch({
  compact,
  operator = "ttc",
  onValidSubmit,
}: {
  compact?: boolean;
  operator?: string;
  onValidSubmit: (arg0: string) => void;
}) {
  const { t } = useTranslation();

  const bookmarksSaved = useStopBookmarksStore((state) => state.ids.length > 0);

  const [stopInput, setStopInput] = useState("");
  const handleStopChange = useCallback(
    (e: { currentTarget: { value: SetStateAction<string> } }) => {
      setStopInput(e.currentTarget.value);
    },
    []
  );

  const classList = useMemo(() => {
    const list = [style["next-vehicle-container"]];

    if (bookmarksSaved || compact) {
      list.push(style.compact);
    }
    list.push(style[operator]);

    return list;
  }, [bookmarksSaved, compact, operator]);

  const handleSearchClick = useCallback(() => {
    if (stopInput !== "") {
      onValidSubmit(stopInput);
    }
  }, [stopInput, onValidSubmit]);

  return (
    <form className={classList.join(" ")}>
      <div className={style.title}>
        <Title1>{t("home.nextVehicle")}</Title1>
      </div>
      <Input
        className={style["center-input"]}
        size="large"
        appearance="underline"
        type="number"
        onChange={handleStopChange}
        value={stopInput}
        placeholder={t("stops.ariaLabel") ?? ""}
      />
      <div className={style["submit-button"]}>
        <Button
          type="submit"
          appearance="primary"
          icon={<ArrowRight12Filled />}
          onClick={handleSearchClick}
          className={style["subtle-search"]}
          disabled={stopInput.length < 1}
          title={t("buttons.search")}
        />
      </div>
    </form>
  );
}
