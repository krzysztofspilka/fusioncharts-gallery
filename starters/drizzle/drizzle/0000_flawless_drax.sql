CREATE TABLE `countries` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `countries_name_unique` ON `countries` (`name`);--> statement-breakpoint
CREATE TABLE `output` (
	`id` integer PRIMARY KEY NOT NULL,
	`country_id` integer NOT NULL,
	`year` integer NOT NULL,
	`twh` real NOT NULL,
	FOREIGN KEY (`country_id`) REFERENCES `countries`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `output_country` ON `output` (`country_id`,`year`);