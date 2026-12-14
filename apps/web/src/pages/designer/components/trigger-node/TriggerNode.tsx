import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { idleClass, NodeShell } from '../node-shell';
import styles from './TriggerNode.module.css';

export type TriggerNodeData = {
  name: string;
  variant: 'manual' | 'interval';
  intervalMs?: number;
  fired: number;
  /** Id delle porte con almeno un collegamento. */
  connected: string[];
  error?: string;
  /** Solo per i trigger manuali: invia un messaggio. */
  onFire?: () => void;
};

export type TriggerFlowNode = Node<TriggerNodeData, 'trigger'>;

export function TriggerNode({ data, selected }: NodeProps<TriggerFlowNode>) {
  const subtitle =
    data.variant === 'interval' ? `ogni ${(data.intervalMs ?? 0) / 1000} s · ${data.fired} invii` : `manuale · ${data.fired} invii`;
  return (
    <NodeShell tone="trigger" glyph={data.variant === 'interval' ? '↻' : '▶'} name={data.name} subtitle={subtitle} selected={selected} error={data.error} queued={0} shape="pill">
      {data.onFire && (
        <button type="button" className={`nodrag ${styles.fire}`} onClick={data.onFire} aria-label={`Invia un messaggio da ${data.name}`} title="Invia un messaggio">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M7 4l13 8-13 8z" />
          </svg>
        </button>
      )}
      <Handle type="source" position={Position.Right} id="out" className={`${styles.handle} ${idleClass(data.connected, 'out')}`} title="uscita" />
    </NodeShell>
  );
}
