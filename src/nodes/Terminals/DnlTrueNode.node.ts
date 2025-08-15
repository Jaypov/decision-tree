import { BaseNode } from "../Base.node";
import { NodeContext, NodeResult } from "../../types";

export class DnlTrueNode implements BaseNode {
    readonly name = "DnlTrueNode";
    readonly description = "Terminal node that sets DNL true";
    readonly routingKeys = ["exit"] as const;
    readonly nodeType = "terminal";
    
    async execute(context: NodeContext): Promise<NodeResult> {
        return {
            success: true,
            data: context.input,
            errors: [],
            metadata: { 
                workflowCompleted: true,
                finalOutcome: "dnl_true",
                dnlTrueAt: new Date().toISOString(),
                claimId: context.input.metadata.correlationId,
                reason: "Address is in assassin list"
            },
            routingKey: "exit",
            reasonForRouting: "Successfully decided DNL should be true"
        };
    }
}
