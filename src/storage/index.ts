export { Database, DatabaseConfig, defaultConfig } from './database';
export { 
  EventStore, 
  IEventStore,
  Event,
  EventType,
  WorkflowEvent,
  WorkflowStartedEvent,
  NodeExecutedEvent,
  RoutingDecisionEvent,
  ErrorOccurredEvent,
  WorkflowCompletedEvent,
  MetadataUpdatedEvent,
  EventQueryFilters,
  EVENT_TYPES
} from './event-store';
export {
  WorkflowExecutionService,
  WorkflowExecutionSummary,
  WorkflowStepDetail,
  ReconstructedWorkflow
} from './workflow-execution-service';

// Re-export the schema for easy access
export { default as schema } from './schema.sql';
