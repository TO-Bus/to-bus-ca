import { useCallback } from "react";

import { useStopBookmarksStore, useSubwayDbStore } from "../../store/index.js";
import { EtaCard } from "../etaCard/EtaCard.js";

export function BookmarkCard(props: { id: number }) {
  const id = props.id;
  const item = useStopBookmarksStore((state) => state.entities?.[id]);
  const removeStopBookmark = useStopBookmarksStore(
    (state) => state.removeStopBookmark
  );
  const subwayStopName = useSubwayDbStore((state) =>
    item?.type === "ttc-subway" && id
      ? state.entities?.[id]?.stop?.name
      : undefined
  );

  const checkBookmarkStatus = useCallback(() => {
    removeStopBookmark(props.id);
  }, [props.id, removeStopBookmark]);

  if (!item) {
    return null;
  }

  const name = subwayStopName ?? item.name;
  return (
    <EtaCard
      direction={item.direction}
      enabled={item.enabled}
      id={id.toString()}
      etas={[]}
      lines={item.lines}
      name={name}
      editable
      onDelete={checkBookmarkStatus}
      stopUrl={
        item.type === "ttc-subway"
          ? `/ttc/lines/${item.lines[0]}/${item.stopId}`
          : `/stops/${item.stopId}`
      }
    />
  );
}
