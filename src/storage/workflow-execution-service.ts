import { EventStore, WorkflowEvent, EVENT_TYPES } from './event-store';
import { WorkflowResult, ExecutionStep } from '../types';
import { ClaimEntity } from '../types/entity/claim.entity';

export interface WorkflowExecutionSummary {
  correlation_id: string;
  start_node: string;
  final_node: string;
  final_outcome: string;
  total_steps: number;
  total_duration_ms: number;
  success: boolean;
  started_at: Date;
  completed_at: Date;
  tree_name?: string;
  tree_version?: number;
}

export interface WorkflowStepDetail {
  step_number: number;
  node_name: string;
  node_type: string;
  duration_ms: number;
  timestamp: Date;
  success: boolean;
  routing_key?: string;
  next_node?: string;
  reason_for_routing?: string;
  input_data?: any;
  output_data?: any;
  errors?: Array<{
    message: string;
    type: string;
    details?: any;
  }>;
}

export interface ReconstructedWorkflow {
  summary: WorkflowExecutionSummary;
  steps: WorkflowStepDetail[];
  events: WorkflowEvent[];
}

export class WorkflowExecutionService {
  constructor(private eventStore: EventStore) {}

  /**
   * Record a complete workflow execution using events
   */
  async recordWorkflowExecution(
    correlationId: string,
    startNode: string,
    workflowResult: WorkflowResult,
    input: ClaimEntity,
    treeName?: string,
    treeVersion?: number
  ): Promise<void> {
    const startTime = new Date();
    
    // Record workflow start
    await this.eventStore.appendEvent(correlationId, {
      event_type: EVENT_TYPES.WORKFLOW_STARTED,
      event_data: {
        correlation_id: correlationId,
        start_node: startNode,
        input_claim_id: input.metadata.correlationId,
        tree_name: treeName,
        tree_version: treeVersion
      },
      metadata: {
        timestamp: startTime.toISOString(),
        input_data: input
      }
    });

    // Record each execution step
    for (let i = 0; i < workflowResult.executionPath.length; i++) {
      const step = workflowResult.executionPath[i];
      const stepStartTime = new Date(step.timestamp);
      
      // Record node execution
      await this.eventStore.appendEvent(correlationId, {
        event_type: EVENT_TYPES.NODE_EXECUTED,
        event_data: {
          node_name: step.nodeName,
          node_type: step.nodeType,
          duration_ms: step.duration,
          success: step.result.success,
          routing_key: step.result.routingKey,
          next_node: step.result.nextNode,
          reason_for_routing: step.result.reasonForRouting,
          input_data: step.result.data,
          output_data: step.result.metadata
        },
        metadata: {
          timestamp: stepStartTime.toISOString(),
          step_number: i + 1
        }
      });

      // Record routing decision if applicable
      if (step.result.routingKey) {
        await this.eventStore.appendEvent(correlationId, {
          event_type: EVENT_TYPES.ROUTING_DECISION,
          event_data: {
            from_node: step.nodeName,
            routing_key: step.result.routingKey,
            to_node: step.result.nextNode,
            reason: step.result.reasonForRouting,
            decision_factors: step.result.metadata
          },
          metadata: {
            timestamp: stepStartTime.toISOString(),
            step_number: i + 1
          }
        });
      }

      // Record errors if any
      if (step.result.errors && step.result.errors.length > 0) {
        for (const error of step.result.errors) {
          const errorMessage = typeof error === 'string' ? error : error.message || 'Unknown error';
          const errorType = typeof error === 'string' ? 'string_error' : 'object_error';
          const errorDetails = typeof error === 'string' ? null : {
            name: error.name,
            stack: error.stack,
            ...error
          };

          await this.eventStore.appendEvent(correlationId, {
            event_type: EVENT_TYPES.ERROR_OCCURRED,
            event_data: {
              node_name: step.nodeName,
              error_message: errorMessage,
              error_type: errorType,
              error_details: errorDetails
            },
            metadata: {
              timestamp: stepStartTime.toISOString(),
              step_number: i + 1
            }
          });
        }
      }
    }

    // Record workflow completion
    const endTime = new Date();
    const totalDuration = endTime.getTime() - startTime.getTime();
    
    await this.eventStore.appendEvent(correlationId, {
      event_type: EVENT_TYPES.WORKFLOW_COMPLETED,
      event_data: {
        final_node: workflowResult.finalNode,
        final_outcome: workflowResult.finalDecisionReasons[workflowResult.finalDecisionReasons.length - 1] || 'unknown',
        total_steps: workflowResult.totalSteps,
        total_duration_ms: totalDuration,
        success: workflowResult.completed
      },
      metadata: {
        timestamp: endTime.toISOString(),
        final_decision_reasons: workflowResult.finalDecisionReasons
      }
    });
  }

