import { BaseNode } from "../Base.node";
import { NodeContext, NodeResult } from "../../types";

export class ErrorHandlerNode implements BaseNode {
    readonly name = "ErrorHandlerNode";
    readonly description = "Terminal node that handles workflow errors";
    readonly routingKeys = ["exit"] as const;
    readonly nodeType = "terminal";
    
    async execute(context: NodeContext): Promise<NodeResult> {
        return {
            success: false,
            data: context.input,
            errors: ["Workflow terminated due to error"],
            metadata: { 
                workflowCompleted: true,
                finalOutcome: "error",
                errorAt: new Date().toISOString(),
                claimId: context.input.metadata.correlationId,
                errorType: "workflow_termination"
            },
            routingKey: "exit",
            reasonForRouting: "Workflow terminated due to error"
        };
    }
}
