import axios from "axios";
import { dataUrl } from "../data/url";

export interface CountryData {
  name: string;
  years: number[];
  /** Solar electricity made each year, in terawatt-hours. */
  twh: number[];
}

/** One client for every chart's data. The address, the time limit and the headers are set here and nowhere else. */
const api = axios.create({ baseURL: dataUrl("solar"), timeout: 10_000, headers: { Accept: "application/json" } });

// Every request that fails ends here, so the charts get one plain sentence to show.
api.interceptors.response.use(undefined, (error) => {
  if (axios.isCancel(error)) return Promise.reject(error);
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  return Promise.reject(new Error(status === 404 ? "There is no data for this country" : "The data did not load. Try again."));
});

export const getCountry = async (country: string, signal: AbortSignal) => (await api.get<CountryData>(`/${country}.json`, { signal })).data;
