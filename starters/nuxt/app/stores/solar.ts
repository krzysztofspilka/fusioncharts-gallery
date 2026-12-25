import { SOLAR } from "~/utils/solar";

/** The one country both charts agree on. */
export const useSolarStore = defineStore("solar", () => {
  const country = ref("Spain");
  const at = computed(() => SOLAR.findIndex(({ name }) => name === country.value));

  return { country, at };
});
