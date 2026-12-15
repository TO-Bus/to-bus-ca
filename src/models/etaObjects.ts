import type { EtaBus } from "./etaJson.js";
import type { RouteBranchStops } from "./ttc.js";

export interface LineStopElement {
  id: number;
  name: string;
  latlong: number[];
  stopId: number;
  key: number;
}

export interface EtaBusWithID extends EtaBus {
  id: string;
}

export interface LineStopEta {
  line: string | string[];
  stopName: string;
  routeName?: string;
  etas?: EtaBusWithID[];
  stopTag: number;
  type?: string;
  direction?: string;
  directions?: { direction: string; line: string }[];
}

export interface LineStop {
  id: number;
  name: string;
  latlong: number[];
  stopId: number;
}

export interface SubwayDbStop {
  id: number;
  stop: RouteBranchStops;
}

export interface SubwayDbState {
  ids: number[];
  entities: Record<number, SubwayDbStop>;
}

export interface StopBookmark {
  stopId: number;
  name: string;
  ttcId: number;
  lines: string[];
  enabled?: string[];
  type?: string;
  direction?: string;
  directions?: { direction: string; line: string }[];
}

export interface StopBookmarksState {
  ids: number[];
  entities: Record<number, StopBookmark>;
}

export interface SettingsItem {
  id: string;
  name: string;
  value: string;
}

export interface SettingsState {
  ids: string[];
  entities: Record<string, SettingsItem>;
}

export interface stopBookmarkWithEta extends StopBookmark {
  etas: EtaBusWithID[];
}
