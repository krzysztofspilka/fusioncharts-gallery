import { join } from "node:path";
import { Module } from "@nestjs/common";
import { ServeStaticModule } from "@nestjs/serve-static";
import { SolarModule } from "./solar/solar.module.js";

@Module({
  // One app serves the numbers and the page that draws them.
  imports: [SolarModule, ServeStaticModule.forRoot({ rootPath: join(import.meta.dirname, "../web/dist") })],
})
export class AppModule {}
