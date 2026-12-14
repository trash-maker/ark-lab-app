import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { idleClass, NodeShell } from '../node-shell';
import styles from './MicroserviceNode.module.css';

export type MicroserviceNodeData = {
  name: string;
  inputs: { id: string; name: string; hasHandler: boolean }[];
  outputs: { id: string; name: string }[];
  endpoints: { id: string; method: string; path: string; hasHandler: boolean }[];
  /** Id delle porte con almeno un collegamento. */
  connected: string[];
  queued: number;
  error?: string;
};

export type MicroserviceFlowNode = Node<MicroserviceNodeData, 'microservice'>;

/**
 * Microservizio: a sinistra ciò che entra (input ● ed endpoint REST ◆), a destra ciò che esce
 * (output ● e «chiamate REST» ◆), in basso il database.
 */
export function MicroserviceNode({ data, selected }: NodeProps<MicroserviceFlowNode>) {
  const cls = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');
  return (
    <NodeShell tone="microservice" glyph="μS" name={data.name} subtitle="Microservizio" selected={selected} error={data.error} queued={data.queued}>
      <div className={styles.ports}>
        <div className={styles.column}>
          {data.inputs.map((port) => (
            <div key={port.id} className={cls(styles.port, !port.hasHandler && styles.missing)}>
              <Handle
                type="target"
                position={Position.Left}
                id={port.id}
                className={cls(styles.handle, !port.hasHandler && styles.handleMissing, idleClass(data.connected, port.id))}
                title={port.hasHandler ? `ingresso ${port.name}` : `ingresso ${port.name}: nessuna logica, i messaggi vengono ignorati`}
              />
              <span className={styles.label}>{port.name}</span>
            </div>
          ))}
        </div>
        <div className={cls(styles.column, styles.outputs)}>
          {data.outputs.map((port) => (
            <div key={port.id} className={styles.port}>
              <span className={styles.label}>{port.name}</span>
              <Handle
                type="source"
                position={Position.Right}
                id={port.id}
                className={cls(styles.handle, styles.handleOut, idleClass(data.connected, port.id))}
                title={`uscita ${port.name}`}
              />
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
              className={cls(styles.endpoint, !e.hasHandler && styles.missing)}
              title={e.hasHandler ? `${e.method} ${e.path}` : `${e.method} ${e.path}: nessuna funzione, risponde 501`}
            >
              <Handle
                type="target"
                position={Position.Left}
                id={e.id}
                className={cls(styles.handle, styles.handleRest, !e.hasHandler && styles.handleRestMissing, idleClass(data.connected, e.id))}
                title={`endpoint ${e.method} ${e.path}: collega qui «chiamate REST» di un altro microservizio`}
              />
              <span className={cls(styles.method, styles[`method${e.method}`])}>{e.method}</span>
              <span className={styles.label}>{e.path}</span>
            </div>
          ))}
        </div>
      )}
      <div className={styles.footer}>
        <div className={styles.attach}>
          database
          <Handle
            type="source"
            position={Position.Bottom}
            id="db"
            className={cls(styles.handle, styles.handleDb, idleClass(data.connected, 'db'))}
            title="attacco database"
          />
        </div>
        <div className={cls(styles.attach, styles.client)}>
          chiamate REST
          <Handle
            type="source"
            position={Position.Right}
            id="http"
            className={cls(styles.handle, styles.handleRest, idleClass(data.connected, 'http'))}
            title="chiamate REST: collegale a un endpoint di un altro microservizio"
          />
        </div>
      </div>
    </NodeShell>
  );
}
