import { BaseNode } from "../Base.node";
import { NodeContext, NodeResult } from "../../types";

export class DnlFalseNode implements BaseNode {
    readonly name = "DnlFalseNode";
    readonly description = "Terminal node that sets DNL false";
    readonly routingKeys = ["exit"] as const;
    readonly nodeType = "terminal";
    
    async execute(context: NodeContext): Promise<NodeResult> {
        return {
            success: true,
            // data: context.input,
            errors: [],
            metadata: { 
                workflowCompleted: true,
                finalOutcome: "dnl_false",
                dnlFalseAt: new Date().toISOString(),
                claimId: context.input.metadata.correlationId,
                reason: "Address is not in assassin list"
            },
            routingKey: "exit",
            reasonForRouting: "Successfully decided DNL should be false"
        };
    }
}
