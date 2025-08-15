import { AnyDecisionNodeConfig } from "../nodes";

    // Define the complete workflow with terminal nodes
    export const commonTree: AnyDecisionNodeConfig[] = [
        {
            name: "IsLabeledNode",
            metadata: {
                description: "Check if address is labeled in product system",
                stage: "product_validation",
            },
            branches: {
                labeled: "IsInAssassinNode",
                not_labeled: "DnlTrueNode",
                terminate: "DnlFalseNode"
            },
        }, {
            name: "IsInAssassinNode",
            metadata: {
                description: "Check if address is in assassin list",
                stage: "assassin_validation",
            },
            branches: {
                in_assassin_list: "DnlTrueNode",
                not_in_assassin_list: "DnlFalseNode",
                terminate: "ErrorHandlerNode"
            }
        },
        {
            name: "DnlTrueNode",
            branches: {}, // Terminal node - no branches
            metadata: {
                description: "should set DNL true",
                stage: "final",
                outcome: "dnl_true"
            }
        },        
        {
            name: "DnlFalseNode",
            metadata: {
                description: "should set DNL false",
                stage: "final",
                outcome: "dnl_false"
            },
            branches: {}, // Terminal node - no branches
        },
        {
            name: "ErrorHandlerNode",
            metadata: {
                description: "Terminal node that handles workflow errors",
                stage: "error_handling",
                outcome: "error"
            },
            branches: {}, // Terminal node - no branches
        }
    ];