-- ASTITVA database (MySQL 8 or MariaDB 10.4+).
-- Safe to run again: it only creates what's missing. `npm start` runs it for you.
-- All times are UTC. Answers people write are JSON, because every day asks different questions.

-- ---------------- People ----------------

CREATE TABLE IF NOT EXISTS users (
  id               VARCHAR(32)  NOT NULL PRIMARY KEY,
  email            VARCHAR(190) NOT NULL UNIQUE,
  password_hash    VARCHAR(255) NULL,              -- empty for people who only use Google
  google_id        VARCHAR(64)  NULL UNIQUE,
  email_verified   TINYINT(1)   NOT NULL DEFAULT 0,
  role             ENUM('member','admin') NOT NULL DEFAULT 'member',
  name             VARCHAR(120) NOT NULL DEFAULT '',
  photo            MEDIUMTEXT   NULL,              -- Google photo link, or a small uploaded picture
  phone            VARCHAR(40)  NOT NULL DEFAULT '',
  city             VARCHAR(120) NOT NULL DEFAULT '',
  about            TEXT         NULL,
  nominee_name     VARCHAR(120) NOT NULL DEFAULT '',
  nominee_email    VARCHAR(190) NOT NULL DEFAULT '',
  consent_version  VARCHAR(20)  NULL,
  consent_at       DATETIME     NULL,
  consent_method   VARCHAR(30)  NULL,
  streak_current   INT          NOT NULL DEFAULT 0,
  streak_best      INT          NOT NULL DEFAULT 0,
  streak_last_day  CHAR(10)     NULL,              -- the member's own calendar day, YYYY-MM-DD
  affirm_days      INT          NOT NULL DEFAULT 0,
  affirm_last_day  CHAR(10)     NULL,
  created_by_admin TINYINT(1)   NOT NULL DEFAULT 0,
  created_at       DATETIME     NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Who is signed in. Only a fingerprint of the cookie is kept, never the cookie itself.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64)    NOT NULL PRIMARY KEY,
  user_id    VARCHAR(32) NOT NULL,
  created_at DATETIME    NOT NULL,
  expires_at DATETIME    NOT NULL,
  KEY (expires_at),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- "Set your password" links that haven't been used yet.
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash CHAR(64)    NOT NULL PRIMARY KEY,
  user_id    VARCHAR(32) NOT NULL,
  expires_at DATETIME    NOT NULL,
  CONSTRAINT fk_resets_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Slows down anyone guessing passwords.
