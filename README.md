# Decision Tree/Workflow Engine

A TypeScript-based decision tree and workflow engine that automates human decision-making processes. This system routes domain objects through different execution paths based on analysis and external API calls, with perfect type safety and developer experience.

## 🎯 What This System Does

This engine takes a domain object (like a claim or transaction) and routes it through a series of decision nodes. Each node:
- Executes business logic (API calls, validation, analysis)
- Returns a routing key that determines the next step
- Can handle errors gracefully with configurable behavior
- Maintains a complete audit trail

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Domain Object │───▶│  Decision Node  │───▶│  Routing Logic  │
│   (e.g., Claim) │    │  (e.g., Validate│    │  (e.g., Pass/  │
│                 │    │   Address)      │    │   Fail/Error)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │   Next Node     │
                       │   (based on    │
                       │   routing key)  │
                       └─────────────────┘
```

## 🚀 Key Features

- **Perfect Type Safety**: Compile-time validation of routing keys
- **Auto-Discovery**: Nodes automatically register themselves
- **Discriminated Unions**: TypeScript knows exactly which branches are valid for each node
- **Error Handling**: Configurable "continue on fail" vs "terminate" behavior
- **Audit Trail**: Complete execution tracking for debugging and compliance
- **Extensible**: Easy to add new node types and business logic

## 📁 Project Structure

```
src/
├── types/           # Core type definitions
├── nodes/           # Node implementations
│   ├── Validators/  # Validation nodes
│   └── Routers/     # Routing nodes
├── registry/        # Node registry system
└── index.ts         # Main configuration and setup
```

## 🛠️ Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Build the Project

```bash
npm run build
```

### 3. Run Tests

```bash
npm test
```

## 📝 How to Use

### 1. Define Your Nodes

Create nodes that implement the `BaseNode` interface:

```typescript
import { BaseNode, NodeContext, NodeResult } from "../types";

export class AddressValidatorNode implements BaseNode {
    readonly name = "AddressValidatorNode";
    readonly description = "Validate claim address";
    readonly routingKeys = ["valid", "invalid", "terminate"] as const;
    
    async execute(context: NodeContext): Promise<NodeResult> {
        try {
            const isValid = await this.validateAddress(context.input.data.address);
            
            return {
                success: true,
                data: context.input,
                errors: [],
                metadata: { validatedAddress: context.input.data.address },
                routingKey: isValid ? "valid" : "invalid"
            };
        } catch (error) {
            return {
                success: false,
                data: context.input,
                errors: [error],
                metadata: { validatedAddress: context.input.data.address },
                routingKey: "terminate"
            };
        }
    }
    
    private async validateAddress(address: string): Promise<boolean> {
        // Your validation logic here
        return address.length > 0;
    }
}
```

### 2. Configure Your Workflow

Define the decision tree using the discriminated union types:

```typescript
import { AnyDecisionNodeConfig } from "./nodes";

const workflow: AnyDecisionNodeConfig[] = [
    {
        name: "AddressValidatorNode",
        branches: {
            valid: "ProcessClaim",      // Route to ProcessClaim node
            invalid: "FlagClaim",       // Route to FlagClaim node
            terminate: "ErrorHandler"   // Route to ErrorHandler node
        },
        metadata: {
            description: "Validate claim address",
            stage: "validation"
        }
    }
];
```

### 3. Set Up the Registry

Use auto-discovery to register all your nodes:

```typescript
import { NodeRegistry } from "./registry";
import { AddressValidatorNode, ProcessClaimNode, FlagClaimNode } from "./nodes";

// Auto-discover and register all nodes - no manual string typing needed!
const registry = NodeRegistry.autoDiscover([
    AddressValidatorNode,
    ProcessClaimNode,
    FlagClaimNode
]);
```

### 4. Execute the Workflow

```typescript
// Later, when executing the workflow:
const nodeName = "AddressValidatorNode";
const node = registry.get(nodeName);

if (node) {
    const result = await node.execute(context);
    
    // Use the routing key to determine the next step
    const nextNodeName = workflow.find(config => 
        config.name === nodeName
    )?.branches[result.routingKey];
    
    if (nextNodeName) {
        const nextNode = registry.get(nextNodeName);
        // Continue with next node...
    }
}
```

## 🔧 Configuration

### Node Configuration

Each node in your workflow can have:

- **name**: The node identifier (must match a registered node)
- **branches**: Mapping from routing keys to next node names
- **metadata**: Additional information for logging and debugging

### Routing Keys

Each node defines its own routing keys based on business logic:

- **Validation nodes**: `["pass", "fail", "terminate"]`
- **Router nodes**: `["high_risk", "medium_risk", "low_risk", "terminate"]`
- **Custom nodes**: Define whatever makes sense for your business logic

### Error Handling

Configure how nodes handle errors:

```typescript
export class MyNode implements BaseNode {
    constructor(
        public readonly continueOnError: boolean = false
    ) {}
    
