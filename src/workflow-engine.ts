import { DecisionNodeConfig, NodeContext, WorkflowResult, ExecutionStep, NodeResult } from "./types";
import { NodeRegistry } from "./registry";
import { ClaimEntity } from "./types/entity/claim.entity";
import { AnyDecisionNodeConfig } from "./nodes";

// Helper function to create execution context
function createContext(
    currentNodeName: string,
    currentNodeMetadata: Record<string, unknown>,
    executionPath: ExecutionStep[],
    input: ClaimEntity,
    correlationId: string = `wf-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
): NodeContext {
    return {
        input,  
        currentNode: {
            name: currentNodeName,
            metadata: currentNodeMetadata
        },
        execution: {
            correlationId,
            stepCount: executionPath.length + 1,
            visitedNodes: executionPath.map(step => step.nodeName),
            executionId: correlationId
        }
    };
}

// Main workflow execution function
export async function executeWorkflow(
    tree: AnyDecisionNodeConfig[],
    registry: NodeRegistry,
    startNode: string,
    input: ClaimEntity
): Promise<WorkflowResult> {
    const executionPath: ExecutionStep[] = [];
    const startTime = Date.now();
    let currentNodeName = startNode;
    
    while (currentNodeName) {
        const stepStartTime = Date.now();
        
        // Get node config and instance
        const nodeConfig = tree.find(config => config.name === currentNodeName);
        const node = registry.get(currentNodeName);
        
        if (!nodeConfig || !node) {
            throw new Error(`Node not found in tree config or registry: ${currentNodeName}`);
        }
        
        // Execute the node
        const context = createContext(currentNodeName, {}, executionPath, input);
        const result = await node.execute(context);
        const stepDuration = Date.now() - stepStartTime;
        
        // Check if this is a terminal node (no branches)
        if (!nodeConfig.branches || Object.keys(nodeConfig.branches).length === 0) {
            //@ts-ignore
            const finalStep: ExecutionStep = {
                nodeName: currentNodeName,
                description: node.description,
                nodeType: node.nodeType,
                avaliableRoutingKeys: node.routingKeys as string[],
                timestamp: new Date(),
                duration: stepDuration,
                result: { nextNode: null, ...result }
            };
            
            executionPath.push(finalStep);
            
            return {
                completed: true,
                finalNode: currentNodeName,
                finalDecisionReasons: executionPath.map(step => step.result.reasonForRouting),
                visitedNodes: executionPath.map(step => step.nodeName),
                totalSteps: executionPath.length,
                duration: Date.now() - startTime,
                executionPath
            };
        }
        
        // Get next node based on routing key
        if (!result.routingKey) {
            throw new Error(`Node ${currentNodeName} did not return a routing key`);
        }
        
        const branches = nodeConfig.branches as Record<string, string>;
        const nextNodeName = branches[result.routingKey];
        if (!nextNodeName) {
            throw new Error(`No branch found for routing key: ${result.routingKey}`);
        }
        
        // Record this execution step
        const step: ExecutionStep = {
            nodeName: currentNodeName,
            description: node.description,
            nodeType: node.nodeType,
            avaliableRoutingKeys: node.routingKeys as string[],
            timestamp: new Date(),
            duration: stepDuration,
            result: { nextNode: nextNodeName, ...result }
        };
        
        executionPath.push(step);
        currentNodeName = nextNodeName;
    }
    
    throw new Error("Workflow execution failed");
}

// Utility functions for analyzing workflow results
export function analyzeWorkflowResult(result: WorkflowResult) {
    return {
        // Basic metrics
        totalSteps: result.totalSteps,
        totalDuration: result.duration,
        averageStepTime: result.duration / result.totalSteps,
        
        // Path analysis
        executionPath: result.executionPath.map(step => step.nodeName).join(" → "),
        
        // Performance analysis
        slowestStep: result.executionPath.reduce((slowest, current) => 
            current.duration > slowest.duration ? current : slowest
        ),
        fastestStep: result.executionPath.reduce((fastest, current) => 
            current.duration < fastest.duration ? current : fastest
        ),
        
        // Success analysis
        successfulSteps: result.executionPath.filter(step => step.result.success).length,
        failedSteps: result.executionPath.filter(step => !step.result.success).length,
        
        // Timeline
        timeline: result.executionPath.map(step => ({
            node: step.nodeName,
            time: step.timestamp,
            duration: step.duration,
            avaliableRoutingKeys: step.avaliableRoutingKeys,
            nextNode: step.result.nextNode
        }))
    };
}

// Function to create a simple mock ClaimEntity for testing
export function createMockClaimEntity(
    address: string = "test-address",
    category: string = "test-category"
): ClaimEntity {
    return new ClaimEntity({
        metadata: {
            correlationId: `test-${Date.now()}`,
            domainObjectVersion: 1,
            dataProvider: "test-provider",
            sourceDataType: "API" as any,
            sourceDataService: "test-service",
            sourceApplication: "test-app"
        },
        data: {
            address,
            category
        },
        evidence: []
    });
}
