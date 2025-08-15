import { BaseNode } from '../nodes/Base.node';

export class NodeRegistry {
  private nodes = new Map<string, BaseNode>();
  private constructors = new Map<string, () => BaseNode>();

  /**
   * Auto-discover and register nodes from an array of node classes
   * This eliminates the need to manually type node names
   */
  static autoDiscover(nodeClasses: (new () => BaseNode)[]): NodeRegistry {
    const registry = new NodeRegistry();
    
    for (const NodeClass of nodeClasses) {
      // Create an instance to get the name
      const instance = new NodeClass();
      const nodeName = instance.name;
      
      // Register the instance
      registry.register(nodeName, instance);
    }
    
    return registry;
  }

  /**
   * Register a pre-instantiated node
   */
  register(name: string, node: BaseNode): void {
    this.nodes.set(name, node);
  }

  /**
   * Get a node by name. If it's a constructor, instantiate it first.
   */
  get(name: string): BaseNode | undefined {
    // Check if we have a pre-instantiated node
    if (this.nodes.has(name)) {
      return this.nodes.get(name);
    }

    // Check if we have a constructor
    if (this.constructors.has(name)) {
      const constructor = this.constructors.get(name)!;
      const node = constructor();
      // Cache the instantiated node for future use
      this.nodes.set(name, node);
      return node;
    }

    return undefined;
  }

  /**
   * Check if a node exists (either instantiated or as constructor)
   */
  has(name: string): boolean {
    return this.nodes.has(name) || this.constructors.has(name);
  }

  /**
   * Get all registered node names
   */
  getAllNames(): string[] {
    const names = new Set<string>();
    for (const key of this.nodes.keys()) {
      names.add(key);
    }
    for (const key of this.constructors.keys()) {
      names.add(key);
    }
    return Array.from(names);
  }

  /**
   * Get all instantiated nodes
   */
  getAllNodes(): Map<string, BaseNode> {
    return new Map(this.nodes);
  }

  /**
   * Clear all nodes and constructors
   */
  clear(): void {
    this.nodes.clear();
    this.constructors.clear();
  }

  /**
   * Remove a specific node
   */
  remove(name: string): boolean {
    const hadNode = this.nodes.delete(name);
    const hadConstructor = this.constructors.delete(name);
    return hadNode || hadConstructor;
  }
}
