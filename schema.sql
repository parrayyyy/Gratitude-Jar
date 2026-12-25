-- app.py creates this automatically. Kept for your practical file / phpMyAdmin.
CREATE DATABASE IF NOT EXISTS gratitude_jar
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE gratitude_jar;

CREATE TABLE IF NOT EXISTS notes (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    note_date   DATE         NOT NULL UNIQUE,          -- one note per day
    content     VARCHAR(280) NOT NULL,
    color       ENUM('sage','blue','pink','yellow') NOT NULL DEFAULT 'yellow',
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
