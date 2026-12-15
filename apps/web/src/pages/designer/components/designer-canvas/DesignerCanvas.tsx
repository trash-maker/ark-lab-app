import type { NodeType, PortRef, Position as XY } from '@ark-lab/architecture-model';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useNodesInitialized,
  useReactFlow,
  type Connection,
  type Edge,
  type EdgeChangeset,
  type FinalConnectionState,
  type NodeChangeset,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { DatabaseNode, type DatabaseFlowNode } from '../database-node';
import { MicroserviceNode, type MicroserviceFlowNode } from '../microservice-node';
import { TopicNode, type TopicFlowNode } from '../topic-node';
import { TriggerNode, type TriggerFlowNode } from '../trigger-node';
import styles from './DesignerCanvas.module.css';

export type CanvasNode = MicroserviceFlowNode | TopicFlowNode | DatabaseFlowNode | TriggerFlowNode;
export type CanvasEdge = Edge;
export type CanvasSelection = { kind: 'node' | 'edge'; id: string } | null;

/** Tipo MIME usato per trascinare un componente dalla libreria. */
export const LIBRARY_DRAG_TYPE = 'application/x-ark-node-type';

export interface CanvasApi {
  /** Centro dell'area visibile, in coordinate del diagramma. */
  viewportCenter: () => XY;
  /** Inquadra tutto il diagramma, appena i componenti sono stati disegnati (es. dopo averlo sostituito). */
  fitView: () => void;
}

export interface DesignerCanvasProps {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  locked: boolean;
  isValidConnection: (from: PortRef, to: PortRef) => boolean;
  onConnect: (from: PortRef, to: PortRef) => void;
  onInvalidConnection: (from: PortRef, to: PortRef) => void;
  onMoveNode: (id: string, position: XY) => void;
  onSelect: (selection: CanvasSelection) => void;
  onDeleteNode: (id: string) => void;
  onDeleteEdge: (id: string) => void;
  onDropComponent: (type: NodeType, position: XY) => void;
  onReady: (api: CanvasApi) => void;
}

const nodeTypes: NodeTypes = {
  microservice: MicroserviceNode,
  topic: TopicNode,
  database: DatabaseNode,
  trigger: TriggerNode,
} as NodeTypes;

const toRefs = (c: Connection): [PortRef, PortRef] => [
  { nodeId: c.source, portId: c.sourceHandle ?? '' },
  { nodeId: c.target, portId: c.targetHandle ?? '' },
];

function Canvas(props: DesignerCanvasProps) {
  const { nodes, edges, locked, onReady } = props;
  const flow = useReactFlow();
  const wrapperRef = useRef<HTMLDivElement>(null);
  // Dimensioni misurate da React Flow: stato solo di presentazione.
  const [measured, setMeasured] = useState<Record<string, { width: number; height: number }>>({});
  // Mentre si traccia un collegamento mostra anche le porte nascoste perché libere.
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    onReady({
      viewportCenter: () => {
        const rect = wrapperRef.current?.getBoundingClientRect();
        if (!rect) return { x: 0, y: 0 };
        return flow.screenToFlowPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
      },
      fitView: () => {
        // Due frame: il primo fa disegnare i nuovi componenti, il secondo li trova misurati.
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (flow.getNodes().length > 0) void flow.fitView({ padding: '6%' });
            else void flow.setViewport({ x: 0, y: 0, zoom: 1 });
          }),
        );
      },
    });
  }, [flow, onReady]);

  // Adatta la vista una sola volta, quando tutti i componenti sono stati misurati.
  const initialized = useNodesInitialized();
  const fitted = useRef(false);
  useEffect(() => {
    if (initialized && !fitted.current) {
      fitted.current = true;
      void flow.fitView({ padding: '6%' });
    }
  }, [initialized, flow]);

  const flowNodes = nodes.map((n) => (measured[n.id] ? { ...n, measured: measured[n.id] } : n));

  const handleNodesChange = useCallback(
    (changes: NodeChangeset<CanvasNode>) => {
      const sizes: Record<string, { width: number; height: number }> = {};
      for (const change of changes) {
        if (change.type === 'dimensions' && change.dimensions) sizes[change.id] = change.dimensions;
        if (change.type === 'position' && change.position) props.onMoveNode(change.id, change.position);
        if (change.type === 'remove') props.onDeleteNode(change.id);
      }
      if (Object.keys(sizes).length) setMeasured((m) => ({ ...m, ...sizes }));
    },
    [props],
  );

  const handleEdgesChange = useCallback(
    (changes: EdgeChangeset<CanvasEdge>) => {
      for (const change of changes) if (change.type === 'remove') props.onDeleteEdge(change.id);
    },
    [props],
  );

  const handleConnectEnd = useCallback(
    (_: MouseEvent | TouchEvent, state: FinalConnectionState) => {
      setConnecting(false);
      if (state.isValid === false && state.fromHandle && state.toHandle) {
        props.onInvalidConnection(
          { nodeId: state.fromHandle.nodeId, portId: state.fromHandle.id ?? '' },
          { nodeId: state.toHandle.nodeId, portId: state.toHandle.id ?? '' },
        );
      }
    },
    [props],
  );

  const handleDrop = (event: DragEvent) => {
    const type = event.dataTransfer.getData(LIBRARY_DRAG_TYPE) as NodeType;
    if (!type || locked) return;
    event.preventDefault();
    props.onDropComponent(type, flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }));
  };

  return (
    <div ref={wrapperRef} className={`${styles.canvas} ${connecting ? styles.connecting : ''}`} onDragOver={(e) => e.preventDefault()} onDrop={handleDrop}>
      <ReactFlow<CanvasNode, CanvasEdge>
        nodes={flowNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        isValidConnection={(c) => props.isValidConnection(...toRefs(c as Connection))}
        onConnect={(c) => props.onConnect(...toRefs(c))}
        onConnectStart={() => setConnecting(true)}
        onConnectEnd={handleConnectEnd}
        onNodeClick={(_, node) => props.onSelect({ kind: 'node', id: node.id })}
        onNodeDragStart={(_, node) => props.onSelect({ kind: 'node', id: node.id })}
        onEdgeClick={(_, edge) => props.onSelect({ kind: 'edge', id: edge.id })}
        onPaneClick={() => props.onSelect(null)}
        nodesDraggable={!locked}
        nodesConnectable={!locked}
        deleteKeyCode={locked ? null : ['Delete', 'Backspace']}
        minZoom={0.3}
        proOptions={{ hideAttribution: false }}
      >
        <Background gap={20} color="var(--slate-300)" />
        <Controls showInteractive={false} />
        <MiniMap pannable zoomable className={styles.minimap} />
      </ReactFlow>
    </div>
  );
}

/** Canvas del diagramma (React Flow). Tutte le modifiche escono come eventi: la logica è nella pagina. */
export function DesignerCanvas(props: DesignerCanvasProps) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}
