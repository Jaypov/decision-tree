# Event Sourcing Storage for Decision Tree Workflows

This module provides an event sourcing implementation using PostgreSQL for complete workflow execution audit trails.

## Features

- **Event Sourcing**: Store complete history of what happened, not just current state
- **Complete Audit Trail**: Every decision, routing choice, and error is recorded as an event
- **Replay Capability**: Reconstruct any point in time or replay entire workflows
- **Debugging Friendly**: Step through execution like a debugger
- **Analytics Ready**: Built-in queries for performance analysis and error tracking
- **Compliance Ready**: Full traceability for auditing and regulatory requirements

## Database Schema

### Tables

1. **`events`** - Event store for all workflow execution events
2. **`event_types`** - Registry of valid event types and their schemas

### Event Types

- **`WorkflowStarted`** - Workflow execution begins
- **`NodeExecuted`** - Node execution completes
- **`RoutingDecision`** - Routing decision made
- **`ErrorOccurred`** - Error during execution
- **`WorkflowCompleted`** - Workflow execution completes
- **`WorkflowFailed`** - Workflow execution fails
- **`MetadataUpdated`** - Metadata changes during execution

### Key Benefits

- **Complete History**: Every decision and action is recorded
- **Replay Capability**: Reconstruct any point in time
- **Debugging**: Step through execution like a debugger
- **Compliance**: Full traceability for auditing
- **Analytics**: Rich data for performance analysis

## Setup

### 1. Install Dependencies

```bash
npm install pg
npm install --save-dev @types/pg
```

### 2. Environment Variables

```bash
DB_HOST=localhost
DB_PORT=5432
DB_NAME=decision_tree
DB_USER=postgres
DB_PASSWORD=your_password
DB_MAX_CONNECTIONS=20
```

### 3. Initialize Database

```typescript
import { setupDatabase } from './storage/setup';

// Run once to create tables
await setupDatabase();
```

## Usage

### Basic Event Sourcing

```typescript
import { Database, EventStore, WorkflowExecutionService } from './storage';

// Create database connection
const db = new Database({
  host: 'localhost',
  port: 5432,
  database: 'decision_tree',
  user: 'postgres',
  password: 'your_password'
});

// Create event store and execution service
const eventStore = new EventStore(db);
const executionService = new WorkflowExecutionService(eventStore);

// Record workflow execution (automatically creates events)
await executionService.recordWorkflowExecution(
  'correlation-123',
  'StartNode',
  workflowResult,
  inputClaim,
  'fraud-detection-v1'
);
```

### Retrieving and Reconstructing Data

```typescript
// Reconstruct complete workflow execution from events
const workflow = await executionService.reconstructWorkflow('correlation-123');

// Get workflow summary (fast query)
const summary = await executionService.getWorkflowSummary('correlation-123');

// Get filtered workflow summaries
const summaries = await executionService.getWorkflowSummaries({
  startDate: new Date('2024-01-01'),
  endDate: new Date('2024-12-31'),
  success: true,
  limit: 100
});
```

### Analytics and Insights

```typescript
// Get performance analytics from events
const analytics = await executionService.getWorkflowAnalytics(
  new Date('2024-01-01'),
  new Date('2024-12-31')
);

// Get error analysis from events
const errorAnalysis = await executionService.getErrorAnalysis(
  new Date('2024-01-01'),
  new Date('2024-12-31')
);

// Query specific events
const nodeExecutions = await eventStore.queryEvents({
  eventType: 'NodeExecuted',
  startDate: new Date('2024-01-01'),
  customFilters: { 'success': false }
});
```

## Integration with Workflow Engine

To automatically record workflow executions using event sourcing, modify your workflow engine:

```typescript
import { WorkflowExecutionService } from './storage';

export async function executeWorkflow(
  tree: AnyDecisionNodeConfig[],
  registry: NodeRegistry,
  startNode: string,
  input: ClaimEntity,
  executionService?: WorkflowExecutionService // Optional event recording
): Promise<WorkflowResult> {
  const result = await executeWorkflowInternal(/* ... */);
  
  // Record execution as events if service is provided
  if (executionService) {
    await executionService.recordWorkflowExecution(
      input.metadata.correlationId,
      startNode,
      result,
      input,
      'fraud-detection-v1' // tree name
    );
  }
  
  return result;
}
```

## Event Query Examples

### Performance Analysis

```sql
-- Average execution time by node from events
SELECT 
  event_data->>'node_name' as node_name,
  AVG((event_data->>'duration_ms')::bigint) as avg_duration,
  COUNT(*) as execution_count
FROM events 
WHERE event_type = 'NodeExecuted'
GROUP BY event_data->>'node_name'
ORDER BY avg_duration DESC;
```

### Error Tracking

```sql
-- Most common error types from events
SELECT 
  event_data->>'error_type' as error_type,
  COUNT(*) as error_count
FROM events 
WHERE event_type = 'ErrorOccurred'
GROUP BY event_data->>'error_type'
ORDER BY error_count DESC;
```

### Workflow Success Rates

```sql
-- Success rate by workflow from events
SELECT 
  e1.event_data->>'start_node' as start_node,
  COUNT(DISTINCT e1.stream_id) as total_workflows,
  SUM(CASE WHEN e2.event_data->>'success' = 'true' THEN 1 ELSE 0 END) as successful,
  ROUND(
    (SUM(CASE WHEN e2.event_data->>'success' = 'true' THEN 1 ELSE 0 END)::decimal / COUNT(DISTINCT e1.stream_id)) * 100, 2
  ) as success_rate
FROM events e1
JOIN events e2 ON e1.stream_id = e2.stream_id
WHERE e1.event_type = 'WorkflowStarted' 
  AND e2.event_type = 'WorkflowCompleted'
GROUP BY e1.event_data->>'start_node';
```

## Performance Considerations

- **Event Store**: Single table design with JSONB for flexible data storage
- **Indexes**: GIN indexes on JSONB fields for fast queries
- **Streaming**: Events are stored in order within each workflow stream
- **Partitioning**: Consider partitioning by date for very large datasets
- **Archiving**: For indefinite retention, consider archiving old events to cheaper storage
- **Connection Pooling**: Uses connection pooling for efficient database connections

## Monitoring and Insights

The event sourcing system provides rich insights for monitoring:

- **Workflow Execution**: Complete audit trail of every decision and action
- **Performance Metrics**: Node execution times, success rates, and bottlenecks
- **Error Analysis**: Detailed error tracking with context and stack traces
- **Routing Decisions**: Every routing choice with reasoning and factors
- **Compliance**: Full traceability for auditing and regulatory requirements

## Key Benefits of Event Sourcing

- **Complete History**: Every decision and action is recorded as an event
- **Replay Capability**: Reconstruct any point in time or replay entire workflows
- **Debugging**: Step through execution like a debugger to understand failures
- **Analytics**: Rich data for performance analysis and optimization
- **Compliance**: Full traceability for auditing and regulatory requirements
- **Flexibility**: Easy to add new event types and data without schema changes
