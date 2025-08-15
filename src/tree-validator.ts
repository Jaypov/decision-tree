import { AnyDecisionNodeConfig } from "./nodes";
import { BaseNode } from "./nodes/Base.node";
import { NodeRegistry } from "./registry";

// Helper function to detect circular dependencies and return the cycle path
function findCircularDependency(
    nodeName: string,
    tree: AnyDecisionNodeConfig[],
    visited: Set<string> = new Set(),
    recursionStack: Set<string> = new Set(),
    path: string[] = []
): string[] | null {
    // If we've seen this node in the current recursion path, we have a cycle
    if (recursionStack.has(nodeName)) {
        // Find the start of the cycle in the current path
        const cycleStartIndex = path.indexOf(nodeName);
        const cyclePath = path.slice(cycleStartIndex);
        return [...cyclePath, nodeName]; // Complete the cycle
    }
    
    // If we've already visited this node in a different path, no cycle here
    if (visited.has(nodeName)) {
        return null;
    }
    
    // Mark current node as visited and add to recursion stack
    visited.add(nodeName);
    recursionStack.add(nodeName);
    
    // Find the node config for this node
    const nodeConfig = tree.find(config => config.name === nodeName);
    if (!nodeConfig || !nodeConfig.branches) {
        recursionStack.delete(nodeName);
        return null;
    }
    
    // Check all branches for circular dependencies
    for (const [routingKey, targetNodeName] of Object.entries(nodeConfig.branches)) {
        const cyclePath = findCircularDependency(
            targetNodeName, 
            tree, 
            visited, 
            recursionStack, 
            [...path, `${nodeName}(${routingKey})`]
        );
        
        if (cyclePath) {
            return cyclePath;
        }
    }
    
    // Remove from recursion stack before returning
    recursionStack.delete(nodeName);
    return null;
}

export function validateTree(
    tree: AnyDecisionNodeConfig[],
    registry: NodeRegistry
): AnyDecisionNodeConfig[] {
    // This function will build and validate the complete decision tree configuration
    // based on the provided tree and registry

    if(tree.length === 0) {
        throw new Error("Tree is empty");
    }

    if(registry.getAllNames().length === 0) {
        throw new Error("Registry is empty");
    }


    // Validate that all nodes in the tree exist in the registry
    for (const nodeConfig of tree) {
        if (!registry.has(nodeConfig.name)) {
            throw new Error(`Node "${nodeConfig.name}" does not exist in the registry.`);
        }
    }

    // Validate that branch mappings match the actual routing keys from registered nodes
    for (const nodeConfig of tree) {
        const node = registry.get(nodeConfig.name) as BaseNode;

        if(nodeConfig.branches && Object.keys(nodeConfig.branches).length > 0) {
            const configuredBranches = Object.entries(nodeConfig.branches);
            const nodeRoutingKeys = node.routingKeys;
        
            // Ensure all routing keys defined in the node are present in nodeConfig.branches
            for (const routingKey of nodeRoutingKeys) {
                if (!(routingKey in nodeConfig.branches)) {
                    throw new Error(
                        `Node "${nodeConfig.name}" is missing branch mapping for routing key "${routingKey}".`
                    );
                }
            }

            //ensure that all values in nodeconfig.branches pooint to a valid node in the registry
            for (const [key, value] of configuredBranches) {
                if (!registry.has(value)) {
                    throw new Error(
                        `Node "${nodeConfig.name}" is missing branch mapping for routing key "${key}" to "${value}".`
                    );
                }
            }
        } else {
            // This is a terminal node - validate it has no routing keys or only "exit"
            if (node.routingKeys.length > 1 || (node.routingKeys.length === 1 && node.routingKeys[0] !== "exit")) {
                throw new Error(
                    `Terminal node "${nodeConfig.name}" should only have "exit" as a routing key, but found: ${node.routingKeys.join(", ")}`
                );
            }
        }
    }

    // Check for circular dependencies
    for (const nodeConfig of tree) {
        const cyclePath = findCircularDependency(nodeConfig.name, tree);
        if (cyclePath) {
            throw new Error(
                `Circular dependency detected starting from node "${nodeConfig.name}". The tree contains a cycle that would cause infinite execution. Cycle path: ${cyclePath.join(' -> ')}`
            );
        }
    }
    
    return tree;
}