CREATE TABLE IF NOT EXISTS login_attempts (
  attempt_key  CHAR(64) NOT NULL PRIMARY KEY,
  attempts     INT      NOT NULL,
  window_start DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Free access the admin gives a friend, by email. They may not have signed up yet.
CREATE TABLE IF NOT EXISTS free_access (
  email      VARCHAR(190) NOT NULL PRIMARY KEY,
  journeys   TINYINT(1)   NOT NULL DEFAULT 0,
  challenge  TINYINT(1)   NOT NULL DEFAULT 0,
  expert     TINYINT(1)   NOT NULL DEFAULT 0,
  skip_order TINYINT(1)   NOT NULL DEFAULT 0,
  note       VARCHAR(255) NOT NULL DEFAULT '',
  created_at DATETIME     NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------- Money ----------------

-- One row per checkout, for everything sold. Kept (without the person) if an account is deleted.
CREATE TABLE IF NOT EXISTS payments (
  order_id   VARCHAR(64)   NOT NULL PRIMARY KEY,   -- Razorpay's order number
  user_id    VARCHAR(32)   NULL,
  kind       ENUM('journey','challenge','expert','course') NOT NULL,
  item       VARCHAR(64)   NOT NULL,               -- journey name, price plan, booking or course
  amount     DECIMAL(10,2) NOT NULL,
  currency   CHAR(3)       NOT NULL,
  status     ENUM('created','paid') NOT NULL DEFAULT 'created',
  payment_id VARCHAR(64)   NULL,
  is_test    TINYINT(1)    NOT NULL DEFAULT 0,
  created_at DATETIME      NOT NULL,
  paid_at    DATETIME      NULL,
  KEY (user_id, status),
  CONSTRAINT fk_payments_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------- 7-day journeys ----------------

-- A row here means they own the journey (bought or given).
CREATE TABLE IF NOT EXISTS journeys (
  user_id         VARCHAR(32) NOT NULL,
  journey         VARCHAR(64) NOT NULL,
  order_id        VARCHAR(64) NULL,                -- empty when it was free
  owned_at        DATETIME    NOT NULL,
  started_at      DATETIME    NULL,
  completed_at    DATETIME    NULL,
  pre_assessment  JSON        NULL,
  post_assessment JSON        NULL,
  PRIMARY KEY (user_id, journey),
  CONSTRAINT fk_journeys_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS journey_days (
  user_id      VARCHAR(32) NOT NULL,
  journey      VARCHAR(64) NOT NULL,
  day          TINYINT     NOT NULL,
  completed_at DATETIME    NOT NULL,
  answers      JSON        NOT NULL,
  PRIMARY KEY (user_id, journey, day),
  CONSTRAINT fk_days_journey FOREIGN KEY (user_id, journey) REFERENCES journeys (user_id, journey) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The video link for each day. The files stay in Google Drive.
CREATE TABLE IF NOT EXISTS journey_videos (
  journey    VARCHAR(64)   NOT NULL,
  day        TINYINT       NOT NULL,
  url        VARCHAR(1000) NOT NULL,
  updated_at DATETIME      NOT NULL,
  PRIMARY KEY (journey, day)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------- 21-Day Alignment Journey ----------------

CREATE TABLE IF NOT EXISTS challenge_members (
  user_id      VARCHAR(32) NOT NULL PRIMARY KEY,
  plan         ENUM('founding','standard','granted') NOT NULL,
  order_id     VARCHAR(64) NULL,
  started_at   DATETIME    NOT NULL,
  KEY (plan),
  CONSTRAINT fk_challenge_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS challenge_days (
  user_id      VARCHAR(32) NOT NULL,
  day          TINYINT     NOT NULL,
  completed_at DATETIME    NOT NULL,
  answers      JSON        NOT NULL,
  PRIMARY KEY (user_id, day),
  CONSTRAINT fk_challenge_days FOREIGN KEY (user_id) REFERENCES challenge_members (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------- Video courses made in the admin panel ----------------

CREATE TABLE IF NOT EXISTS courses (
  id         VARCHAR(40)   NOT NULL PRIMARY KEY,
  title      VARCHAR(120)  NOT NULL DEFAULT '',
  summary    VARCHAR(200)  NOT NULL DEFAULT '',
  about      TEXT          NULL,
  cover      MEDIUMTEXT    NULL,
  price      DECIMAL(10,2) NOT NULL DEFAULT 0,
  currency   CHAR(3)       NOT NULL DEFAULT 'GBP',
  published  TINYINT(1)    NOT NULL DEFAULT 0,
  created_at DATETIME      NOT NULL,
  updated_at DATETIME      NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS lessons (
  id        VARCHAR(40)   NOT NULL PRIMARY KEY,
  course_id VARCHAR(40)   NOT NULL,
  position  INT           NOT NULL,
  title     VARCHAR(160)  NOT NULL DEFAULT '',
  video_url VARCHAR(1000) NOT NULL DEFAULT '',
  note      TEXT          NULL,
  KEY (course_id, position),
  CONSTRAINT fk_lessons_course FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS lesson_tasks (
  id        VARCHAR(40)  NOT NULL PRIMARY KEY,
  lesson_id VARCHAR(40)  NOT NULL,
  position  INT          NOT NULL,
  type      ENUM('tick','write') NOT NULL,
  text      VARCHAR(600) NOT NULL,
  KEY (lesson_id, position),
  CONSTRAINT fk_tasks_lesson FOREIGN KEY (lesson_id) REFERENCES lessons (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Who can open which course. active = 0 means the admin took access away.
CREATE TABLE IF NOT EXISTS course_members (
  user_id    VARCHAR(32) NOT NULL,
  course_id  VARCHAR(40) NOT NULL,
  active     TINYINT(1)  NOT NULL DEFAULT 1,
  order_id   VARCHAR(64) NULL,                     -- empty when the admin gave it
  created_at DATETIME    NOT NULL,
  PRIMARY KEY (user_id, course_id),
  CONSTRAINT fk_cm_user   FOREIGN KEY (user_id)   REFERENCES users (id)   ON DELETE CASCADE,
  CONSTRAINT fk_cm_course FOREIGN KEY (course_id) REFERENCES courses (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id      VARCHAR(32) NOT NULL,
  lesson_id    VARCHAR(40) NOT NULL,
  completed_at DATETIME    NOT NULL,
  answers      JSON        NOT NULL,
  PRIMARY KEY (user_id, lesson_id),
  CONSTRAINT fk_lp_user   FOREIGN KEY (user_id)   REFERENCES users (id)   ON DELETE CASCADE,
  CONSTRAINT fk_lp_lesson FOREIGN KEY (lesson_id) REFERENCES lessons (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------- Everything else ----------------

-- Requests for a 1:1 session with Murti.
CREATE TABLE IF NOT EXISTS bookings (
  id                VARCHAR(32)  NOT NULL PRIMARY KEY,
  user_id           VARCHAR(32)  NULL,
  type              ENUM('standard','taster') NOT NULL,
  name              VARCHAR(120) NOT NULL,
  email             VARCHAR(190) NOT NULL,
  phone             VARCHAR(40)  NOT NULL,
  area              VARCHAR(40)  NOT NULL DEFAULT '',
  preferred_date    CHAR(10)     NOT NULL DEFAULT '',
  preferred_time    CHAR(5)      NOT NULL DEFAULT '',
  message           TEXT         NOT NULL,
  status            ENUM('pending_payment','paid','confirmed','completed','cancelled') NOT NULL,
  paid              TINYINT(1)   NOT NULL DEFAULT 0,
  is_free           TINYINT(1)   NOT NULL DEFAULT 0,
  order_id          VARCHAR(64)  NULL,
  confirmation_sent DATETIME     NULL,
  created_at        DATETIME     NOT NULL,
  KEY (user_id, created_at),
  CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS life_assessments (
  user_id      VARCHAR(32) NOT NULL PRIMARY KEY,
  scores       JSON        NOT NULL,
  overall      TINYINT     NOT NULL,
  completed_at DATETIME    NOT NULL,
  CONSTRAINT fk_assessment_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- What members wrote about their experience. On the homepage only once published_at is set.
CREATE TABLE IF NOT EXISTS testimonials (
  id            INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id       VARCHAR(32)  NOT NULL,
  journey       VARCHAR(64)  NOT NULL DEFAULT '',  -- empty for the 21 days
  journey_title VARCHAR(120) NOT NULL DEFAULT '',
  day           TINYINT      NOT NULL,
  text          TEXT         NOT NULL,
  share_ok      TINYINT(1)   NOT NULL DEFAULT 0,
  published_at  DATETIME     NULL,
  created_at    DATETIME     NOT NULL,
  UNIQUE KEY (user_id, journey, day),
  KEY (published_at),
  CONSTRAINT fk_testimonials_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