  /**
   * Reconstruct a complete workflow execution from events
   */
  async reconstructWorkflow(correlationId: string): Promise<ReconstructedWorkflow | null> {
    const events = await this.eventStore.getEvents(correlationId);
    
    if (events.length === 0) {
      return null;
    }

    // Find start and completion events
    const startEvent = events.find(e => e.event_type === EVENT_TYPES.WORKFLOW_STARTED);
    const completionEvent = events.find(e => e.event_type === EVENT_TYPES.WORKFLOW_COMPLETED);
    
    if (!startEvent || !completionEvent) {
      throw new Error('Incomplete workflow: missing start or completion event');
    }

    // Build summary
    const summary: WorkflowExecutionSummary = {
      correlation_id: correlationId,
      start_node: startEvent.event_data.start_node,
      final_node: completionEvent.event_data.final_node,
      final_outcome: completionEvent.event_data.final_outcome,
      total_steps: completionEvent.event_data.total_steps,
      total_duration_ms: completionEvent.event_data.total_duration_ms,
      success: completionEvent.event_data.success,
      started_at: startEvent.created_at!,
      completed_at: completionEvent.created_at!,
      tree_name: startEvent.event_data.tree_name,
      tree_version: startEvent.event_data.tree_version
    };

    // Reconstruct steps from events
    const stepsMap = new Map<number, WorkflowStepDetail>();
    
    events.forEach(event => {
      if (event.event_type === EVENT_TYPES.NODE_EXECUTED) {
        const stepNumber = event.metadata?.step_number || 0;
        
        if (!stepsMap.has(stepNumber)) {
          stepsMap.set(stepNumber, {
            step_number: stepNumber,
            node_name: event.event_data.node_name,
            node_type: event.event_data.node_type,
            duration_ms: event.event_data.duration_ms,
            timestamp: event.created_at!,
            success: event.event_data.success,
            routing_key: event.event_data.routing_key,
            next_node: event.event_data.next_node,
            reason_for_routing: event.event_data.reason_for_routing,
            input_data: event.event_data.input_data,
            output_data: event.event_data.output_data,
            errors: []
          });
        }
      }
      
      if (event.event_type === EVENT_TYPES.ERROR_OCCURRED) {
        const stepNumber = event.metadata?.step_number || 0;
        const step = stepsMap.get(stepNumber);
        
        if (step) {
          step.errors = step.errors || [];
          step.errors.push({
            message: event.event_data.error_message,
            type: event.event_data.error_type,
            details: event.event_data.error_details
          });
        }
      }
    });

    // Convert to array and sort by step number
    const steps = Array.from(stepsMap.values()).sort((a, b) => a.step_number - b.step_number);

    return {
      summary,
      steps,
      events
    };
  }

  /**
   * Get workflow execution summary (fast query)
   */
  async getWorkflowSummary(correlationId: string): Promise<WorkflowExecutionSummary | null> {
    const events = await this.eventStore.queryEvents({
      streamId: correlationId,
      eventType: EVENT_TYPES.WORKFLOW_COMPLETED,
      limit: 1
    });

    if (events.length === 0) {
      return null;
    }

    const completionEvent = events[0];
    const startEvents = await this.eventStore.queryEvents({
      streamId: correlationId,
      eventType: EVENT_TYPES.WORKFLOW_STARTED,
      limit: 1
    });

    const startEvent = startEvents[0];
    
    return {
      correlation_id: correlationId,
      start_node: startEvent.event_data.start_node,
      final_node: completionEvent.event_data.final_node,
      final_outcome: completionEvent.event_data.final_outcome,
      total_steps: completionEvent.event_data.total_steps,
      total_duration_ms: completionEvent.event_data.total_duration_ms,
      success: completionEvent.event_data.success,
      started_at: startEvent.created_at!,
      completed_at: completionEvent.created_at!,
      tree_name: startEvent.event_data.tree_name,
      tree_version: startEvent.event_data.tree_version
    };
  }

