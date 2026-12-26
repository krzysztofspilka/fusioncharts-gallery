import { useSyncExternalStore } from "react";

const phone = matchMedia("(max-width: 40rem)");
const listen = (changed: () => void) => {
  phone.addEventListener("change", changed);
  return () => phone.removeEventListener("change", changed);
};

/** Whether the page is as narrow as a phone, where numbers inside a chart have no room. */
export const usePhone = () => useSyncExternalStore(listen, () => phone.matches);
