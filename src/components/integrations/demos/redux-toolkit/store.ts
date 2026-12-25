import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";

const filter = createSlice({
  name: "filter",
  initialState: { country: "Spain", year: 2024 },
  reducers: {
    countryPicked: (state, { payload }: PayloadAction<string>) => {
      state.country = payload;
    },
    yearPicked: (state, { payload }: PayloadAction<number>) => {
      state.year = payload;
    },
  },
});

export const { countryPicked, yearPicked } = filter.actions;
export const store = configureStore({ reducer: { filter: filter.reducer } });

export const useAppDispatch = useDispatch.withTypes<typeof store.dispatch>();
export const useAppSelector = useSelector.withTypes<ReturnType<typeof store.getState>>();