    async execute(context: NodeContext): Promise<NodeResult> {
        try {
            // Your logic here
        } catch (error) {
            // If continueOnError is true, return a routing key
            // If false, return "terminate"
            const routingKey = this.continueOnError ? "fallback" : "terminate";
            
            return {
                success: false,
                data: context.input,
                errors: [error],
                metadata: {},
                routingKey
            };
        }
    }
}
```

## 🧪 Testing

### Running Tests

```bash
npm test              # Run all tests
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Run tests with coverage
```

### Writing Tests

```typescript
import { AddressValidatorNode } from './AddressValidatorNode';

describe('AddressValidatorNode', () => {
    it('should return valid for valid addresses', async () => {
        const node = new AddressValidatorNode();
        const context = createMockContext();
        
        const result = await node.execute(context);
        
        expect(result.success).toBe(true);
        expect(result.routingKey).toBe('valid');
    });
});
```

## 🔄 Adding New Nodes

### 1. Create the Node Class

```typescript
export class NewBusinessNode implements BaseNode {
    readonly name = "NewBusinessNode";
    readonly description = "New business logic";
    readonly routingKeys = ["option1", "option2", "terminate"] as const;
    
    async execute(context: NodeContext): Promise<NodeResult> {
        // Your business logic here
    }
}
```

### 2. Add to Node Type Map

```typescript
// In src/nodes/index.ts
export type NodeTypeMap = {
    "IsLabeledNode": IsLabeledNode;
    "UtxoRouterNode": UtxoRouterNode;
    "NewBusinessNode": NewBusinessNode; // Add this line
};
```

### 3. Register in Auto-Discovery

```typescript
const registry = NodeRegistry.autoDiscover([
    IsLabeledNode,
    UtxoRouterNode,
    NewBusinessNode // Add this line
]);
```

### 4. Use in Workflow

```typescript
const workflow: AnyDecisionNodeConfig[] = [
    {
        name: "NewBusinessNode",
        branches: {
            option1: "NextNode1",
            option2: "NextNode2",
            terminate: "ErrorHandler"
        }
    }
];
```

## 🎨 Type Safety Features

### Discriminated Unions

TypeScript automatically knows which routing keys are valid for each node:

```typescript
const config: AnyDecisionNodeConfig = {
    name: "AddressValidatorNode",
    branches: {
        valid: "NextNode",      // ✅ Valid
        invalid: "ErrorNode",   // ✅ Valid
        terminate: "End",       // ✅ Valid
        high_risk: "Something" // ❌ TypeScript error!
    }
};
```

### Auto-Generated Names

Node names are automatically generated from class names:

```typescript
export class MyCustomNode implements BaseNode {
    readonly name = this.constructor.name; // Automatically becomes "MyCustomNode"
}
```

## 🚧 What's Next

This system provides the foundation for a complete workflow engine. Next steps include:

1. **Workflow Engine**: Execute the decision tree configuration
2. **Actions System**: Side effects when exiting nodes
3. **Persistence**: Save workflow state and results
4. **Monitoring**: Real-time workflow execution tracking
5. **Parallel Execution**: Run multiple nodes simultaneously

## 🤝 Contributing

1. Follow the existing code structure
2. Add tests for new functionality
3. Update the type system when adding new node types
4. Use the auto-discovery pattern for node registration

## 📚 Technical Details

- **TypeScript**: 5.x with strict mode
- **Runtime**: Node.js
- **Testing**: Jest
- **Build**: TypeScript compiler
- **Target**: ES2020
- **Modules**: CommonJS

## 🆘 Troubleshooting

### Common Issues

1. **TypeScript errors about routing keys**: Make sure the node name in your config matches exactly
2. **Node not found in registry**: Check that the node is included in the `autoDiscover` array
3. **Routing key not valid**: Verify the routing key exists in the node's `routingKeys` array

### Debug Mode

Enable detailed logging by setting environment variables:

```bash
DEBUG=workflow npm start
```

## 📄 License

[Your License Here]

---

**Need Help?** Check the tests for examples, or create an issue with your specific question.
