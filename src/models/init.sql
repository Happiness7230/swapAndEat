-- Initialize TechOffHack Swap Market schema

CREATE DATABASE IF NOT EXISTS techoffhack_swap_market CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE techoffhack_swap_market;

CREATE TABLE IF NOT EXISTS users (
	id INT AUTO_INCREMENT PRIMARY KEY,
	email VARCHAR(255) NOT NULL UNIQUE,
	password_hash VARCHAR(255) NOT NULL,
	name VARCHAR(100) NOT NULL,
	community VARCHAR(100) NOT NULL,
	avatar_url VARCHAR(255) NULL,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS offers (
	id INT AUTO_INCREMENT PRIMARY KEY,
	user_id INT NOT NULL,
	title VARCHAR(100) NOT NULL,
	description TEXT,
	portions_available INT NOT NULL,
	location VARCHAR(100) NOT NULL,
	ready_date DATE NOT NULL,
	-- image_url VARCHAR(255) NULL, -- Removed redundant column definition
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS swaps (
	id INT AUTO_INCREMENT PRIMARY KEY,
	requester_id INT NOT NULL,
	offer_id INT NOT NULL,
	status ENUM('pending','accepted','rejected','completed') DEFAULT 'pending',
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
	FOREIGN KEY (offer_id) REFERENCES offers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS reviews (
	id INT AUTO_INCREMENT PRIMARY KEY,
	reviewer_id INT NOT NULL,
	reviewed_user_id INT NOT NULL,
	swap_id INT NOT NULL,
	rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
	comment TEXT,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE,
	FOREIGN KEY (reviewed_user_id) REFERENCES users(id) ON DELETE CASCADE,
	FOREIGN KEY (swap_id) REFERENCES swaps(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS messages (
	id INT AUTO_INCREMENT PRIMARY KEY,
	swap_id INT NOT NULL,
	sender_id INT NOT NULL,
	content TEXT NOT NULL,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (swap_id) REFERENCES swaps(id) ON DELETE CASCADE,
	FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_offers_user ON offers(user_id);
CREATE INDEX idx_swaps_offer ON swaps(offer_id);
CREATE INDEX idx_reviews_user ON reviews(reviewed_user_id);
