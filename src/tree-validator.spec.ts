import { validateTree } from './tree-validator';
import { NodeRegistry } from './registry';
import { AnyDecisionNodeConfig } from './nodes';
import { IsLabeledNode } from './nodes/Validators/IsLabeled.node';
import { IsInAssassinNode } from './nodes/Validators/isInAssassin.node';
import { DnlTrueNode } from './nodes/Terminals/DnlTrueNode.node';
import { DnlFalseNode } from './nodes/Terminals/DnlFalseNode.node';
import { ErrorHandlerNode } from './nodes/Terminals/ErrorHandler.node';

describe('TreeValidator - Cycle Detection', () => {
    let registry: NodeRegistry;

    beforeEach(() => {
        registry = new NodeRegistry();
        
        // Register the actual node instances
        registry.register('IsLabeledNode', new IsLabeledNode());
        registry.register('IsInAssassinNode', new IsInAssassinNode());
        registry.register('DnlTrueNode', new DnlTrueNode());
        registry.register('DnlFalseNode', new DnlFalseNode());
        registry.register('ErrorHandlerNode', new ErrorHandlerNode());
    });

    it('should detect circular dependency in a simple cycle', () => {
        // Create a tree where IsInAssassinNode routes back to IsLabeledNode
        // This requires modifying the actual node classes to allow this routing
        const treeWithCycle: AnyDecisionNodeConfig[] = [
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
            },
            {
                name: "IsInAssassinNode",
                metadata: {
                    description: "Check if address is in assassin list",
                    stage: "assassin_validation",
                },
                branches: {
                    in_assassin_list: "IsLabeledNode", // This creates a cycle!
                    not_in_assassin_list: "DnlFalseNode",
                    terminate: "ErrorHandlerNode"
                }
            },
            {
                name: "DnlTrueNode",
                branches: {},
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
                branches: {}
            },
            {
                name: "ErrorHandlerNode",
                metadata: {
                    description: "Terminal node that handles workflow errors",
                    stage: "error_handling",
                    outcome: "error"
                },
                branches: {}
            }
        ];

        try {
            validateTree(treeWithCycle, registry);
            fail('Expected validation to throw an error for circular dependency');
        } catch (error) {
            if (error instanceof Error) {
                console.log('🔍 Cycle Detection Error Message:');
                console.log(error.message);
                
                // Verify it contains the expected cycle information
                expect(error.message).toContain('Circular dependency detected');
                expect(error.message).toContain('IsLabeledNode');
                expect(error.message).toContain('IsInAssassinNode');
            } else {
                fail('Expected error to be an Error instance');
            }
        }
    });

    it('should pass validation for a valid tree without cycles', () => {
        const validTree: AnyDecisionNodeConfig[] = [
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
            },
            {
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
                branches: {},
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
                branches: {}
            },
            {
                name: "ErrorHandlerNode",
                metadata: {
                    description: "Terminal node that handles workflow errors",
                    stage: "error_handling",
                    outcome: "error"
                },
                branches: {}
            }
        ];

        // This should not throw
        const result = validateTree(validTree, registry);
        expect(result).toEqual(validTree);
    });
});
