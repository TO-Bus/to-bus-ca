import { Button, Text } from "@fluentui/react-components";
import { useCallback } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useShallow } from "zustand/react/shallow";

import type { StopBookmarksState } from "../../models/etaObjects.js";
import { useStopBookmarksStore } from "../../store/index.js";
import RawDisplay from "../rawDisplay/RawDisplay.js";
import { BookmarkCard } from "./BookmarkCard.js";

export default function Bookmark() {
  const stopBookmarks: StopBookmarksState = useStopBookmarksStore(
    useShallow((state) => ({ ids: state.ids, entities: state.entities }))
  );
  const clearStopBookmarks = useStopBookmarksStore(
    (state) => state.clearStopBookmarks
  );
  const { t } = useTranslation();
  const bookmarks = stopBookmarks.ids.map((item: number) => {
    return <BookmarkCard key={item} id={item} />;
  });

  let fetchUrl = "";

  for (const id of stopBookmarks.ids) {
    const bookmark = stopBookmarks.entities?.[id];
    if (!bookmark) {
      continue;
    }
    const ttcStop = bookmark.ttcId;

    for (const line of bookmark.lines) {
      fetchUrl = fetchUrl.concat(`&stops=${Number.parseInt(line)}|${ttcStop}`);
    }
  }

  const clearAllBookmarks = useCallback(() => {
    clearStopBookmarks();
  }, [clearStopBookmarks]);

  return (
    <article className="bookmark-container">
      {stopBookmarks.ids.length === 0 ? (
        <section className="item-info-placeholder">
          <Trans>{t("home.headline")}</Trans>
          <Text>{t("home.bookmarkReminder")}</Text>
        </section>
      ) : null}
      <ul>{bookmarks}</ul>
      {stopBookmarks.ids.length > 0 ? (
        <Button className="bookmark-clear-button" onClick={clearAllBookmarks}>
          {t("buttons.clear")}
        </Button>
      ) : null}

      <RawDisplay data={stopBookmarks} />
    </article>
  );
}

export function BookmarkPage() {
  return (
    <main>
      <Bookmark />
    </main>
  );
}
