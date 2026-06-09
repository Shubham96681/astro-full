-- Run this once against the astro MySQL database

-- Add auth columns to USER table
ALTER TABLE USER ADD COLUMN email         VARCHAR(255) NULL;
ALTER TABLE USER ADD COLUMN google_uid    VARCHAR(128) NULL;
ALTER TABLE USER ADD COLUMN auth_provider VARCHAR(20)  NULL DEFAULT 'mobile';

ALTER TABLE USER ADD UNIQUE INDEX uq_user_email      (email);
ALTER TABLE USER ADD UNIQUE INDEX uq_user_google_uid (google_uid);

-- OTP requests table (skip if already exists)
CREATE TABLE IF NOT EXISTS otp_requests (
    id           INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
    mobile       VARCHAR(15)  NOT NULL,
    otp          VARCHAR(4)   NOT NULL,
    expires_at   DATETIME     NOT NULL,
    is_verified  TINYINT(1)   NOT NULL DEFAULT 0,
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_otp_mobile (mobile)
);
