import { Provider } from "react-redux";
import { Chart } from "../chart/Chart";
import { compareCountries, countryHistory, countryShares, yearlyGains } from "../data/sources";
import { SOLAR, YEARS } from "../data/solar";
import { Tile, Tiles } from "../ui/Tiles";
import { countryPicked, store, useAppDispatch, useAppSelector, yearPicked } from "./store";

export function ReduxCrossFilter() {
  return (
    <Provider store={store}>
      <Tiles>
        <Countries />
        <History />
        <Shares />
        <Gains />
      </Tiles>
    </Provider>
  );
}

function Countries() {
  const { country, year } = useAppSelector((state) => state.filter);
  const dispatch = useAppDispatch();
  return (
    <Tile title={`Every country, ${year}`} hint="Click a bar to pick a country">
      <Chart type="bar2d" source={compareCountries(year, country)} height={260} label={`Solar electricity by country in ${year}`} onSelect={({ index }) => dispatch(countryPicked(SOLAR[index].name))} />
    </Tile>
  );
}

function History() {
  const { country, year } = useAppSelector((state) => state.filter);
  const dispatch = useAppDispatch();
  return (
    <Tile title={`${country}, year by year`} hint="Click a column to pick a year">
      <Chart type="column2d" source={countryHistory(country, year)} height={260} label={`Solar electricity in ${country} by year`} onSelect={({ index }) => dispatch(yearPicked(YEARS[index]))} />
    </Tile>
  );
}

function Shares() {
  const { country, year } = useAppSelector((state) => state.filter);
  const dispatch = useAppDispatch();
  return (
    <Tile title={`Share of the eight, ${year}`} hint="Click a slice to pick a country">
      <Chart type="doughnut2d" source={countryShares(year, country)} height={260} label={`Each country's share in ${year}`} onSelect={({ index }) => dispatch(countryPicked(SOLAR[index].name))} />
    </Tile>
  );
}

function Gains() {
  const country = useAppSelector((state) => state.filter.country);
  return (
    <Tile title={`What each year added in ${country}`} hint="In terawatt-hours">
      <Chart type="column2d" source={yearlyGains(country)} height={260} label={`Solar electricity added each year in ${country}`} />
    </Tile>
  );
}
