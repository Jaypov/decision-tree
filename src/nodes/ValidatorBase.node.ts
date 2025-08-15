import { NodeContext, NodeResult } from "../types";

export abstract class ValidatorNode {
    abstract readonly name: string;
    abstract readonly description: string;
    abstract execute(context: NodeContext): Promise<NodeResult>;
}