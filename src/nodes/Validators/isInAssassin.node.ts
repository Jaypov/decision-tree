import { NodeContext, NodeResult } from "../../types";
import { BaseNode } from "../Base.node";

export class IsInAssassinNode implements BaseNode {
    readonly name = this.constructor.name;
    readonly description = "Check if address is in assassin list";
    readonly routingKeys = ["in_assassin_list", "not_in_assassin_list", "terminate"] as const;
    readonly nodeType = "validator";
    
    async execute(context: NodeContext): Promise<NodeResult> {
        try {
            throw new Error("OHhhhhh no!");
            // Simulate API call to check if address is labeled
            const isInAssassinList = await this.checkProductSystem(context.input.data.address);
            
            if (isInAssassinList) {
                return {
                    success: true,
                    data: context.input,
                    errors: [],
                    metadata: { ...context.currentNode.metadata, checkedAddress: context.input.data.address },
                    routingKey: "in_assassin_list",
                    reasonForRouting: "Address is in assassin list"
                };
            } else {
                return {
                    success: true,
                    // data: context.input,
                    errors: [],
                    metadata: { ...context.currentNode.metadata, checkedAddress: context.input.data.address },
                    routingKey: "not_in_assassin_list",
                    reasonForRouting: "Address is not in assassin list"
                };
            }
        } catch (error) {
            return {
                success: false,
                routingKey: "terminate",
                // data: context.input,
                metadata: { ...context.currentNode.metadata, checkedAddress: context.input.data.address },
                errors: [error],
                reasonForRouting: (error as Error).message || "Error in assassin list check"
            };
        }
    }
    
    private async checkProductSystem(address: string): Promise<boolean> {
        // This would be your actual API call
        // For now, just simulate it
        await new Promise(resolve => setTimeout(resolve, 100));
        return address.includes("assassin"); // Simple logic for demo
    }
}
