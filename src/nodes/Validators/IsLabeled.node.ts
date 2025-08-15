import { NodeContext, NodeResult } from "../../types";
import { BaseNode } from "../Base.node";

export class IsLabeledNode implements BaseNode {
    readonly name = this.constructor.name;
    readonly description = "Check if address is labeled in product system";
    readonly routingKeys = ["labeled", "not_labeled", "terminate"] as const;
    readonly nodeType = "validator";
    
    async execute(context: NodeContext): Promise<NodeResult> {
        try {
            // Simulate API call to check if address is labeled
            const isLabeled = await this.checkProductSystem(context.input.data.address);
            
            if (isLabeled) {
                return {
                    routingKey: "labeled",
                    success: true,
                    // data: context.input,
                    errors: [],
                    metadata: { 
                        // ...context.currentNode.metadata, 
                        claimParamsUsed: {
                            checkedAddress: context.input.data.address,
                        },                        
                        apiResponsesnapshot: { 
                            usdt_amount: 10000 
                        }
                    },
                    reasonForRouting: "Address in product was the same as the address in the claim"
                };
            } else {
                return {
                    routingKey: "not_labeled",
                    success: true,
                    // data: context.input,
                    errors: [],
                    metadata: { 
                        // ...context.currentNode.metadata, 
                        claimParamsUsed: {
                            checkedAddress: context.input.data.address,
                        },                        
                        apiResponsesnapshot: { 
                            usdt_amount: 10000 
                        }
                    },
                    reasonForRouting: "Address in product was not the same as the address in the claim"
                };
            }
        } catch (error) {
            return {
                success: false,
                routingKey: "terminate",
                // data: context.input,
                errors: [error],
                metadata: { 
                    ...context.currentNode.metadata, 
                    claimParamsUsed: {
                        checkedAddress: context.input.data.address,
                    },                        
                    apiResponsesnapshot: { 
                        usdt_amount: 10000 
                    }
                },
                reasonForRouting: "Error in product system check"
            };
        }
    }
    
    private async checkProductSystem(address: string): Promise<boolean> {
        // This would be your actual API call
        // For now, just simulate it
        await new Promise(resolve => setTimeout(resolve, 100));
        // return address.includes("labeled"); // Simple logic for demo
        return true;
    }
}
