import { ToggleButton } from "@fluentui/react-components";
import {
  BookmarkAdd24Regular,
  BookmarkOff24Filled,
} from "@fluentui/react-icons";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import type { StopBookmark } from "../../models/etaObjects.js";
import { useStopBookmarksStore } from "../../store/index.js";

export function BookmarkButton(props: StopBookmark) {
  const { t } = useTranslation();
  const isBookmarked = useStopBookmarksStore((state) =>
    state.ids.includes(props.stopId)
  );
  const addStopBookmark = useStopBookmarksStore(
    (state) => state.addStopBookmark
  );
  const removeStopBookmark = useStopBookmarksStore(
    (state) => state.removeStopBookmark
  );

  const checkBookmarkStatus = useCallback(() => {
    if (isBookmarked) {
      removeStopBookmark(props.stopId);
    } else {
      addStopBookmark(props);
    }
  }, [addStopBookmark, isBookmarked, props, removeStopBookmark]);

  return (
    <ToggleButton
      title={
        isBookmarked
          ? (t("buttons.bookmarkDelete") ?? "Remove bookmark")
          : (t("buttons.bookmarkAdd") ?? "Add to bookmark")
      }
      checked={isBookmarked}
      icon={isBookmarked ? <BookmarkOff24Filled /> : <BookmarkAdd24Regular />}
      onClick={checkBookmarkStatus}
    />
  );
}
