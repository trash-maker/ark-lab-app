import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { idleClass, NodeShell } from '../node-shell';
import styles from './DatabaseNode.module.css';

export type DatabaseNodeData = {
  name: string;
  keys: number;
  /** Id delle porte con almeno un collegamento. */
  connected: string[];
  error?: string;
};

export type DatabaseFlowNode = Node<DatabaseNodeData, 'database'>;

export function DatabaseNode({ data, selected }: NodeProps<DatabaseFlowNode>) {
  return (
    <NodeShell tone="database" glyph="DB" name={data.name} subtitle={`Database · ${data.keys} chiavi`} selected={selected} error={data.error} queued={0}>
      <Handle type="target" position={Position.Top} id="db" className={`${styles.handle} ${idleClass(data.connected, 'db')}`} title="attacco database" />
    </NodeShell>
  );
}
