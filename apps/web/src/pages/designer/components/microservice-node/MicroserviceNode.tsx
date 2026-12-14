import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { NodeShell } from '../node-shell';
import styles from './MicroserviceNode.module.css';

export type MicroserviceNodeData = {
  name: string;
  inputs: { id: string; name: string; hasHandler: boolean }[];
  outputs: { id: string; name: string }[];
  queued: number;
  error?: string;
};

export type MicroserviceFlowNode = Node<MicroserviceNodeData, 'microservice'>;

export function MicroserviceNode({ data, selected }: NodeProps<MicroserviceFlowNode>) {
  return (
    <NodeShell tone="microservice" glyph="μS" name={data.name} subtitle="Microservizio" selected={selected} error={data.error} queued={data.queued}>
      <div className={styles.ports}>
        <div className={styles.column}>
          {data.inputs.map((port) => (
            <div key={port.id} className={`${styles.port} ${port.hasHandler ? '' : styles.missing}`}>
              <Handle
                type="target"
                position={Position.Left}
                id={port.id}
                className={`${styles.handle} ${port.hasHandler ? '' : styles.handleMissing}`}
                title={port.hasHandler ? `ingresso ${port.name}` : `ingresso ${port.name}: nessuna logica, i messaggi vengono ignorati`}
              />
              <span className={styles.label}>{port.name}</span>
            </div>
          ))}
        </div>
        <div className={`${styles.column} ${styles.outputs}`}>
          {data.outputs.map((port) => (
            <div key={port.id} className={styles.port}>
              <span className={styles.label}>{port.name}</span>
              <Handle type="source" position={Position.Right} id={port.id} className={`${styles.handle} ${styles.handleOut}`} title={`uscita ${port.name}`} />
            </div>
          ))}
        </div>
      </div>
      <div className={styles.database}>
        database
        <Handle type="source" position={Position.Bottom} id="db" className={`${styles.handle} ${styles.handleDb}`} title="attacco database" />
      </div>
    </NodeShell>
  );
}
