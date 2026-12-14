import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { NodeShell } from '../node-shell';
import styles from './MicroserviceNode.module.css';

export type MicroserviceNodeData = {
  name: string;
  inputs: { id: string; name: string; hasHandler: boolean }[];
  outputs: { id: string; name: string }[];
  endpoints: { id: string; method: string; path: string; hasHandler: boolean }[];
  queued: number;
  error?: string;
};

export type MicroserviceFlowNode = Node<MicroserviceNodeData, 'microservice'>;

export function MicroserviceNode({ data, selected }: NodeProps<MicroserviceFlowNode>) {
  return (
    <NodeShell tone="microservice" glyph="μS" name={data.name} subtitle="Microservizio" selected={selected} error={data.error} queued={data.queued}>
      <Handle
        type="target"
        position={Position.Top}
        id="api"
        className={`${styles.handle} ${styles.handleRest}`}
        title="API REST: collega qui il client REST di un altro microservizio"
      />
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
      {data.endpoints.length > 0 && (
        <div className={styles.endpoints}>
          <span className={styles.endpointsTitle}>API REST</span>
          {data.endpoints.map((e) => (
            <div
              key={e.id}
              className={`${styles.endpoint} ${e.hasHandler ? '' : styles.missing}`}
              title={e.hasHandler ? `${e.method} ${e.path}` : `${e.method} ${e.path}: nessuna funzione, risponde 501`}
            >
              <span className={`${styles.method} ${styles[`method${e.method}`] ?? ''}`}>{e.method}</span>
              <span className={styles.label}>{e.path}</span>
            </div>
          ))}
        </div>
      )}
      <div className={styles.footer}>
        <div className={styles.attach}>
          database
          <Handle type="source" position={Position.Bottom} id="db" className={`${styles.handle} ${styles.handleDb}`} title="attacco database" />
        </div>
        <div className={`${styles.attach} ${styles.client}`}>
          client REST
          <Handle
            type="source"
            position={Position.Bottom}
            id="http"
            className={`${styles.handle} ${styles.handleRest}`}
            title="client REST: collegalo all’API REST di un altro microservizio"
          />
        </div>
      </div>
    </NodeShell>
  );
}
