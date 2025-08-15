-- Event Sourcing Schema for Decision Tree Workflows
-- This schema stores complete workflow execution history as a sequence of events

-- Event store - stores all workflow execution events
CREATE TABLE IF NOT EXISTS events (
    id BIGSERIAL PRIMARY KEY,
    stream_id VARCHAR(255) NOT NULL, -- workflow correlation_id
    stream_version INTEGER NOT NULL, -- sequence number within stream
    event_type VARCHAR(255) NOT NULL,
    event_data JSONB NOT NULL,
    metadata JSONB, -- timestamp, user, step_number, etc.
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    -- Ensure events are ordered within each stream
    UNIQUE(stream_id, stream_version)
);

-- Event types registry - defines valid event types and their schemas
CREATE TABLE IF NOT EXISTS event_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL,
    schema JSONB, -- JSON schema for event data validation
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default event types
INSERT INTO event_types (name, description, schema) VALUES
    ('WorkflowStarted', 'Workflow execution started', '{"type": "object", "properties": {"correlation_id": {"type": "string"}, "start_node": {"type": "string"}, "input_claim_id": {"type": "string"}}}'),
    ('NodeExecuted', 'Node execution completed', '{"type": "object", "properties": {"node_name": {"type": "string"}, "node_type": {"type": "string"}, "duration_ms": {"type": "number"}}}'),
    ('RoutingDecision', 'Routing decision made', '{"type": "object", "properties": {"from_node": {"type": "string"}, "routing_key": {"type": "string"}, "to_node": {"type": "string"}}}'),
    ('ErrorOccurred', 'Error occurred during execution', '{"type": "object", "properties": {"node_name": {"type": "string"}, "error_message": {"type": "string"}, "error_type": {"type": "string"}}}'),
    ('WorkflowCompleted', 'Workflow execution completed', '{"type": "object", "properties": {"final_node": {"type": "string"}, "final_outcome": {"type": "string"}, "total_steps": {"type": "number"}}}'),
    ('WorkflowFailed', 'Workflow execution failed', '{"type": "object", "properties": {"final_node": {"type": "string"}, "failure_reason": {"type": "string"}}}'),
    ('MetadataUpdated', 'Metadata updated during execution', '{"type": "object", "properties": {"key": {"type": "string"}, "value": {"type": "object"}}}')
ON CONFLICT (name) DO NOTHING;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_events_stream_id ON events(stream_id);
CREATE INDEX IF NOT EXISTS idx_events_event_type ON events(event_type);
CREATE INDEX IF NOT EXISTS idx_events_created_at ON events(created_at);
CREATE INDEX IF NOT EXISTS idx_events_stream_version ON events(stream_id, stream_version);

-- JSONB indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_events_data_correlation_id ON events USING GIN ((event_data->>'correlation_id'));
CREATE INDEX IF NOT EXISTS idx_events_data_node_name ON events USING GIN ((event_data->>'node_name'));
CREATE INDEX IF NOT EXISTS idx_events_data_success ON events USING GIN ((event_data->>'success'));
CREATE INDEX IF NOT EXISTS idx_events_data_final_outcome ON events USING GIN ((event_data->>'final_outcome'));

-- Comments for documentation
COMMENT ON TABLE events IS 'Event store for workflow execution history';
COMMENT ON TABLE event_types IS 'Registry of valid event types and their schemas';
COMMENT ON COLUMN events.stream_id IS 'Unique identifier for the workflow execution stream';
COMMENT ON COLUMN events.stream_version IS 'Sequence number within the stream (starts at 1)';
COMMENT ON COLUMN events.event_data IS 'JSON payload containing the event data';
COMMENT ON COLUMN events.metadata IS 'Additional metadata like timestamps, step numbers, etc.';
