import { create } from "zustand";

interface Filter {
  country: string;
  year: number;
  pickCountry: (country: string) => void;
  pickYear: (year: number) => void;
}

export const useFilter = create<Filter>()((set) => ({
  country: "Spain",
  year: 2024,
  pickCountry: (country) => set({ country }),
  pickYear: (year) => set({ year }),
}));
