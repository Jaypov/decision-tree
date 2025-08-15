import { BaseNode } from "../nodes/Base.node";
import { ClaimEntity } from "./entity/claim.entity";

export interface NodeContext {
    // Core data
    input: ClaimEntity;
  
    // Node context
    currentNode: {
      name: string;
      metadata: Record<string, unknown>;
    };
  
    // Execution context
    execution: {
      correlationId: string;
      stepCount: number;
      visitedNodes: string[];
      executionId: string;
    };
}

export interface NodeResult {
    success: boolean;
    data?: ClaimEntity;
    errors: any;
    metadata: any;
    routingKey?: string; // The key that determines which branch to take
    reasonForRouting: string;    
}

// Helper type that extracts routing keys from any node
export type ExtractRoutingKeys<T extends { routingKeys: readonly string[] }> = T['routingKeys'][number];

// Generic config that automatically infers routing keys from the node type
export type DecisionNodeConfig<TNode extends BaseNode> = {
    name: TNode['name'];
    branches: Record<ExtractRoutingKeys<TNode>, string>;
    metadata?: Record<string, unknown>;
}

// Special config for terminal nodes (nodes with no branches)
export type TerminalNodeConfig = {
    name: string;
    branches: Record<string, never>; // Empty record
    metadata?: Record<string, unknown>;
}

// This creates a discriminated union where each config maintains its name-to-branches connection
export type CreateDiscriminatedConfig<TNodes extends Record<string, BaseNode>> = {
    [K in keyof TNodes]: {
        name: K;
        branches: Record<ExtractRoutingKeys<TNodes[K]>, string>;
        metadata?: Record<string, unknown>;
    };
}[keyof TNodes];

// New workflow execution types
export interface ExecutionStep {
    nodeName: string;
    description: string;
    nodeType: "validator" | "router" | "terminal";
    avaliableRoutingKeys: string[];        
    result: NodeResult & { nextNode: string | null };
    timestamp: Date;
    duration: number;
}

export interface WorkflowResult {
    completed: boolean;
    finalNode: string;
    finalDecisionReasons: string[];
    visitedNodes: string[];
    executionPath: ExecutionStep[];
    totalSteps: number;
    duration: number;
}
