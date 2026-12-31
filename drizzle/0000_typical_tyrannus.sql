CREATE TABLE `hearts` (
	`wish` text NOT NULL,
	`voter` text NOT NULL,
	PRIMARY KEY(`wish`, `voter`),
	FOREIGN KEY (`wish`) REFERENCES `wishes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `plan` (
	`id` integer PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`days` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `wishes` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`nick` text NOT NULL,
	`title` text NOT NULL,
	`day` integer NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `author_date` ON `wishes` (`owner`,`created`);