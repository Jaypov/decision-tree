import { PoolClient } from 'pg';
import { Database } from './database';
import { WorkflowResult, ExecutionStep } from '../types';

// Event types for decision tree workflows
export const EVENT_TYPES = {
  WORKFLOW_STARTED: 'WorkflowStarted',
  NODE_EXECUTED: 'NodeExecuted',
  NODE_FAILED: 'NodeFailed',
  ROUTING_DECISION: 'RoutingDecision',
  WORKFLOW_COMPLETED: 'WorkflowCompleted',
  WORKFLOW_FAILED: 'WorkflowFailed',
  ERROR_OCCURRED: 'ErrorOccurred',
  METADATA_UPDATED: 'MetadataUpdated'
} as const;

export type EventType = typeof EVENT_TYPES[keyof typeof EVENT_TYPES];

// Base event interface
export interface Event {
  id?: number;
  stream_id: string; // workflow correlation_id
  stream_version: number;
  event_type: EventType;
  event_data: Record<string, any>;
  metadata?: Record<string, any>;
  created_at?: Date;
}

// Specific event interfaces
export interface WorkflowStartedEvent extends Event {
  event_type: 'WorkflowStarted';
  event_data: {
    correlation_id: string;
    start_node: string;
    input_claim_id: string;
    tree_name?: string;
    tree_version?: number;
  };
}

export interface NodeExecutedEvent extends Event {
  event_type: 'NodeExecuted';
  event_data: {
    node_name: string;
    node_type: string;
    duration_ms: number;
    success: boolean;
    routing_key?: string;
    next_node?: string;
    reason_for_routing?: string;
    input_data?: any;
    output_data?: any;
  };
}

export interface RoutingDecisionEvent extends Event {
  event_type: 'RoutingDecision';
  event_data: {
    from_node: string;
    routing_key: string;
    to_node?: string;
    reason: string;
    decision_factors?: Record<string, any>;
  };
}

export interface ErrorOccurredEvent extends Event {
  event_type: 'ErrorOccurred';
  event_data: {
    node_name: string;
    error_message: string;
    error_type: string;
    error_details?: any;
    stack_trace?: string;
  };
}

export interface WorkflowCompletedEvent extends Event {
  event_type: 'WorkflowCompleted';
  event_data: {
    final_node: string;
    final_outcome: string;
    total_steps: number;
    total_duration_ms: number;
    success: boolean;
  };
}

export interface MetadataUpdatedEvent extends Event {
  event_type: 'MetadataUpdated';
  event_data: {
    key: string;
    value: any;
    previous_value?: any;
    context?: string;
  };
}

export type WorkflowEvent = 
  | WorkflowStartedEvent 
  | NodeExecutedEvent 
  | RoutingDecisionEvent 
  | ErrorOccurredEvent 
  | WorkflowCompletedEvent 
  | MetadataUpdatedEvent;

// Event store interface
export interface IEventStore {
  appendEvent(streamId: string, event: Omit<Event, 'id' | 'stream_id' | 'stream_version' | 'created_at'>): Promise<number>;
  getEvents(streamId: string): Promise<Event[]>;
  queryEvents(filters: EventQueryFilters): Promise<Event[]>;
  getStreamVersion(streamId: string): Promise<number>;
  getEventCount(streamId: string): Promise<number>;
}

// Event query filters
export interface EventQueryFilters {
  eventType?: EventType;
  streamId?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
  customFilters?: Record<string, any>;
}

export class EventStore implements IEventStore {
  constructor(private db: Database) {}

  /**
   * Append an event to a stream
   */
  async appendEvent(
    streamId: string, 
    event: Omit<Event, 'id' | 'stream_id' | 'stream_version' | 'created_at'>
  ): Promise<number> {
    return this.db.transaction(async (client) => {
      // Get current stream version
      const versionResult = await client.query(
        'SELECT COALESCE(MAX(stream_version), 0) + 1 as next_version FROM events WHERE stream_id = $1',
        [streamId]
      );
      
      const nextVersion = versionResult.rows[0].next_version;
      
      // Insert the event
      const result = await client.query(
        `INSERT INTO events (stream_id, stream_version, event_type, event_data, metadata)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [
          streamId,
          nextVersion,
          event.event_type,
          event.event_data,
          event.metadata || {}
        ]
      );
      
      return result.rows[0].id;
    });
  }

  /**
   * Get all events for a stream in order
   */
  async getEvents(streamId: string): Promise<Event[]> {
    const result = await this.db.query(
      'SELECT * FROM events WHERE stream_id = $1 ORDER BY stream_version',
      [streamId]
    );
    
    return result.rows.map(row => ({
      ...row,
      created_at: row.created_at
    }));
  }

  /**
   * Query events with filters
   */
  async queryEvents(filters: EventQueryFilters): Promise<Event[]> {
    let query = 'SELECT * FROM events WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (filters.eventType) {
      query += ` AND event_type = $${paramIndex++}`;
      params.push(filters.eventType);
    }

    if (filters.streamId) {
      query += ` AND stream_id = $${paramIndex++}`;
      params.push(filters.streamId);
    }

    if (filters.startDate) {
      query += ` AND created_at >= $${paramIndex++}`;
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      query += ` AND created_at <= $${paramIndex++}`;
      params.push(filters.endDate);
    }

    // Add custom filters for JSONB fields
    if (filters.customFilters) {
      for (const [key, value] of Object.entries(filters.customFilters)) {
        if (typeof value === 'object' && value !== null) {
          // Handle range queries
          if ('$gte' in value || '$lte' in value) {
            if (value.$gte) {
              query += ` AND event_data->>'${key}' >= $${paramIndex++}`;
              params.push(value.$gte);
            }
            if (value.$lte) {
              query += ` AND event_data->>'${key}' <= $${paramIndex++}`;
              params.push(value.$lte);
            }
          }
        } else {
          // Handle exact matches
          query += ` AND event_data->>'${key}' = $${paramIndex++}`;
          params.push(value);
        }
      }
    }

    query += ' ORDER BY created_at DESC';

    if (filters.limit) {
      query += ` LIMIT $${paramIndex++}`;
      params.push(filters.limit);
    }

    if (filters.offset) {
      query += ` OFFSET $${paramIndex++}`;
      params.push(filters.offset);
    }

    const result = await this.db.query(query, params);
    return result.rows.map(row => ({
      ...row,
      created_at: row.created_at
    }));
  }

  /**
   * Get current version of a stream
   */
  async getStreamVersion(streamId: string): Promise<number> {
    const result = await this.db.query(
      'SELECT COALESCE(MAX(stream_version), 0) as version FROM events WHERE stream_id = $1',
      [streamId]
    );
    
    return result.rows[0].version;
  }

  /**
   * Get event count for a stream
   */
  async getEventCount(streamId: string): Promise<number> {
    const result = await this.db.query(
      'SELECT COUNT(*) as count FROM events WHERE stream_id = $1',
      [streamId]
    );
    
    return parseInt(result.rows[0].count);
  }

  /**
   * Check if a stream exists
   */
  async streamExists(streamId: string): Promise<boolean> {
    const result = await this.db.query(
      'SELECT EXISTS(SELECT 1 FROM events WHERE stream_id = $1)',
      [streamId]
    );
    
    return result.rows[0].exists;
  }
}
