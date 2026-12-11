CREATE TABLE `dining_tables` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`label` text NOT NULL,
	`seats` integer NOT NULL,
	`min_seats` integer NOT NULL,
	`shape` text NOT NULL,
	`zone` text NOT NULL,
	`x` real NOT NULL,
	`y` real NOT NULL,
	`w` real NOT NULL,
	`h` real NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dining_tables_label_unique` ON `dining_tables` (`label`);--> statement-breakpoint
CREATE TABLE `reservations` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`guest_name` text NOT NULL,
	`phone` text NOT NULL,
	`party_size` integer NOT NULL,
	`date` text NOT NULL,
	`start_min` integer NOT NULL,
	`duration_min` integer NOT NULL,
	`table_id` integer NOT NULL,
	`status` text DEFAULT 'booked' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`table_id`) REFERENCES `dining_tables`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reservations_code_unique` ON `reservations` (`code`);--> statement-breakpoint
CREATE INDEX `reservations_date_table_idx` ON `reservations` (`date`,`table_id`);--> statement-breakpoint
CREATE INDEX `reservations_date_status_idx` ON `reservations` (`date`,`status`);--> statement-breakpoint
CREATE TABLE `seatings` (
	`id` text PRIMARY KEY NOT NULL,
	`table_id` integer NOT NULL,
	`party_size` integer NOT NULL,
	`guest_name` text NOT NULL,
	`source` text NOT NULL,
	`reservation_id` text,
	`seated_at` integer NOT NULL,
	`expected_min` integer NOT NULL,
	`left_at` integer,
	`cleared_at` integer,
	FOREIGN KEY (`table_id`) REFERENCES `dining_tables`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reservation_id`) REFERENCES `reservations`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `seatings_table_cleared_idx` ON `seatings` (`table_id`,`cleared_at`);--> statement-breakpoint
CREATE TABLE `waitlist` (
	`id` text PRIMARY KEY NOT NULL,
	`guest_name` text NOT NULL,
	`phone` text NOT NULL,
	`party_size` integer NOT NULL,
	`joined_at` integer NOT NULL,
	`quoted_min` integer,
	`status` text DEFAULT 'waiting' NOT NULL
);
