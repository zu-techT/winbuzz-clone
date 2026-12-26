-- WinBuzz Admin Panel — MySQL / MariaDB schema + data dump
-- Generated: 2026-12-26T14:08:00.279Z
-- Import:    mysql -u root -p < winbuzz_admin.mysql.sql
-- Compatible with MySQL 8.x / MariaDB 10.4+ (InnoDB, utf8mb4)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';
SET time_zone = '+00:00';

CREATE DATABASE IF NOT EXISTS `winbuzz_admin` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `winbuzz_admin`;

DROP TABLE IF EXISTS `market_odds`;
CREATE TABLE `market_odds` (
  `event_id` BIGINT UNSIGNED NOT NULL,
  `bucket` VARCHAR(64) NOT NULL,
  `runner_key` VARCHAR(191) NOT NULL,
  `back_odds` DECIMAL(8,2) DEFAULT NULL,
  `lay_odds` DECIMAL(8,2) DEFAULT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`event_id`,`bucket`,`runner_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `event_settings`;
CREATE TABLE `event_settings` (
  `event_id` BIGINT UNSIGNED NOT NULL,
  `inplay` TINYINT(1) DEFAULT NULL,
  `bet_allow` TINYINT(1) DEFAULT NULL,
  `bm_active` TINYINT(1) DEFAULT NULL,
  `fancy_active` TINYINT(1) DEFAULT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`event_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `favorites`;
CREATE TABLE `favorites` (
  `event_id` BIGINT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`event_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `meta`;
CREATE TABLE `meta` (
  `meta_key` VARCHAR(100) NOT NULL,
  `meta_value` LONGTEXT NOT NULL,
  PRIMARY KEY (`meta_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `settings`;
CREATE TABLE `settings` (
  `setting_key` VARCHAR(100) NOT NULL,
  `setting_value` JSON NOT NULL,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `notices`;
CREATE TABLE `notices` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `text` TEXT NOT NULL,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `casino_results`;
CREATE TABLE `casino_results` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `game_id` BIGINT UNSIGNED NOT NULL,
  `game` VARCHAR(100) NOT NULL,
  `result` VARCHAR(100) NOT NULL,
  `round_id` VARCHAR(40) NOT NULL DEFAULT '',
  `declared_by` VARCHAR(50) NOT NULL DEFAULT 'admin',
  `declared_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `casino_results_game_id_index` (`game_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `casino_games`;
CREATE TABLE `casino_games` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `provider` VARCHAR(100) NOT NULL DEFAULT '',
  `min_bet` DECIMAL(14,2) NOT NULL DEFAULT 10.00,
  `max_bet` DECIMAL(14,2) NOT NULL DEFAULT 5000.00,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `transactions`;
CREATE TABLE `transactions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `type` VARCHAR(20) NOT NULL DEFAULT 'deposit',
  `amount` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `method` VARCHAR(50) NOT NULL DEFAULT 'UPI',
  `ref` VARCHAR(120) NOT NULL DEFAULT '',
  `note` VARCHAR(255) NOT NULL DEFAULT '',
  `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
  `created_at` DATETIME NOT NULL,
  `processed_at` DATETIME DEFAULT NULL,
  `processed_by` VARCHAR(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `transactions_user_id_index` (`user_id`),
  KEY `transactions_status_index` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `ledger_entries`;
CREATE TABLE `ledger_entries` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `type` VARCHAR(30) NOT NULL DEFAULT 'adjustment',
  `description` VARCHAR(500) NOT NULL DEFAULT '',
  `credit` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `debit` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `ref` VARCHAR(120) DEFAULT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `ledger_entries_user_id_created_at_index` (`user_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `bets`;
CREATE TABLE `bets` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `event_id` BIGINT UNSIGNED NOT NULL,
  `event_name` VARCHAR(255) NOT NULL DEFAULT '',
  `competition` VARCHAR(255) NOT NULL DEFAULT '',
  `sport_id` INT NOT NULL DEFAULT 4,
  `market` VARCHAR(30) NOT NULL DEFAULT 'Match Odds',
  `fancy_id` VARCHAR(64) DEFAULT NULL,
  `fancy_name` VARCHAR(255) DEFAULT NULL,
  `runner` VARCHAR(255) NOT NULL DEFAULT '',
  `type` VARCHAR(10) NOT NULL DEFAULT 'back',
  `odds` DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  `stake` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `exposure` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `pl` DECIMAL(14,2) DEFAULT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'matched',
  `created_at` DATETIME NOT NULL,
  `settled_at` DATETIME DEFAULT NULL,
  `deleted_at` DATETIME DEFAULT NULL,
  `deleted_by` VARCHAR(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `bets_user_id_index` (`user_id`),
  KEY `bets_event_id_index` (`event_id`),
  KEY `bets_status_index` (`status`),
  KEY `bets_event_id_fancy_id_index` (`event_id`,`fancy_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `events`;
CREATE TABLE `events` (
  `id` BIGINT UNSIGNED NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `competition` VARCHAR(255) NOT NULL DEFAULT '',
  `sport_id` INT NOT NULL DEFAULT 4,
  `sport_name` VARCHAR(50) NOT NULL DEFAULT '',
  `open_date` DATETIME DEFAULT NULL,
  `inplay` TINYINT(1) NOT NULL DEFAULT 0,
  `bet_allow` TINYINT(1) NOT NULL DEFAULT 1,
  `bm_active` TINYINT(1) NOT NULL DEFAULT 1,
  `fancy_active` TINYINT(1) NOT NULL DEFAULT 0,
  `source` VARCHAR(20) NOT NULL DEFAULT 'local',
  `created_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `role` VARCHAR(20) NOT NULL DEFAULT 'client',
  `parent_id` BIGINT UNSIGNED DEFAULT NULL,
  `phone` VARCHAR(30) NOT NULL DEFAULT '',
  `city` VARCHAR(80) NOT NULL DEFAULT '',
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `credit_ref` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `balance` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `exposure` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `created_at` DATETIME NOT NULL,
  `min_bet` DECIMAL(14,2) NOT NULL DEFAULT 100.00,
  `max_bet` DECIMAL(14,2) NOT NULL DEFAULT 50000.00,
  `max_profit` DECIMAL(14,2) NOT NULL DEFAULT 100000.00,
  `match_odds_max` DECIMAL(14,2) NOT NULL DEFAULT 50000.00,
  `bookmaker_max` DECIMAL(14,2) NOT NULL DEFAULT 25000.00,
  `fancy_max` DECIMAL(14,2) NOT NULL DEFAULT 25000.00,
  `share_match_odds` DECIMAL(5,2) NOT NULL DEFAULT 20.00,
  `share_bookmaker` DECIMAL(5,2) NOT NULL DEFAULT 30.00,
  `share_fancy` DECIMAL(5,2) NOT NULL DEFAULT 30.00,
  `share_casino` DECIMAL(5,2) NOT NULL DEFAULT 20.00,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_username_unique` (`username`),
  KEY `users_parent_id_index` (`parent_id`),
  KEY `users_role_index` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `users` (`id`, `username`, `password`, `name`, `role`, `parent_id`, `phone`, `city`, `status`, `credit_ref`, `balance`, `exposure`, `created_at`, `min_bet`, `max_bet`, `max_profit`, `match_odds_max`, `bookmaker_max`, `fancy_max`, `share_match_odds`, `share_bookmaker`, `share_fancy`, `share_casino`) VALUES
  (1, 'admin', 'admin123', 'Admin', 'super', NULL, '9000000001', 'New Delhi', 'active', 0, 500000, 0, '2026-08-28 14:08:00', 100, 500000, 2000000, 500000, 500000, 200000, 100, 100, 100, 100),
  (2, 'rohit99', 'demo123', 'Rohit Sharma', 'master', 1, '9810012345', 'Mumbai', 'active', 1000000, 125000, 0, '2026-10-12 14:08:00', 100, 200000, 500000, 200000, 200000, 100000, 20, 30, 30, 20),
  (3, 'kiran77', 'demo123', 'Kiran Patel', 'master', 1, '9825012346', 'Ahmedabad', 'active', 800000, 84000, 0, '2026-10-27 14:08:00', 100, 200000, 500000, 200000, 200000, 100000, 25, 25, 30, 20),
  (4, 'vikas01', 'demo123', 'Vikas Kumar', 'client', 2, '9871100111', 'Jaipur', 'active', 25000, 143036.14, 0, '2026-11-16 14:08:00', 100, 50000, 100000, 50000, 25000, 25000, 20, 30, 30, 20),
  (5, 'rahul23', 'demo123', 'Rahul Verma', 'client', 2, '9871100222', 'Lucknow', 'active', 15000, 50076.91, 0, '2026-11-21 14:08:00', 100, 25000, 50000, 25000, 15000, 15000, 20, 30, 30, 20),
  (6, 'suresh88', 'demo123', 'Suresh Yadav', 'client', 2, '9871100333', 'Indore', 'active', 30000, 142947.67, 0, '2026-11-26 14:08:00', 100, 50000, 100000, 50000, 30000, 30000, 20, 30, 30, 20),
  (7, 'deepak7', 'demo123', 'Deepak Singh', 'client', 3, '9871100444', 'Surat', 'active', 20000, 92313.22, 0, '2026-11-28 14:08:00', 100, 30000, 60000, 30000, 20000, 20000, 25, 25, 30, 20),
  (8, 'pooja12', 'demo123', 'Pooja Sharma', 'client', 3, '9871100555', 'Pune', 'active', 35000, 66819.22, 0, '2026-12-01 14:08:00', 100, 50000, 100000, 50000, 35000, 30000, 25, 25, 30, 20),
  (9, 'amit45', 'demo123', 'Amit Gupta', 'client', 3, '9871100666', 'Kanpur', 'active', 10000, 41596.95, 0, '2026-12-06 14:08:00', 100, 15000, 30000, 15000, 10000, 10000, 25, 25, 30, 20),
  (10, 'sandeep01', 'demo123', 'Sandeep Rao', 'master', 1, '9820012347', 'Hyderabad', 'active', 500000, 45000, 0, '2026-12-11 14:08:00', 100, 100000, 300000, 100000, 100000, 50000, 20, 20, 25, 20);

ALTER TABLE `users` AUTO_INCREMENT = 11;

INSERT INTO `events` (`id`, `name`, `competition`, `sport_id`, `sport_name`, `open_date`, `inplay`, `bet_allow`, `bm_active`, `fancy_active`, `source`, `created_at`) VALUES
  (900001, 'India v Sri Lanka', 'International Twenty20 Match', 4, 'Cricket', '2026-12-26 13:08:00', 1, 1, 1, 1, 'local', '2026-12-26 13:08:00'),
  (900002, 'Australia v England', 'The Ashes 2026', 4, 'Cricket', '2026-12-26 18:08:00', 0, 1, 1, 1, 'local', '2026-12-26 18:08:00'),
  (900003, 'Man Utd v Nottm Forest', 'English Premier League', 1, 'Football', '2026-12-26 16:08:00', 1, 1, 1, 0, 'local', '2026-12-26 16:08:00'),
  (900004, 'Real Madrid v Barcelona', 'La Liga', 1, 'Football', '2026-12-27 16:08:00', 0, 1, 1, 0, 'local', '2026-12-27 16:08:00'),
  (900005, 'Daniil Medvedev v Lorenzo Musetti', '6 Kings Slam Exhibition', 2, 'Tennis', '2026-12-26 22:08:00', 0, 1, 1, 0, 'local', '2026-12-26 22:08:00'),
  (900006, 'Mumbai Indians v Chennai Super Kings', 'Indian Premier League', 4, 'Cricket', '2026-12-27 20:08:00', 0, 1, 1, 1, 'local', '2026-12-27 20:08:00');


INSERT INTO `bets` (`id`, `user_id`, `event_id`, `event_name`, `competition`, `sport_id`, `market`, `fancy_id`, `fancy_name`, `runner`, `type`, `odds`, `stake`, `exposure`, `pl`, `status`, `created_at`, `settled_at`, `deleted_at`, `deleted_by`) VALUES
  (5017, 5, 900002, 'Australia v England', 'The Ashes 2026', 4, 'Fancy', 'f5', 'Fall of 1st Wicket ENG', 'Yes', 'back', 1.82, 1500, 0, 376.93, 'settled', '2026-12-24 18:17:08', '2026-12-25 07:08:35', NULL, NULL),
  (5026, 6, 900006, 'Mumbai Indians v Chennai Super Kings', 'Indian Premier League', 4, 'Bookmaker', NULL, NULL, 'Chennai Super Kings', 'lay', 1.83, 100, 83, NULL, 'matched', '2026-12-24 17:50:28', NULL, NULL, NULL),
  (5043, 8, 36464112, 'Sydney Sixers v Brisbane Heat', 'Twenty20 Big Bash', 4, 'Bookmaker', NULL, NULL, 'Brisbane Heat', 'back', 1.92, 1500, 0, NULL, 'unmatched', '2026-12-24 16:36:37', NULL, NULL, NULL),
  (5038, 8, 900004, 'Real Madrid v Barcelona', 'La Liga', 1, 'Match Odds', NULL, NULL, 'Barcelona', 'back', 2.6, 10000, 0, -11121.47, 'settled', '2026-12-24 16:34:06', '2026-12-25 01:39:34', NULL, NULL),
  (5013, 5, 900002, 'Australia v England', 'The Ashes 2026', 4, 'Match Odds', NULL, NULL, 'England', 'lay', 1.96, 1000, 0, -837.45, 'settled', '2026-12-24 14:44:13', '2026-12-24 19:06:55', NULL, NULL),
  (5028, 7, 900005, 'Daniil Medvedev v Lorenzo Musetti', '6 Kings Slam Exhibition', 2, 'Match Odds', NULL, NULL, 'Daniil Medvedev', 'lay', 2.12, 100, 112, NULL, 'matched', '2026-12-24 12:14:18', NULL, NULL, NULL),
  (5045, 9, 900006, 'Mumbai Indians v Chennai Super Kings', 'Indian Premier League', 4, 'Match Odds', NULL, NULL, 'Chennai Super Kings', 'back', 2.28, 1000, 1000, NULL, 'matched', '2026-12-24 12:07:02', NULL, NULL, NULL),
  (5021, 6, 900004, 'Real Madrid v Barcelona', 'La Liga', 1, 'Bookmaker', NULL, NULL, 'Barcelona', 'lay', 2.1, 100, 0, -78.37, 'settled', '2026-12-24 12:04:21', '2026-12-24 22:24:06', NULL, NULL),
  (5029, 7, 900002, 'Australia v England', 'The Ashes 2026', 4, 'Match Odds', NULL, NULL, 'Australia', 'lay', 2.12, 2500, 0, -1264.48, 'settled', '2026-12-24 11:16:43', '2026-12-24 21:41:06', NULL, NULL),
  (5033, 7, 900006, 'Mumbai Indians v Chennai Super Kings', 'Indian Premier League', 4, 'Match Odds', NULL, NULL, 'Chennai Super Kings', 'back', 2.44, 500, 0, -601.83, 'settled', '2026-12-24 10:57:23', '2026-12-24 17:15:01', NULL, NULL),
  (5006, 4, 900001, 'India v Sri Lanka', 'International Twenty20 Match', 4, 'Match Odds', NULL, NULL, 'Sri Lanka', 'lay', 2.12, 10000, 0, 3521.24, 'settled', '2026-12-24 08:06:43', '2026-12-24 20:18:12', NULL, NULL),
  (5034, 7, 900001, 'India v Sri Lanka', 'International Twenty20 Match', 4, 'Fancy', 'f1', '6 Over Runs IND', 'Yes', 'lay', 2.17, 1000, 1170, NULL, 'matched', '2026-12-24 08:05:54', NULL, NULL, NULL),
  (5053, 9, 900001, 'India v Sri Lanka', 'International Twenty20 Match', 4, 'Fancy', 'f1', '6 Over Runs IND', 'No', 'lay', 1.76, 2000, 1520, NULL, 'matched', '2026-12-24 07:38:10', NULL, NULL, NULL),
  (5009, 4, 900006, 'Mumbai Indians v Chennai Super Kings', 'Indian Premier League', 4, 'Match Odds', NULL, NULL, 'Chennai Super Kings', 'lay', 1.94, 5000, 4700, NULL, 'matched', '2026-12-24 07:22:53', NULL, NULL, NULL),
  (5007, 4, 900005, 'Daniil Medvedev v Lorenzo Musetti', '6 Kings Slam Exhibition', 2, 'Bookmaker', NULL, NULL, 'Lorenzo Musetti', 'lay', 1.73, 2000, 0, 1370.55, 'settled', '2026-12-24 05:40:51', '2026-12-24 20:26:48', NULL, NULL),
  (5018, 5, 900001, 'India v Sri Lanka', 'International Twenty20 Match', 4, 'Fancy', 'f1', '6 Over Runs IND', 'Yes', 'back', 1.82, 5000, 5000, NULL, 'matched', '2026-12-24 04:50:06', NULL, NULL, NULL),
  (5023, 6, 900006, 'Mumbai Indians v Chennai Super Kings', 'Indian Premier League', 4, 'Match Odds', NULL, NULL, 'Chennai Super Kings', 'back', 2.48, 500, 500, NULL, 'matched', '2026-12-24 04:36:24', NULL, NULL, NULL),
  (5036, 8, 36464112, 'Sydney Sixers v Brisbane Heat', 'Twenty20 Big Bash', 4, 'Bookmaker', NULL, NULL, 'Brisbane Heat', 'lay', 1.82, 100, 0, 20.54, 'settled', '2026-12-24 04:12:39', '2026-12-24 08:20:14', NULL, NULL),
  (5041, 8, 36464112, 'Sydney Sixers v Brisbane Heat', 'Twenty20 Big Bash', 4, 'Bookmaker', NULL, NULL, 'Brisbane Heat', 'back', 1.62, 2000, 0, -462.13, 'settled', '2026-12-24 04:08:34', '2026-12-24 14:39:13', NULL, NULL),
  (5025, 6, 900006, 'Mumbai Indians v Chennai Super Kings', 'Indian Premier League', 4, 'Match Odds', NULL, NULL, 'Chennai Super Kings', 'lay', 2.2, 500, 0, -502.41, 'settled', '2026-12-24 01:53:03', '2026-12-24 07:44:44', NULL, NULL),
  (5016, 5, 900006, 'Mumbai Indians v Chennai Super Kings', 'Indian Premier League', 4, 'Bookmaker', NULL, NULL, 'Chennai Super Kings', 'back', 1.7, 100, 0, NULL, 'unmatched', '2026-12-24 01:49:52', NULL, NULL, NULL),
  (5031, 7, 900002, 'Australia v England', 'The Ashes 2026', 4, 'Bookmaker', NULL, NULL, 'Australia', 'back', 1.67, 10000, 0, -2661.18, 'settled', '2026-12-24 00:44:53', '2026-12-24 04:19:57', NULL, NULL),
  (5024, 6, 900005, 'Daniil Medvedev v Lorenzo Musetti', '6 Kings Slam Exhibition', 2, 'Bookmaker', NULL, NULL, 'Lorenzo Musetti', 'lay', 2.03, 1000, 0, 888.04, 'settled', '2026-12-24 00:07:27', '2026-12-24 06:58:48', NULL, NULL),
  (5002, 4, 900004, 'Real Madrid v Barcelona', 'La Liga', 1, 'Bookmaker', NULL, NULL, 'Real Madrid', 'back', 2.27, 5000, 0, 3825.66, 'settled', '2026-12-23 23:52:43', '2026-12-24 06:35:41', NULL, NULL),
  (5010, 4, 900001, 'India v Sri Lanka', 'International Twenty20 Match', 4, 'Fancy', 'f3', 'Total Fours IND', 'No', 'lay', 1.97, 2500, 2425, NULL, 'matched', '2026-12-23 23:06:36', NULL, NULL, NULL),
  (5014, 5, 900006, 'Mumbai Indians v Chennai Super Kings', 'Indian Premier League', 4, 'Match Odds', NULL, NULL, 'Mumbai Indians', 'lay', 2.31, 100, 131, NULL, 'matched', '2026-12-23 23:02:27', NULL, NULL, NULL),
  (5037, 8, 900002, 'Australia v England', 'The Ashes 2026', 4, 'Fancy', 'f5', 'Fall of 1st Wicket ENG', 'Yes', 'back', 1.71, 2500, 0, -967.92, 'settled', '2026-12-23 22:44:08', '2026-12-24 10:59:05', NULL, NULL),
  (5012, 5, 36464112, 'Sydney Sixers v Brisbane Heat', 'Twenty20 Big Bash', 4, 'Match Odds', NULL, NULL, 'Brisbane Heat', 'back', 2.44, 1500, 1500, NULL, 'matched', '2026-12-23 22:28:45', NULL, NULL, NULL),
  (5020, 6, 900004, 'Real Madrid v Barcelona', 'La Liga', 1, 'Bookmaker', NULL, NULL, 'Real Madrid', 'back', 2.16, 1000, 1000, NULL, 'matched', '2026-12-23 21:37:16', NULL, NULL, NULL),
  (5044, 8, 900001, 'India v Sri Lanka', 'International Twenty20 Match', 4, 'Fancy', 'f3', 'Total Fours IND', 'Yes', 'lay', 1.75, 2000, 1500, NULL, 'matched', '2026-12-23 21:32:11', NULL, NULL, NULL),
  (5050, 9, 900005, 'Daniil Medvedev v Lorenzo Musetti', '6 Kings Slam Exhibition', 2, 'Match Odds', NULL, NULL, 'Daniil Medvedev', 'back', 2.57, 10000, 10000, NULL, 'matched', '2026-12-23 21:13:38', NULL, NULL, NULL),
  (5048, 9, 36464112, 'Sydney Sixers v Brisbane Heat', 'Twenty20 Big Bash', 4, 'Bookmaker', NULL, NULL, 'Brisbane Heat', 'back', 2.2, 2500, 0, 2504.78, 'settled', '2026-12-23 21:11:42', '2026-12-24 10:08:09', NULL, NULL),
  (5019, 6, 900005, 'Daniil Medvedev v Lorenzo Musetti', '6 Kings Slam Exhibition', 2, 'Match Odds', NULL, NULL, 'Daniil Medvedev', 'back', 1.64, 5000, 5000, NULL, 'matched', '2026-12-23 20:14:24', NULL, NULL, NULL),
  (5001, 4, 900003, 'Man Utd v Nottm Forest', 'English Premier League', 1, 'Match Odds', NULL, NULL, 'Man Utd', 'back', 2.5, 500, 0, -209.03, 'settled', '2026-12-23 20:10:14', '2026-12-24 01:53:17', NULL, NULL),
  (5032, 7, 900004, 'Real Madrid v Barcelona', 'La Liga', 1, 'Match Odds', NULL, NULL, 'Real Madrid', 'back', 1.79, 1000, 0, 440.71, 'settled', '2026-12-23 19:19:53', '2026-12-24 08:25:26', NULL, NULL),
  (5051, 9, 900003, 'Man Utd v Nottm Forest', 'English Premier League', 1, 'Bookmaker', NULL, NULL, 'Man Utd', 'lay', 2.02, 1000, 1020, NULL, 'matched', '2026-12-23 16:36:22', NULL, NULL, NULL),
  (5003, 4, 36464112, 'Sydney Sixers v Brisbane Heat', 'Twenty20 Big Bash', 4, 'Match Odds', NULL, NULL, 'Sydney Sixers', 'back', 1.7, 100, 0, 27.72, 'settled', '2026-12-23 16:28:20', '2026-12-24 03:49:07', NULL, NULL),
  (5047, 9, 900004, 'Real Madrid v Barcelona', 'La Liga', 1, 'Match Odds', NULL, NULL, 'Barcelona', 'back', 2.29, 1500, 1500, NULL, 'matched', '2026-12-23 16:24:02', NULL, NULL, NULL),
  (5008, 4, 900001, 'India v Sri Lanka', 'International Twenty20 Match', 4, 'Fancy', 'f2', 'Fall of 1st Wicket IND', 'No', 'back', 1.8, 500, 500, NULL, 'matched', '2026-12-23 15:13:51', NULL, NULL, NULL),
  (5042, 8, 900006, 'Mumbai Indians v Chennai Super Kings', 'Indian Premier League', 4, 'Match Odds', NULL, NULL, 'Chennai Super Kings', 'back', 2, 5000, 5000, NULL, 'matched', '2026-12-23 14:26:28', NULL, NULL, NULL),
  (5022, 6, 900001, 'India v Sri Lanka', 'International Twenty20 Match', 4, 'Bookmaker', NULL, NULL, 'India', 'back', 2.16, 500, 0, 240.41, 'settled', '2026-12-23 13:15:09', '2026-12-24 04:56:56', NULL, NULL),
  (5015, 5, 36464112, 'Sydney Sixers v Brisbane Heat', 'Twenty20 Big Bash', 4, 'Fancy', '900011', 'Total Fours BH', 'Yes', 'back', 1.84, 1000, 0, -362.57, 'settled', '2026-12-23 13:10:41', '2026-12-23 21:19:05', NULL, NULL),
  (5030, 7, 36464112, 'Sydney Sixers v Brisbane Heat', 'Twenty20 Big Bash', 4, 'Match Odds', NULL, NULL, 'Sydney Sixers', 'back', 1.75, 2500, 2500, NULL, 'matched', '2026-12-23 12:18:59', NULL, NULL, NULL),
  (5004, 4, 900003, 'Man Utd v Nottm Forest', 'English Premier League', 1, 'Bookmaker', NULL, NULL, 'Nottm Forest', 'lay', 1.65, 1000, 650, NULL, 'matched', '2026-12-23 12:17:04', NULL, NULL, NULL),
  (5049, 9, 900001, 'India v Sri Lanka', 'International Twenty20 Match', 4, 'Bookmaker', NULL, NULL, 'India', 'back', 2.02, 10000, 0, 4610.22, 'settled', '2026-12-23 12:13:51', '2026-12-23 14:59:17', NULL, NULL),
  (5005, 4, 36464112, 'Sydney Sixers v Brisbane Heat', 'Twenty20 Big Bash', 4, 'Bookmaker', NULL, NULL, 'Brisbane Heat', 'lay', 1.65, 1500, 975, NULL, 'matched', '2026-12-23 11:31:41', NULL, NULL, NULL),
  (5039, 8, 900003, 'Man Utd v Nottm Forest', 'English Premier League', 1, 'Bookmaker', NULL, NULL, 'Man Utd', 'lay', 2.15, 10000, 11500, NULL, 'matched', '2026-12-23 09:20:44', NULL, NULL, NULL),
  (5027, 6, 900001, 'India v Sri Lanka', 'International Twenty20 Match', 4, 'Fancy', 'f3', 'Total Fours IND', 'Yes', 'back', 2.1, 1000, 1000, NULL, 'matched', '2026-12-23 08:40:46', NULL, NULL, NULL),
  (5040, 8, 900006, 'Mumbai Indians v Chennai Super Kings', 'Indian Premier League', 4, 'Fancy', 'f6', 'Total Sixes MI', 'No', 'lay', 1.84, 5000, 0, 2404.04, 'settled', '2026-12-23 07:44:15', '2026-12-23 23:12:31', NULL, NULL),
  (5011, 5, 36464112, 'Sydney Sixers v Brisbane Heat', 'Twenty20 Big Bash', 4, 'Bookmaker', NULL, NULL, 'Sydney Sixers', 'lay', 2.09, 2500, 2725, NULL, 'matched', '2026-12-23 06:24:24', NULL, NULL, NULL),
  (5035, 8, 900004, 'Real Madrid v Barcelona', 'La Liga', 1, 'Match Odds', NULL, NULL, 'Real Madrid', 'lay', 1.75, 1500, 0, -1053.84, 'settled', '2026-12-23 03:45:39', '2026-12-23 09:11:02', NULL, NULL),
  (5046, 9, 900002, 'Australia v England', 'The Ashes 2026', 4, 'Match Odds', NULL, NULL, 'England', 'lay', 2.24, 1500, 1860, NULL, 'matched', '2026-12-23 02:43:32', NULL, NULL, NULL),
  (5052, 9, 900001, 'India v Sri Lanka', 'International Twenty20 Match', 4, 'Bookmaker', NULL, NULL, 'Sri Lanka', 'back', 2.1, 2000, 0, 1481.95, 'settled', '2026-12-22 20:30:50', '2026-12-23 11:08:30', NULL, NULL);

ALTER TABLE `bets` AUTO_INCREMENT = 5054;

INSERT INTO `ledger_entries` (`id`, `user_id`, `type`, `description`, `credit`, `debit`, `ref`, `created_at`) VALUES
  (1, 4, 'opening', 'Opening Balance', 120000, 0, NULL, '2026-11-16 14:08:00'),
  (18, 5, 'opening', 'Opening Balance', 60000, 0, NULL, '2026-11-16 14:08:00'),
  (29, 6, 'opening', 'Opening Balance', 150000, 0, NULL, '2026-11-16 14:08:00'),
  (43, 7, 'opening', 'Opening Balance', 80000, 0, NULL, '2026-11-16 14:08:00'),
  (56, 8, 'opening', 'Opening Balance', 100000, 0, NULL, '2026-11-16 14:08:00'),
  (73, 9, 'opening', 'Opening Balance', 50000, 0, NULL, '2026-11-16 14:08:00'),
  (2, 4, 'deposit', 'Deposit via UPI (Ref: 435612908771)', 25000, 0, '435612908771', '2026-12-16 14:08:00'),
  (44, 7, 'deposit', 'Deposit via Bank (Ref: NEFT0091123)', 20000, 0, 'NEFT0091123', '2026-12-18 14:08:00'),
  (57, 8, 'withdraw', 'Withdrawal via UPI (Ref: 435698771230)', 0, 5000, '435698771230', '2026-12-20 14:08:00'),
  (74, 9, 'bet', 'Bet placed: India v Sri Lanka / Bookmaker — Sri Lanka (Back @ 2.1)', 0, 2000, 'BET-5052', '2026-12-22 20:30:50'),
  (76, 9, 'bet', 'Bet placed: Australia v England / Match Odds — England (Lay @ 2.24)', 0, 1500, 'BET-5046', '2026-12-23 02:43:32'),
  (58, 8, 'bet', 'Bet placed: Real Madrid v Barcelona / Match Odds — Real Madrid (Lay @ 1.75)', 0, 1500, 'BET-5035', '2026-12-23 03:45:39'),
  (19, 5, 'bet', 'Bet placed: Sydney Sixers v Brisbane Heat / Bookmaker — Sydney Sixers (Lay @ 2.09)', 0, 2500, 'BET-5011', '2026-12-23 06:24:24'),
  (60, 8, 'bet', 'Bet placed: Mumbai Indians v Chennai Super Kings / Fancy — Total Sixes MI (Lay @ 1.84)', 0, 5000, 'BET-5040', '2026-12-23 07:44:15'),
  (30, 6, 'bet', 'Bet placed: India v Sri Lanka / Fancy — Total Fours IND (Back @ 2.1)', 0, 1000, 'BET-5027', '2026-12-23 08:40:46'),
  (59, 8, 'settlement', 'Bet settled: Real Madrid v Barcelona / Match Odds — Real Madrid (Lay @ 1.75) P/L -1053.84', 446.16, 0, 'SETTLE-5035', '2026-12-23 09:11:02'),
  (62, 8, 'bet', 'Bet placed: Man Utd v Nottm Forest / Bookmaker — Man Utd (Lay @ 2.15)', 0, 10000, 'BET-5039', '2026-12-23 09:20:44'),
  (75, 9, 'settlement', 'Bet settled: India v Sri Lanka / Bookmaker — Sri Lanka (Back @ 2.1) P/L +1481.95', 3481.95, 0, 'SETTLE-5052', '2026-12-23 11:08:30'),
  (3, 4, 'bet', 'Bet placed: Sydney Sixers v Brisbane Heat / Bookmaker — Brisbane Heat (Lay @ 1.65)', 0, 1500, 'BET-5005', '2026-12-23 11:31:41'),
  (77, 9, 'bet', 'Bet placed: India v Sri Lanka / Bookmaker — India (Back @ 2.02)', 0, 10000, 'BET-5049', '2026-12-23 12:13:51'),
  (4, 4, 'bet', 'Bet placed: Man Utd v Nottm Forest / Bookmaker — Nottm Forest (Lay @ 1.65)', 0, 1000, 'BET-5004', '2026-12-23 12:17:04'),
  (45, 7, 'bet', 'Bet placed: Sydney Sixers v Brisbane Heat / Match Odds — Sydney Sixers (Back @ 1.75)', 0, 2500, 'BET-5030', '2026-12-23 12:18:59'),
  (20, 5, 'bet', 'Bet placed: Sydney Sixers v Brisbane Heat / Fancy — Total Fours BH (Back @ 1.84)', 0, 1000, 'BET-5015', '2026-12-23 13:10:41'),
  (31, 6, 'bet', 'Bet placed: India v Sri Lanka / Bookmaker — India (Back @ 2.16)', 0, 500, 'BET-5022', '2026-12-23 13:15:09'),
  (63, 8, 'bet', 'Bet placed: Mumbai Indians v Chennai Super Kings / Match Odds — Chennai Super Kings (Back @ 2)', 0, 5000, 'BET-5042', '2026-12-23 14:26:28'),
  (78, 9, 'settlement', 'Bet settled: India v Sri Lanka / Bookmaker — India (Back @ 2.02) P/L +4610.22', 14610.22, 0, 'SETTLE-5049', '2026-12-23 14:59:17'),
  (5, 4, 'bet', 'Bet placed: India v Sri Lanka / Fancy — Fall of 1st Wicket IND (Back @ 1.8)', 0, 500, 'BET-5008', '2026-12-23 15:13:51'),
  (79, 9, 'bet', 'Bet placed: Real Madrid v Barcelona / Match Odds — Barcelona (Back @ 2.29)', 0, 1500, 'BET-5047', '2026-12-23 16:24:02'),
  (6, 4, 'bet', 'Bet placed: Sydney Sixers v Brisbane Heat / Match Odds — Sydney Sixers (Back @ 1.7)', 0, 100, 'BET-5003', '2026-12-23 16:28:20'),
  (80, 9, 'bet', 'Bet placed: Man Utd v Nottm Forest / Bookmaker — Man Utd (Lay @ 2.02)', 0, 1000, 'BET-5051', '2026-12-23 16:36:22'),
  (46, 7, 'bet', 'Bet placed: Real Madrid v Barcelona / Match Odds — Real Madrid (Back @ 1.79)', 0, 1000, 'BET-5032', '2026-12-23 19:19:53'),
  (8, 4, 'bet', 'Bet placed: Man Utd v Nottm Forest / Match Odds — Man Utd (Back @ 2.5)', 0, 500, 'BET-5001', '2026-12-23 20:10:14'),
  (33, 6, 'bet', 'Bet placed: Daniil Medvedev v Lorenzo Musetti / Match Odds — Daniil Medvedev (Back @ 1.64)', 0, 5000, 'BET-5019', '2026-12-23 20:14:24'),
  (81, 9, 'bet', 'Bet placed: Sydney Sixers v Brisbane Heat / Bookmaker — Brisbane Heat (Back @ 2.2)', 0, 2500, 'BET-5048', '2026-12-23 21:11:42'),
  (83, 9, 'bet', 'Bet placed: Daniil Medvedev v Lorenzo Musetti / Match Odds — Daniil Medvedev (Back @ 2.57)', 0, 10000, 'BET-5050', '2026-12-23 21:13:38'),
  (21, 5, 'settlement', 'Bet settled: Sydney Sixers v Brisbane Heat / Fancy — Total Fours BH (Back @ 1.84) P/L -362.57', 637.43, 0, 'SETTLE-5015', '2026-12-23 21:19:05'),
  (64, 8, 'bet', 'Bet placed: India v Sri Lanka / Fancy — Total Fours IND (Lay @ 1.75)', 0, 2000, 'BET-5044', '2026-12-23 21:32:11'),
  (34, 6, 'bet', 'Bet placed: Real Madrid v Barcelona / Bookmaker — Real Madrid (Back @ 2.16)', 0, 1000, 'BET-5020', '2026-12-23 21:37:16'),
  (22, 5, 'bet', 'Bet placed: Sydney Sixers v Brisbane Heat / Match Odds — Brisbane Heat (Back @ 2.44)', 0, 1500, 'BET-5012', '2026-12-23 22:28:45'),
  (65, 8, 'bet', 'Bet placed: Australia v England / Fancy — Fall of 1st Wicket ENG (Back @ 1.71)', 0, 2500, 'BET-5037', '2026-12-23 22:44:08'),
  (23, 5, 'bet', 'Bet placed: Mumbai Indians v Chennai Super Kings / Match Odds — Mumbai Indians (Lay @ 2.31)', 0, 100, 'BET-5014', '2026-12-23 23:02:27'),
  (10, 4, 'bet', 'Bet placed: India v Sri Lanka / Fancy — Total Fours IND (Lay @ 1.97)', 0, 2500, 'BET-5010', '2026-12-23 23:06:36'),
  (61, 8, 'settlement', 'Bet settled: Mumbai Indians v Chennai Super Kings / Fancy — Total Sixes MI (Lay @ 1.84) P/L +2404.04', 7404.04, 0, 'SETTLE-5040', '2026-12-23 23:12:31'),
  (11, 4, 'bet', 'Bet placed: Real Madrid v Barcelona / Bookmaker — Real Madrid (Back @ 2.27)', 0, 5000, 'BET-5002', '2026-12-23 23:52:43'),
  (35, 6, 'bet', 'Bet placed: Daniil Medvedev v Lorenzo Musetti / Bookmaker — Lorenzo Musetti (Lay @ 2.03)', 0, 1000, 'BET-5024', '2026-12-24 00:07:27'),
  (48, 7, 'bet', 'Bet placed: Australia v England / Bookmaker — Australia (Back @ 1.67)', 0, 10000, 'BET-5031', '2026-12-24 00:44:53'),
  (37, 6, 'bet', 'Bet placed: Mumbai Indians v Chennai Super Kings / Match Odds — Chennai Super Kings (Lay @ 2.2)', 0, 500, 'BET-5025', '2026-12-24 01:53:03'),
  (9, 4, 'settlement', 'Bet settled: Man Utd v Nottm Forest / Match Odds — Man Utd (Back @ 2.5) P/L -209.03', 290.97, 0, 'SETTLE-5001', '2026-12-24 01:53:17'),
  (7, 4, 'settlement', 'Bet settled: Sydney Sixers v Brisbane Heat / Match Odds — Sydney Sixers (Back @ 1.7) P/L +27.72', 127.72, 0, 'SETTLE-5003', '2026-12-24 03:49:07'),
  (67, 8, 'bet', 'Bet placed: Sydney Sixers v Brisbane Heat / Bookmaker — Brisbane Heat (Back @ 1.62)', 0, 2000, 'BET-5041', '2026-12-24 04:08:34'),
  (69, 8, 'bet', 'Bet placed: Sydney Sixers v Brisbane Heat / Bookmaker — Brisbane Heat (Lay @ 1.82)', 0, 100, 'BET-5036', '2026-12-24 04:12:39'),
  (49, 7, 'settlement', 'Bet settled: Australia v England / Bookmaker — Australia (Back @ 1.67) P/L -2661.18', 7338.82, 0, 'SETTLE-5031', '2026-12-24 04:19:57'),
  (39, 6, 'bet', 'Bet placed: Mumbai Indians v Chennai Super Kings / Match Odds — Chennai Super Kings (Back @ 2.48)', 0, 500, 'BET-5023', '2026-12-24 04:36:24'),
  (24, 5, 'bet', 'Bet placed: India v Sri Lanka / Fancy — 6 Over Runs IND (Back @ 1.82)', 0, 5000, 'BET-5018', '2026-12-24 04:50:06'),
  (32, 6, 'settlement', 'Bet settled: India v Sri Lanka / Bookmaker — India (Back @ 2.16) P/L +240.41', 740.41, 0, 'SETTLE-5022', '2026-12-24 04:56:56'),
  (13, 4, 'bet', 'Bet placed: Daniil Medvedev v Lorenzo Musetti / Bookmaker — Lorenzo Musetti (Lay @ 1.73)', 0, 2000, 'BET-5007', '2026-12-24 05:40:51'),
  (12, 4, 'settlement', 'Bet settled: Real Madrid v Barcelona / Bookmaker — Real Madrid (Back @ 2.27) P/L +3825.66', 8825.66, 0, 'SETTLE-5002', '2026-12-24 06:35:41'),
  (36, 6, 'settlement', 'Bet settled: Daniil Medvedev v Lorenzo Musetti / Bookmaker — Lorenzo Musetti (Lay @ 2.03) P/L +888.04', 1888.04, 0, 'SETTLE-5024', '2026-12-24 06:58:48'),
  (15, 4, 'bet', 'Bet placed: Mumbai Indians v Chennai Super Kings / Match Odds — Chennai Super Kings (Lay @ 1.94)', 0, 5000, 'BET-5009', '2026-12-24 07:22:53'),
  (84, 9, 'bet', 'Bet placed: India v Sri Lanka / Fancy — 6 Over Runs IND (Lay @ 1.76)', 0, 2000, 'BET-5053', '2026-12-24 07:38:10'),
  (38, 6, 'settlement', 'Bet settled: Mumbai Indians v Chennai Super Kings / Match Odds — Chennai Super Kings (Lay @ 2.2) P/L -502.41', -2.41, 0, 'SETTLE-5025', '2026-12-24 07:44:44'),
  (50, 7, 'bet', 'Bet placed: India v Sri Lanka / Fancy — 6 Over Runs IND (Lay @ 2.17)', 0, 1000, 'BET-5034', '2026-12-24 08:05:54'),
  (16, 4, 'bet', 'Bet placed: India v Sri Lanka / Match Odds — Sri Lanka (Lay @ 2.12)', 0, 10000, 'BET-5006', '2026-12-24 08:06:43'),
  (70, 8, 'settlement', 'Bet settled: Sydney Sixers v Brisbane Heat / Bookmaker — Brisbane Heat (Lay @ 1.82) P/L +20.54', 120.54, 0, 'SETTLE-5036', '2026-12-24 08:20:14'),
  (47, 7, 'settlement', 'Bet settled: Real Madrid v Barcelona / Match Odds — Real Madrid (Back @ 1.79) P/L +440.71', 1440.71, 0, 'SETTLE-5032', '2026-12-24 08:25:26'),
  (82, 9, 'settlement', 'Bet settled: Sydney Sixers v Brisbane Heat / Bookmaker — Brisbane Heat (Back @ 2.2) P/L +2504.78', 5004.78, 0, 'SETTLE-5048', '2026-12-24 10:08:09'),
  (51, 7, 'bet', 'Bet placed: Mumbai Indians v Chennai Super Kings / Match Odds — Chennai Super Kings (Back @ 2.44)', 0, 500, 'BET-5033', '2026-12-24 10:57:23'),
  (66, 8, 'settlement', 'Bet settled: Australia v England / Fancy — Fall of 1st Wicket ENG (Back @ 1.71) P/L -967.92', 1532.08, 0, 'SETTLE-5037', '2026-12-24 10:59:05'),
  (53, 7, 'bet', 'Bet placed: Australia v England / Match Odds — Australia (Lay @ 2.12)', 0, 2500, 'BET-5029', '2026-12-24 11:16:43'),
  (40, 6, 'bet', 'Bet placed: Real Madrid v Barcelona / Bookmaker — Barcelona (Lay @ 2.1)', 0, 100, 'BET-5021', '2026-12-24 12:04:21'),
  (85, 9, 'bet', 'Bet placed: Mumbai Indians v Chennai Super Kings / Match Odds — Chennai Super Kings (Back @ 2.28)', 0, 1000, 'BET-5045', '2026-12-24 12:07:02'),
  (55, 7, 'bet', 'Bet placed: Daniil Medvedev v Lorenzo Musetti / Match Odds — Daniil Medvedev (Lay @ 2.12)', 0, 100, 'BET-5028', '2026-12-24 12:14:18'),
  (68, 8, 'settlement', 'Bet settled: Sydney Sixers v Brisbane Heat / Bookmaker — Brisbane Heat (Back @ 1.62) P/L -462.13', 1537.87, 0, 'SETTLE-5041', '2026-12-24 14:39:13'),
  (25, 5, 'bet', 'Bet placed: Australia v England / Match Odds — England (Lay @ 1.96)', 0, 1000, 'BET-5013', '2026-12-24 14:44:13'),
  (71, 8, 'bet', 'Bet placed: Real Madrid v Barcelona / Match Odds — Barcelona (Back @ 2.6)', 0, 10000, 'BET-5038', '2026-12-24 16:34:06'),
  (52, 7, 'settlement', 'Bet settled: Mumbai Indians v Chennai Super Kings / Match Odds — Chennai Super Kings (Back @ 2.44) P/L -601.83', -101.83, 0, 'SETTLE-5033', '2026-12-24 17:15:01'),
  (42, 6, 'bet', 'Bet placed: Mumbai Indians v Chennai Super Kings / Bookmaker — Chennai Super Kings (Lay @ 1.83)', 0, 100, 'BET-5026', '2026-12-24 17:50:28'),
  (27, 5, 'bet', 'Bet placed: Australia v England / Fancy — Fall of 1st Wicket ENG (Back @ 1.82)', 0, 1500, 'BET-5017', '2026-12-24 18:17:08'),
  (26, 5, 'settlement', 'Bet settled: Australia v England / Match Odds — England (Lay @ 1.96) P/L -837.45', 162.55, 0, 'SETTLE-5013', '2026-12-24 19:06:55'),
  (17, 4, 'settlement', 'Bet settled: India v Sri Lanka / Match Odds — Sri Lanka (Lay @ 2.12) P/L +3521.24', 13521.24, 0, 'SETTLE-5006', '2026-12-24 20:18:12'),
  (14, 4, 'settlement', 'Bet settled: Daniil Medvedev v Lorenzo Musetti / Bookmaker — Lorenzo Musetti (Lay @ 1.73) P/L +1370.55', 3370.55, 0, 'SETTLE-5007', '2026-12-24 20:26:48'),
  (54, 7, 'settlement', 'Bet settled: Australia v England / Match Odds — Australia (Lay @ 2.12) P/L -1264.48', 1235.52, 0, 'SETTLE-5029', '2026-12-24 21:41:06'),
  (41, 6, 'settlement', 'Bet settled: Real Madrid v Barcelona / Bookmaker — Barcelona (Lay @ 2.1) P/L -78.37', 21.63, 0, 'SETTLE-5021', '2026-12-24 22:24:06'),
  (72, 8, 'settlement', 'Bet settled: Real Madrid v Barcelona / Match Odds — Barcelona (Back @ 2.6) P/L -11121.47', -1121.47, 0, 'SETTLE-5038', '2026-12-25 01:39:34'),
  (28, 5, 'settlement', 'Bet settled: Australia v England / Fancy — Fall of 1st Wicket ENG (Back @ 1.82) P/L +376.93', 1876.93, 0, 'SETTLE-5017', '2026-12-25 07:08:35');

ALTER TABLE `ledger_entries` AUTO_INCREMENT = 86;

INSERT INTO `transactions` (`id`, `user_id`, `type`, `amount`, `method`, `ref`, `note`, `status`, `created_at`, `processed_at`, `processed_by`) VALUES
  (604, 6, 'withdraw', 5000, 'UPI', '458899120101', 'PhonePe withdrawal', 'pending', '2026-12-26 13:08:00', NULL, NULL),
  (601, 4, 'deposit', 25000, 'UPI', '458899120034', 'Paytm transfer', 'pending', '2026-12-26 12:08:00', NULL, NULL),
  (605, 9, 'withdraw', 2000, 'Bank', 'IMPS009124', 'IMPS transfer', 'pending', '2026-12-26 11:08:00', NULL, NULL),
  (602, 8, 'deposit', 15000, 'UPI', '458899120091', 'GPay transfer', 'pending', '2026-12-26 09:08:00', NULL, NULL),
  (603, 7, 'deposit', 50000, 'Bank', 'NEFT009128', 'HDFC NEFT', 'pending', '2026-12-26 05:08:00', NULL, NULL),
  (606, 5, 'withdraw', 8000, 'Bank', 'IMPS009090', 'Insufficient balance', 'rejected', '2026-12-24 14:08:00', NULL, NULL),
  (503, 8, 'withdraw', 5000, 'UPI', '435698771230', 'GPay', 'approved', '2026-12-20 14:08:00', '2026-12-20 14:08:00', NULL),
  (502, 7, 'deposit', 20000, 'Bank', 'NEFT0091123', 'SBI IMPS', 'approved', '2026-12-18 14:08:00', '2026-12-18 14:08:00', NULL),
  (501, 4, 'deposit', 25000, 'UPI', '435612908771', 'PhonePe transfer', 'approved', '2026-12-16 14:08:00', '2026-12-16 14:08:00', NULL);

ALTER TABLE `transactions` AUTO_INCREMENT = 700;

INSERT INTO `casino_games` (`id`, `name`, `provider`, `min_bet`, `max_bet`, `status`, `created_at`) VALUES
  (301, '20-20 Teen Patti', 'Ezugi', 10, 5000, 'active', '2026-11-26 14:08:00'),
  (302, 'Dragon Tiger', 'Evolution', 10, 10000, 'active', '2026-11-26 14:08:00'),
  (303, 'Andar Bahar', 'Ezugi', 10, 5000, 'active', '2026-11-26 14:08:00'),
  (304, 'Roulette', 'Evolution', 50, 25000, 'active', '2026-11-26 14:08:00'),
  (305, 'Lucky 7', 'Smartsoft', 10, 5000, 'active', '2026-11-26 14:08:00'),
  (306, '32 Cards', 'Asia Gaming', 10, 5000, 'active', '2026-11-26 14:08:00'),
  (307, 'Aviator', 'Spribe', 10, 10000, 'active', '2026-11-26 14:08:00'),
  (308, 'Baccarat', 'Evolution', 50, 50000, 'active', '2026-11-26 14:08:00'),
  (309, 'Sic Bo', 'Asia Gaming', 10, 5000, 'active', '2026-11-26 14:08:00'),
  (310, '7 Up Down', 'Smartsoft', 10, 5000, 'active', '2026-11-26 14:08:00'),
  (311, 'Casino War', 'Ezugi', 10, 5000, 'active', '2026-11-26 14:08:00'),
  (312, 'Cricket Batting', 'Smartsoft', 10, 5000, 'active', '2026-11-26 14:08:00');

ALTER TABLE `casino_games` AUTO_INCREMENT = 313;

INSERT INTO `casino_results` (`id`, `game_id`, `game`, `result`, `round_id`, `declared_by`, `declared_at`) VALUES
  (801, 301, '20-20 Teen Patti', 'A', 'R984120', 'admin', '2026-12-26 13:56:00'),
  (802, 302, 'Dragon Tiger', 'Dragon', 'R984157', 'admin', '2026-12-26 13:09:00'),
  (803, 303, 'Andar Bahar', 'Andar', 'R984194', 'admin', '2026-12-26 12:22:00'),
  (804, 304, 'Roulette', 'Red 19', 'R984231', 'admin', '2026-12-26 11:35:00'),
  (805, 305, 'Lucky 7', '7', 'R984268', 'admin', '2026-12-26 10:48:00'),
  (806, 306, '32 Cards', 'B', 'R984305', 'admin', '2026-12-26 10:01:00'),
  (807, 307, 'Aviator', '2.14x', 'R984342', 'admin', '2026-12-26 09:14:00'),
  (808, 308, 'Baccarat', 'Player', 'R984379', 'admin', '2026-12-26 08:27:00'),
  (809, 309, 'Sic Bo', 'Big', 'R984416', 'admin', '2026-12-26 07:40:00'),
  (810, 310, '7 Up Down', 'Down', 'R984453', 'admin', '2026-12-26 06:53:00'),
  (811, 302, 'Dragon Tiger', 'Tiger', 'R984490', 'admin', '2026-12-26 06:06:00'),
  (812, 301, '20-20 Teen Patti', 'B', 'R984527', 'admin', '2026-12-26 05:19:00'),
  (813, 303, 'Andar Bahar', 'Bahar', 'R984564', 'admin', '2026-12-26 04:32:00'),
  (814, 304, 'Roulette', 'Black 26', 'R984601', 'admin', '2026-12-26 03:45:00');

ALTER TABLE `casino_results` AUTO_INCREMENT = 880;

INSERT INTO `notices` (`id`, `text`, `active`, `created_at`) VALUES
  (1, 'Welcome to WinBuzz Admin Panel — manage events, users, bets and settlements from one place.', 1, '2026-12-21 14:08:00'),
  (2, 'Match Odds & Bookmaker markets for all live cricket matches are now open.', 1, '2026-12-23 14:08:00'),
  (3, 'Withdrawal requests are processed daily between 10:00 AM and 10:00 PM IST.', 0, '2026-12-25 14:08:00');

ALTER TABLE `notices` AUTO_INCREMENT = 4;

INSERT INTO `settings` (`setting_key`, `setting_value`) VALUES
  ('siteName', '"WinBuzz"'),
  ('marquee', '"Welcome to WinBuzz — India\'s most trusted online cricket betting ID provider. Live cricket, football, tennis and casino markets 24x7."'),
  ('whatsapp', '"https://whatsapp.com/channel/0029Va9JwvSATRSigk0gwa3Z"'),
  ('apkUrl', '"https://speedcdn.io/apk8/winbuzzorg-v8.apk"'),
  ('minBet', '100'),
  ('maxBet', '500000'),
  ('maxProfit', '2000000'),
  ('maxMarketExposure', '5000000'),
  ('maxFancyProfit', '500000'),
  ('oddsLimit', '1.01'),
  ('betDelay', '5'),
  ('bettingEnabled', 'true'),
  ('casinoEnabled', 'true'),
  ('signupEnabled', 'true'),
  ('demoEnabled', 'true'),
  ('popupEnabled', 'true');


-- (no rows in `favorites`)


-- (no rows in `event_settings`)


-- (no rows in `market_odds`)


INSERT INTO `meta` (`meta_key`, `meta_value`) VALUES
  ('seeded_at', '2026-12-26T14:08:00.187Z'),
  ('next_ids', '{"user":11,"bet":5054,"ledger":86,"tx":700,"casinoResult":880,"notice":4}'),
  ('schema_version', '1');


SET FOREIGN_KEY_CHECKS = 1;
-- End of WinBuzz Admin SQL dump
