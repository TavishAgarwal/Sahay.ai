-- Sahay.ai learner, conversation, and learning-preference adaptation records.

CREATE TABLE IF NOT EXISTS learner_proficiency (
    learner_id TEXT PRIMARY KEY,
    vocab_score INTEGER NOT NULL DEFAULT 50 CHECK (vocab_score BETWEEN 0 AND 100),
    grammar_score INTEGER NOT NULL DEFAULT 50 CHECK (grammar_score BETWEEN 0 AND 100),
    listening_score INTEGER NOT NULL DEFAULT 50 CHECK (listening_score BETWEEN 0 AND 100),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversation_turns (
    id BIGSERIAL PRIMARY KEY,
    learner_id TEXT NOT NULL DEFAULT 'demo-learner',
    user_text TEXT NOT NULL,
    agent_text TEXT NOT NULL,
    occurred_at TIMESTAMPTZ NOT NULL,
    round_trip_latency_ms DOUBLE PRECISION NOT NULL,
    correction_json JSONB,
    vocab_score INTEGER,
    grammar_score INTEGER,
    listening_score INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS adaptation_events (
    id BIGSERIAL PRIMARY KEY,
    session_id TEXT NOT NULL,
    learner_id TEXT NOT NULL,
    mode TEXT NOT NULL,
    event_type TEXT NOT NULL,
    reason TEXT NOT NULL,
    metrics_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE conversation_turns ADD COLUMN IF NOT EXISTS learner_id TEXT NOT NULL DEFAULT 'demo-learner';
ALTER TABLE conversation_turns ADD COLUMN IF NOT EXISTS correction_json JSONB;
ALTER TABLE conversation_turns ADD COLUMN IF NOT EXISTS vocab_score INTEGER;
ALTER TABLE conversation_turns ADD COLUMN IF NOT EXISTS grammar_score INTEGER;
ALTER TABLE conversation_turns ADD COLUMN IF NOT EXISTS listening_score INTEGER;

CREATE INDEX IF NOT EXISTS conversation_turns_learner_occurred_at_idx
    ON conversation_turns (learner_id, occurred_at);
CREATE INDEX IF NOT EXISTS adaptation_events_session_occurred_at_idx
    ON adaptation_events (session_id, occurred_at);

CREATE TABLE IF NOT EXISTS practice_items (
    id BIGSERIAL PRIMARY KEY,
    learner_id TEXT NOT NULL,
    session_id TEXT,
    error_type TEXT NOT NULL CHECK (error_type IN ('grammar', 'vocab', 'pronunciation')),
    original_text TEXT NOT NULL,
    correct_answer TEXT NOT NULL,
    explanation TEXT NOT NULL DEFAULT '',
    fsrs_state INTEGER NOT NULL DEFAULT 1,
    fsrs_step INTEGER,
    difficulty DOUBLE PRECISION,
    stability DOUBLE PRECISION,
    last_review TIMESTAMPTZ,
    due_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    review_count INTEGER NOT NULL DEFAULT 0,
    lapses INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS practice_reviews (
    id BIGSERIAL PRIMARY KEY,
    practice_item_id BIGINT NOT NULL REFERENCES practice_items(id) ON DELETE CASCADE,
    learner_id TEXT NOT NULL,
    session_id TEXT,
    answer_text TEXT NOT NULL,
    input_mode TEXT NOT NULL DEFAULT 'text',
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 4),
    is_correct BOOLEAN NOT NULL,
    reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    due_before TIMESTAMPTZ NOT NULL,
    due_after TIMESTAMPTZ NOT NULL,
    retrievability DOUBLE PRECISION
);

CREATE INDEX IF NOT EXISTS practice_items_due_learner_idx
    ON practice_items (learner_id, due_date);
CREATE INDEX IF NOT EXISTS practice_reviews_item_reviewed_at_idx
    ON practice_reviews (practice_item_id, reviewed_at);

CREATE TABLE IF NOT EXISTS learner_profiles (
    learner_id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL DEFAULT '',
    date_of_birth DATE NOT NULL,
    is_minor BOOLEAN NOT NULL,
    target_language TEXT NOT NULL DEFAULT 'English',
    consent_status TEXT NOT NULL DEFAULT 'not_required',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    maturity_transition_logged_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS consent_records (
    id BIGSERIAL PRIMARY KEY,
    learner_id TEXT NOT NULL,
    consent_type TEXT NOT NULL CHECK (consent_type IN ('adult_self', 'parental_guardian')),
    scope_description TEXT NOT NULL,
    verification_method TEXT NOT NULL,
    verification_status TEXT NOT NULL,
    guardian_name TEXT,
    guardian_contact TEXT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE OR REPLACE FUNCTION prevent_consent_record_mutation()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' AND current_setting('sahay.allow_consent_delete', true) = 'on' THEN
        RETURN OLD;
    END IF;
    RAISE EXCEPTION 'consent_records are immutable outside the account-deletion transaction';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS consent_records_immutable_update ON consent_records;
CREATE TRIGGER consent_records_immutable_update
    BEFORE UPDATE OR DELETE ON consent_records
    FOR EACH ROW EXECUTE FUNCTION prevent_consent_record_mutation();

CREATE TABLE IF NOT EXISTS maturity_transitions (
    id BIGSERIAL PRIMARY KEY,
    learner_id TEXT NOT NULL,
    detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    previous_is_minor BOOLEAN NOT NULL DEFAULT TRUE,
    current_is_minor BOOLEAN NOT NULL DEFAULT FALSE,
    production_action TEXT NOT NULL DEFAULT 'prompt_adult_to_ratify_or_delete_historical_data'
);

CREATE TABLE IF NOT EXISTS tracking_events (
    id BIGSERIAL PRIMARY KEY,
    learner_id TEXT NOT NULL,
    event_name TEXT NOT NULL,
    payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS consent_records_learner_recorded_at_idx
    ON consent_records (learner_id, recorded_at);
CREATE INDEX IF NOT EXISTS adaptation_events_learner_occurred_at_idx
    ON adaptation_events (learner_id, occurred_at);
CREATE INDEX IF NOT EXISTS maturity_transitions_learner_detected_at_idx
    ON maturity_transitions (learner_id, detected_at);
