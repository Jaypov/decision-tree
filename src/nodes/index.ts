import { CreateDiscriminatedConfig, TerminalNodeConfig } from '../types';
import { IsLabeledNode } from './Validators/IsLabeled.node';
import { UtxoRouterNode } from './Routers/UtxoRouter.node';
import { DnlFalseNode } from './Terminals/DnlFalseNode.node';
import { DnlTrueNode } from './Terminals/DnlTrueNode.node';
import { ErrorHandlerNode } from './Terminals/ErrorHandler.node';
import { IsInAssassinNode } from './Validators/isInAssassin.node';

export { IsLabeledNode } from './Validators/IsLabeled.node';
export { UtxoRouterNode } from './Routers/UtxoRouter.node';
export { DnlFalseNode } from './Terminals/DnlFalseNode.node';
export { DnlTrueNode } from './Terminals/DnlTrueNode.node';
export { ErrorHandlerNode } from './Terminals/ErrorHandler.node';
export { IsInAssassinNode } from './Validators/isInAssassin.node';

// Create a type map of node names to their instance types
export type NodeTypeMap = {
    "IsLabeledNode": IsLabeledNode;
    "UtxoRouterNode": UtxoRouterNode;
    "DnlFalseNode": DnlFalseNode;
    "DnlTrueNode": DnlTrueNode;
    "ErrorHandlerNode": ErrorHandlerNode;
    "IsInAssassinNode": IsInAssassinNode;
};

// This creates a discriminated union where each config maintains its name-to-branches connection
export type AnyDecisionNodeConfig = CreateDiscriminatedConfig<NodeTypeMap> | TerminalNodeConfig;