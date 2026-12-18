import { useEffect } from "react";
import { writeStorage } from "../utils/dateUtils";

// Mirror a UI preference onto <html data-*> (so CSS can react to it) and persist it.
export default function useHtmlPreference(attribute, value, storageKey) {
  useEffect(() => {
    document.documentElement.setAttribute(attribute, value);
    writeStorage(storageKey, value);
  }, [attribute, value, storageKey]);
}