  /**
   * Get all workflow summaries with filtering
   */
  async getWorkflowSummaries(filters: {
    startDate?: Date;
    endDate?: Date;
    success?: boolean;
    treeName?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<WorkflowExecutionSummary[]> {
    const customFilters: Record<string, any> = {};
    
    if (filters.success !== undefined) {
      customFilters.success = filters.success;
    }
    
    if (filters.treeName) {
      customFilters.tree_name = filters.treeName;
    }

    const events = await this.eventStore.queryEvents({
      eventType: EVENT_TYPES.WORKFLOW_COMPLETED,
      startDate: filters.startDate,
      endDate: filters.endDate,
      customFilters,
      limit: filters.limit,
      offset: filters.offset
    });

    // Get unique correlation IDs and fetch summaries
    const correlationIds = [...new Set(events.map(e => e.stream_id))];
    const summaries = await Promise.all(
      correlationIds.map(id => this.getWorkflowSummary(id))
    );

    return summaries.filter((s): s is WorkflowExecutionSummary => s !== null);
  }

  /**
   * Get analytics data from events
   */
  async getWorkflowAnalytics(startDate: Date, endDate: Date) {
    const nodeExecutions = await this.eventStore.queryEvents({
      eventType: EVENT_TYPES.NODE_EXECUTED,
      startDate,
      endDate
    });

    // Aggregate by node
    const nodeStats = new Map<string, {
      total_executions: number;
      successful_executions: number;
      failed_executions: number;
      total_duration_ms: number;
      min_duration_ms: number;
      max_duration_ms: number;
    }>();

    nodeExecutions.forEach(event => {
      const nodeName = event.event_data.node_name;
      const duration = event.event_data.duration_ms;
      const success = event.event_data.success;

      if (!nodeStats.has(nodeName)) {
        nodeStats.set(nodeName, {
          total_executions: 0,
          successful_executions: 0,
          failed_executions: 0,
          total_duration_ms: 0,
          min_duration_ms: duration,
          max_duration_ms: duration
        });
      }

      const stats = nodeStats.get(nodeName)!;
      stats.total_executions++;
      stats.total_duration_ms += duration;
      
      if (success) {
        stats.successful_executions++;
      } else {
        stats.failed_executions++;
      }

      stats.min_duration_ms = Math.min(stats.min_duration_ms, duration);
      stats.max_duration_ms = Math.max(stats.max_duration_ms, duration);
    });

    // Convert to array and calculate averages
    return Array.from(nodeStats.entries()).map(([nodeName, stats]) => ({
      node_name: nodeName,
      ...stats,
      avg_duration_ms: Math.round(stats.total_duration_ms / stats.total_executions),
      success_rate: (stats.successful_executions / stats.total_executions) * 100
    })).sort((a, b) => b.total_executions - a.total_executions);
  }

  /**
   * Get error analysis from events
   */
  async getErrorAnalysis(startDate: Date, endDate: Date) {
    const errorEvents = await this.eventStore.queryEvents({
      eventType: EVENT_TYPES.ERROR_OCCURRED,
      startDate,
      endDate
    });

    // Aggregate by error type
    const errorStats = new Map<string, {
      error_count: number;
      affected_nodes: Set<string>;
      affected_workflows: Set<string>;
    }>();

    errorEvents.forEach(event => {
      const errorType = event.event_data.error_type;
      const nodeName = event.event_data.node_name;
      const workflowId = event.stream_id;

      if (!errorStats.has(errorType)) {
        errorStats.set(errorType, {
          error_count: 0,
          affected_nodes: new Set(),
          affected_workflows: new Set()
        });
      }

      const stats = errorStats.get(errorType)!;
      stats.error_count++;
      stats.affected_nodes.add(nodeName);
      stats.affected_workflows.add(workflowId);
    });

    // Convert to array
    return Array.from(errorStats.entries()).map(([errorType, stats]) => ({
      error_type: errorType,
      error_count: stats.error_count,
      affected_nodes: Array.from(stats.affected_nodes),
      affected_workflows_count: stats.affected_workflows.size
    })).sort((a, b) => b.error_count - a.error_count);
  }
}
