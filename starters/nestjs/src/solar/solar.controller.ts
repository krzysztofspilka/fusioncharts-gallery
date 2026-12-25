import { Controller, Get, ParseIntPipe, Query } from "@nestjs/common";
import { SolarService, type Ranking } from "./solar.service.js";

@Controller("solar")
export class SolarController {
  constructor(private readonly solar: SolarService) {}

  /** GET /api/solar?year=2024. The pipe turns the text into a number, or answers with a clear error. */
  @Get()
  ranking(@Query("year", ParseIntPipe) year: number): Ranking {
    return this.solar.ranking(year);
  }
}
