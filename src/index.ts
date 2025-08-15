import { AnyDecisionNodeConfig, IsLabeledNode, UtxoRouterNode, IsInAssassinNode, DnlTrueNode, DnlFalseNode, ErrorHandlerNode  } from "./nodes";
import { NodeRegistry } from "./registry";
import { validateTree } from "./tree-validator";
import { executeWorkflow, createMockClaimEntity } from "./workflow-engine";
import { commonTree } from "./trees/common.tree";

(async () => {

    // Auto-discover and register all nodes
    const registry = NodeRegistry.autoDiscover([
        IsLabeledNode, 
        IsInAssassinNode,
        UtxoRouterNode, 
        DnlTrueNode, 
        DnlFalseNode,
        ErrorHandlerNode
    ]);

    try {
        const validatedTree = validateTree(commonTree, registry);
        const mockClaim = createMockClaimEntity("0x123456789", "scam");
        const result = await executeWorkflow(validatedTree, registry, "IsLabeledNode", mockClaim);    
        console.dir(result, { depth: null, colors: true });
    } catch (error) {
        console.error("❌ Tree validation failed:", error);
        return;
    }
})();

