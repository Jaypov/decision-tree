import { NodeContext, NodeResult } from "../types";

export abstract class BaseNode {
    abstract readonly name: string;
    abstract readonly description: string;
    abstract readonly routingKeys: readonly string[]; // Each node defines its own keys
    abstract readonly nodeType: "validator" | "router" | "terminal";
    abstract execute(context: NodeContext): Promise<NodeResult>;
}