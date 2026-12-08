CREATE TABLE IF NOT EXISTS users (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username   TEXT NOT NULL,
  email      TEXT NOT NULL UNIQUE,
  password   TEXT NOT NULL,
  photo      TEXT NOT NULL DEFAULT 'https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS listings (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name           TEXT NOT NULL,
  description    TEXT NOT NULL,
  address        TEXT NOT NULL,
  type           TEXT NOT NULL CHECK (type IN ('rent', 'sale')),
  bedrooms       INTEGER NOT NULL CHECK (bedrooms >= 1),
  bathrooms      INTEGER NOT NULL CHECK (bathrooms >= 1),
  regular_price  INTEGER NOT NULL CHECK (regular_price > 0),
  discount_price INTEGER NOT NULL DEFAULT 0,
  offer          BOOLEAN NOT NULL DEFAULT false,
  parking        BOOLEAN NOT NULL DEFAULT false,
  furnished      BOOLEAN NOT NULL DEFAULT false,
  image_urls     TEXT[] NOT NULL,
  user_ref       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS listings_user_ref_idx ON listings (user_ref);