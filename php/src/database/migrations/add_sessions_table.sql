-- Migration: Add Sessions Table for WebSocket Authentication
-- This table stores PHP session data for WebSocket authentication

CREATE TABLE IF NOT EXISTS sessions (
    session_id VARCHAR(255) PRIMARY KEY,
    user_id INT NOT NULL,
    session_data TEXT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires TIMESTAMP NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Create index on user_id for faster lookups
CREATE INDEX idx_sessions_user_id ON sessions(user_id);

-- Create index on expires for cleanup queries
CREATE INDEX idx_sessions_expires ON sessions(expires);

-- Optional: Function to cleanup expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void AS $$
BEGIN
    DELETE FROM sessions WHERE expires < NOW();
END;
$$ LANGUAGE plpgsql;

-- You can run this periodically via cron or scheduler:
-- SELECT cleanup_expired_sessions();
