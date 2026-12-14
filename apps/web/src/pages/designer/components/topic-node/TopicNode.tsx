import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { idleClass, NodeShell } from '../node-shell';
import styles from './TopicNode.module.css';

export type TopicNodeData = {
  name: string;
  queued: number;
  /** Id delle porte con almeno un collegamento. */
  connected: string[];
  error?: string;
};

export type TopicFlowNode = Node<TopicNodeData, 'topic'>;

export function TopicNode({ data, selected }: NodeProps<TopicFlowNode>) {
  return (
    <NodeShell tone="topic" glyph="K" name={data.name} subtitle="Topic Kafka" selected={selected} error={data.error} queued={data.queued} shape="pill">
      <Handle type="target" position={Position.Left} id="in" className={`${styles.handle} ${idleClass(data.connected, 'in')}`} title="ingresso" />
      <Handle type="source" position={Position.Right} id="out" className={`${styles.handle} ${styles.out} ${idleClass(data.connected, 'out')}`} title="uscita verso gli ascoltatori" />
    </NodeShell>
  );
}
