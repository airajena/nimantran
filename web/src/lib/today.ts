import { useSyncExternalStore } from "react";
import { isoDay } from "./dates";
const never = () => () => {};
/** Today's date in India. Empty in the page the server sends, so a cached page never shows an old one. */
export const useToday = () => useSyncExternalStore(never, () => isoDay(new Date()), () => "");
