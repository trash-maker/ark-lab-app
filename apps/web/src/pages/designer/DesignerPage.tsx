import {
  addEdge,
  addEndpoint,
  addNode,
  addPort,
  buildTriggerRequest,
  callSnippet,
  createEmptyDiagram,
  createExampleDiagram,
  endpointLabel,
  endpointPathError,
  endpointTemplate,
  exportDrawio,
  handlerTemplate,
  hasHandler,
  moveNode,
  parseDiagram,
  removeEdge,
  removeEndpoint,
  removeNode,
  removePort,
  renameDiagram,
  restTargets,
  renamePort,
  serializeDiagram,
  setHandler,
  setSharedCode,
  updateEndpoint,
  updateNode,
  validateConnection,
  type DatabaseNode,
  type Diagram,
  type IntervalTriggerNode,
  type Json,
  type NodeType,
  type PortRef,
  type Position,
  type TopicNode,
  type TriggerNode,
} from '@ark-lab/architecture-model';
import { databaseContent, parseInitialData } from '@ark-lab/sim-engine';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { routes } from '@/routes';
import { useTheme } from '@/theme';
import { DatabaseForm } from './components/database-form';
import { DesignerCanvas, type CanvasApi, type CanvasSelection } from './components/designer-canvas';
import { DesignerToolbar, type ExportFormat } from './components/designer-toolbar';
import { EdgeDetails } from './components/edge-details';
import { EventConsole, type ConsoleTab } from './components/event-console';
import { InspectorHelp } from './components/inspector-help';
import { InspectorPanel } from './components/inspector-panel';
import { LibraryPanel, type LibraryItem } from './components/library-panel';
import { MicroserviceForm, type CodeTab } from './components/microservice-form';
import { Notice, type NoticeProps } from './components/notice';
import { ResizeHandle } from './components/resize-handle';
import { TopicForm } from './components/topic-form';
import { TriggerForm, type TriggerRequestPreview } from './components/trigger-form';
import { useDiagram } from './hooks/useDiagram';
import { usePanelSizes } from './hooks/usePanelSizes';
import { useSimulation } from './hooks/useSimulation';
import {
  buildCanvasEdges,
  buildCanvasNodes,
  buildConsoleEvents,
  buildDatabaseSections,
  buildTopicSections,
  describePort,
  formatEdgeMessage,
  formatTime,
} from './lib/viewModel';
import styles from './DesignerPage.module.css';

const LIBRARY: LibraryItem[] = [
  { type: 'microservice', title: 'Microservizio', description: 'Una funzione JS per ogni input', glyph: 'μS', tone: 'microservice' },
  { type: 'topic', title: 'Topic Kafka', description: 'Inoltra a tutti gli ascoltatori', glyph: 'K', tone: 'topic' },
  { type: 'database', title: 'Database', description: 'Oggetto JSON: get, set, read, write', glyph: 'DB', tone: 'database' },
  { type: 'manualTrigger', title: 'Trigger manuale', description: 'Invia un messaggio con un clic', glyph: '▶', tone: 'trigger' },
  { type: 'intervalTrigger', title: 'Trigger a intervallo', description: 'Invia un messaggio ogni N ms', glyph: '↻', tone: 'trigger' },
];

const SPEEDS = [0.5, 1, 2, 4];
const SHARED_TAB = '__shared__';

const PANEL_IDS = { library: 'designer-library', inspector: 'designer-inspector', console: 'designer-console' } as const;

/** Limiti dei pannelli ridimensionabili, in px (l'altezza massima della console è una quota della finestra). */
const PANEL_LIMITS = {
  library: { min: 180, max: 420 },
  inspector: { min: 300, max: 900 },
  console: { min: 120, maxShare: 0.6 },
  canvasMin: 320,
} as const;
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/** Anteprima delle richieste REST che il prossimo invio di un trigger farebbe. */
function triggerRequests(diagram: Diagram, trigger: TriggerNode, next: number): TriggerRequestPreview[] {
  let message: Json | undefined;
  try {
    message = JSON.parse(trigger.payload.split('$n').join(String(next))) as Json;
  } catch {
    message = undefined;
  }
  return restTargets(diagram, trigger.id).map((t) => {
    const preview: TriggerRequestPreview = { id: t.edgeId, label: `${t.service} · ${endpointLabel(t.endpoint)}` };
    if (message === undefined) return preview;
    const request = buildTriggerRequest(t.endpoint, message);
    if (!request.ok) return { ...preview, error: request.error };
    return { ...preview, request: `${request.method} ${request.path}${request.body === null ? '' : `  ${JSON.stringify(request.body)}`}` };
  });
}

function payloadError(payload: string): string | undefined {
  try {
    JSON.parse(payload.split('$n').join('1'));
    return undefined;
  } catch {
    return 'Il messaggio non è JSON valido.';
  }
}

export function DesignerPage() {
  const { diagram, update, replace } = useDiagram();
  const sim = useSimulation(diagram);
  const { theme, setTheme } = useTheme();
  const locked = sim.running;

  const [selection, setSelection] = useState<CanvasSelection>(null);
  const [codeTab, setCodeTab] = useState<string | null>(null);
  const [confirmRemoval, setConfirmRemoval] = useState<string | null>(null);
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('events');
  const [notice, setNotice] = useState<NoticeProps | null>(null);
  const canvasApi = useRef<CanvasApi | null>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const { sizes: panelSizes, setSize: setPanelSize } = usePanelSizes();

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(timer);
  }, [notice]);

  // ---------- selezione ----------
  const select = useCallback((next: CanvasSelection) => {
    setSelection((current) => {
      if (current?.id !== next?.id) {
        setCodeTab(null);
        setConfirmRemoval(null);
      }
      return next;
    });
  }, []);

  // ---------- componenti e collegamenti ----------
  const add = useCallback(
    (type: NodeType, position?: Position) => {
      if (locked) return;
      const at = position ?? canvasApi.current?.viewportCenter() ?? { x: 0, y: 0 };
      update((d) => {
        const result = addNode(d, type, { x: Math.round(at.x - 100), y: Math.round(at.y - 30) });
        select({ kind: 'node', id: result.nodeId });
        return result.diagram;
      });
    },
    [locked, update, select],
  );

  const deleteNode = useCallback(
    (id: string) => {
      if (locked) return;
      update((d) => removeNode(d, id));
      setSelection((s) => (s?.id === id ? null : s));
    },
    [locked, update],
  );

  const deleteEdge = useCallback(
    (id: string) => {
      if (locked) return;
      update((d) => removeEdge(d, id));
      setSelection((s) => (s?.id === id ? null : s));
    },
    [locked, update],
  );

  const connect = useCallback(
    (from: PortRef, to: PortRef) => {
      update((d) => {
        const result = validateConnection(d, from, to);
        if (!result.ok) {
          setNotice({ message: result.reason, tone: 'error' });
          return d;
        }
        const added = addEdge(d, result.edge);
        select({ kind: 'edge', id: added.edgeId });
        return added.diagram;
      });
    },
    [update, select],
  );

  const isValidConnection = useCallback((from: PortRef, to: PortRef) => validateConnection(diagram, from, to).ok, [diagram]);

  const explainInvalid = useCallback(
    (from: PortRef, to: PortRef) => {
      const result = validateConnection(diagram, from, to);
      if (!result.ok) setNotice({ message: result.reason, tone: 'error' });
    },
    [diagram],
  );

  const handleCanvasReady = useCallback((api: CanvasApi) => {
    canvasApi.current = api;
  }, []);

  // ---------- import / export ----------
  const importFile = async (file: File) => {
    try {
      const next = parseDiagram(await file.text());
      startFrom(next);
      setNotice({ message: `Importato «${next.name}».`, tone: 'success' });
    } catch (error) {
      setNotice({ message: error instanceof Error ? error.message : 'Importazione non riuscita.', tone: 'error' });
    }
  };

  const exportFile = (format: ExportFormat) => {
    const [content, extension, type] =
      format === 'drawio'
        ? [exportDrawio(diagram), 'drawio', 'application/vnd.jgraph.mxfile']
        : [serializeDiagram(diagram), 'json', 'application/json'];
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${diagram.name.trim().replace(/[^\w.-]+/g, '-') || 'diagramma'}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  /** Sostituisce il diagramma, azzera la simulazione e inquadra il nuovo contenuto. */
  const startFrom = (next: Diagram) => {
    replace(next);
    sim.reset();
    select(null);
    canvasApi.current?.fitView();
  };
  /** Chiede conferma solo se il diagramma attuale ha qualcosa da perdere. */
  const confirmReplace = (what: string) =>
    diagram.nodes.length === 0 ||
    window.confirm(`Sostituire «${diagram.name}» con ${what}? Le modifiche non esportate andranno perse.`);
  const newDiagram = () => {
    if (confirmReplace('un diagramma vuoto')) startFrom(createEmptyDiagram());
  };
  const loadExample = () => {
    if (confirmReplace('l’esempio')) startFrom(createExampleDiagram());
  };

  // ---------- viste ----------
  const nodes = useMemo(() => buildCanvasNodes(diagram, sim.state, selection, sim.fire), [diagram, sim.state, selection, sim.fire]);
  const edges = useMemo(() => buildCanvasEdges(diagram, sim.state, selection), [diagram, sim.state, selection]);

  const selectedNode = selection?.kind === 'node' ? diagram.nodes.find((n) => n.id === selection.id) : undefined;
  const selectedEdge = selection?.kind === 'edge' ? diagram.edges.find((e) => e.id === selection.id) : undefined;

  const renderInspector = () => {
    if (selectedEdge) {
      const message = selectedEdge.kind === 'message';
      const rest = selectedEdge.kind === 'rest' ? restTargets(diagram, selectedEdge.source.nodeId).find((t) => t.edgeId === selectedEdge.id) : undefined;
      const caller = diagram.nodes.find((n) => n.id === selectedEdge.source.nodeId);
      const fromTrigger = caller?.type === 'manualTrigger' || caller?.type === 'intervalTrigger';
      return (
        <EdgeDetails
          kind={selectedEdge.kind}
          from={describePort(diagram, selectedEdge.source.nodeId, selectedEdge.source.portId, message)}
          to={rest ? `${rest.service} · ${endpointLabel(rest.endpoint)}` : describePort(diagram, selectedEdge.target.nodeId, selectedEdge.target.portId, message)}
          snippet={rest && !fromTrigger ? callSnippet(rest.service, rest.endpoint) : undefined}
          fromTrigger={fromTrigger}
          messages={(sim.state.edgeMessages[selectedEdge.id] ?? []).map((m) => formatEdgeMessage(selectedEdge.kind, m))}
          locked={locked}
          onDelete={() => deleteEdge(selectedEdge.id)}
        />
      );
    }
    if (!selectedNode) return <InspectorHelp />;

    const id = selectedNode.id;
    const rename = (name: string) => update((d) => updateNode(d, id, { name }));
    const remove = () => deleteNode(id);

    switch (selectedNode.type) {
      case 'microservice': {
        const node = selectedNode;
        const stateOf = (portId: string) => (hasHandler(node, portId) ? ('code' as const) : ('missing' as const));
        const tabs: CodeTab[] = [
          ...node.inputs.map((p) => ({ id: p.id, label: p.name, kind: 'input' as const, state: stateOf(p.id) })),
          ...node.endpoints.map((e) => ({ id: e.id, label: endpointLabel(e), kind: 'endpoint' as const, state: stateOf(e.id) })),
          { id: SHARED_TAB, label: 'comune', kind: 'shared', state: 'shared' },
        ];
        const activeTab = tabs.find((t) => t.id === codeTab) ?? tabs[0]!;
        const activeCode = activeTab.state === 'shared' ? node.sharedCode : activeTab.state === 'code' ? (node.handlers[activeTab.id] ?? '') : null;
        const databases = diagram.edges
          .filter((e) => e.kind === 'database' && e.source.nodeId === id)
          .map((e) => diagram.nodes.find((n) => n.id === e.target.nodeId)?.name ?? '?');
        const calls = restTargets(diagram, id);
        const endpoints = node.endpoints.map((e) => ({
          ...e,
          hasHandler: hasHandler(node, e.id),
          confirmingRemoval: confirmRemoval === e.id,
          error:
            endpointPathError(e.path) ??
            (node.endpoints.some((o) => o.id !== e.id && o.method === e.method && o.path.replace(/\/+$/, '') === e.path.replace(/\/+$/, ''))
              ? `${endpointLabel(e)} è già definito: le richieste andranno al primo.`
              : undefined),
        }));
        return (
          <MicroserviceForm
            nodeId={id}
            name={node.name}
            inputs={node.inputs.map((p) => ({ ...p, hasHandler: hasHandler(node, p.id), confirmingRemoval: confirmRemoval === p.id }))}
            outputs={node.outputs}
            endpoints={endpoints}
            databases={databases}
            calls={calls.map((c) => ({ id: c.edgeId, label: `${c.service} · ${endpointLabel(c.endpoint)}`, snippet: callSnippet(c.service, c.endpoint) }))}
            tabs={tabs}
            activeTab={activeTab}
            activeCode={activeCode}
            locked={locked}
            onNameChange={rename}
            onRenameInput={(portId, name) => update((d) => renamePort(d, id, 'inputs', portId, name))}
            onRemoveInput={(portId) => {
              if (hasHandler(node, portId)) setConfirmRemoval(portId);
              else update((d) => removePort(d, id, 'inputs', portId));
            }}
            onConfirmRemoveInput={(portId) => {
              update((d) => removePort(d, id, 'inputs', portId));
              setConfirmRemoval(null);
            }}
            onCancelRemoveInput={() => setConfirmRemoval(null)}
            onAddInput={() =>
              update((d) => {
                const result = addPort(d, id, 'inputs');
                setCodeTab(result.portId);
                return result.diagram;
              })
            }
            onRenameOutput={(portId, name) => update((d) => renamePort(d, id, 'outputs', portId, name))}
            onRemoveOutput={(portId) => update((d) => removePort(d, id, 'outputs', portId))}
            onAddOutput={() => update((d) => addPort(d, id, 'outputs').diagram)}
            onChangeEndpoint={(endpointId, patch) => update((d) => updateEndpoint(d, id, endpointId, patch))}
            onRemoveEndpoint={(endpointId) => {
              if (hasHandler(node, endpointId)) setConfirmRemoval(endpointId);
              else update((d) => removeEndpoint(d, id, endpointId));
            }}
            onConfirmRemoveEndpoint={(endpointId) => {
              update((d) => removeEndpoint(d, id, endpointId));
              setConfirmRemoval(null);
            }}
            onAddEndpoint={() =>
              update((d) => {
                const result = addEndpoint(d, id);
                setCodeTab(result.endpointId);
                return result.diagram;
              })
            }
            onSelectTab={setCodeTab}
            onCodeChange={(code) =>
              update((d) => (activeTab.state === 'shared' ? setSharedCode(d, id, code) : setHandler(d, id, activeTab.id, code)))
            }
            onCreateHandler={() => {
              const endpoint = node.endpoints.find((e) => e.id === activeTab.id);
              update((d) => setHandler(d, id, activeTab.id, endpoint ? endpointTemplate(endpoint, calls) : handlerTemplate(node, activeTab.label, calls)));
            }}
            onRemoveHandler={() => update((d) => setHandler(d, id, activeTab.id, null))}
            onDelete={remove}
          />
        );
      }
      case 'topic': {
        const node = selectedNode;
        return (
          <TopicForm
            name={node.name}
            retention={node.retention}
            listeners={diagram.edges.filter((e) => e.source.nodeId === id).map((e) => describePort(diagram, e.target.nodeId, e.target.portId, true))}
            recentMessages={(sim.state.topicMessages[id] ?? []).map((m) => `${formatTime(m.time)}  ${JSON.stringify(m.message)}`)}
            locked={locked}
            onNameChange={rename}
            onRetentionChange={(retention) => update((d) => updateNode<TopicNode>(d, id, { retention }))}
            onDelete={remove}
          />
        );
      }
      case 'database': {
        const node = selectedNode;
        const initial = parseInitialData(node);
        return (
          <DatabaseForm
            name={node.name}
            nameHint={IDENTIFIER.test(node.name) ? `Nel codice: db.${node.name}` : `Nel codice: db['${node.name}']`}
            initialData={node.initialData}
            initialDataError={initial.ok ? undefined : initial.error}
            currentContent={JSON.stringify(databaseContent(sim.state, node), null, 2)}
            locked={locked}
            onNameChange={rename}
            onInitialDataChange={(initialData) => update((d) => updateNode<DatabaseNode>(d, id, { initialData }))}
            onDelete={remove}
          />
        );
      }
      case 'manualTrigger':
      case 'intervalTrigger': {
        const node = selectedNode;
        return (
          <TriggerForm
            variant={node.type === 'manualTrigger' ? 'manual' : 'interval'}
            name={node.name}
            payload={node.payload}
            payloadError={payloadError(node.payload)}
            intervalMs={node.type === 'intervalTrigger' ? node.intervalMs : 0}
            fired={sim.state.triggerCounts[id] ?? 0}
            requests={triggerRequests(diagram, node, (sim.state.triggerCounts[id] ?? 0) + 1)}
            locked={locked}
            onNameChange={rename}
            onPayloadChange={(payload) => update((d) => updateNode<TriggerNode>(d, id, { payload }))}
            onIntervalChange={(intervalMs) => update((d) => updateNode<IntervalTriggerNode>(d, id, { intervalMs }))}
            onFire={() => sim.fire(id)}
            onDelete={remove}
          />
        );
      }
    }
  };

  // ---------- pannelli ridimensionabili ----------
  const libraryBounds = useCallback(() => {
    const width = workspaceRef.current?.clientWidth ?? window.innerWidth;
    return { min: PANEL_LIMITS.library.min, max: Math.min(PANEL_LIMITS.library.max, width * 0.3) };
  }, []);

  const inspectorBounds = useCallback(() => {
    const width = workspaceRef.current?.clientWidth ?? window.innerWidth;
    const library = document.getElementById(PANEL_IDS.library)?.offsetWidth ?? 0;
    return { min: PANEL_LIMITS.inspector.min, max: Math.min(PANEL_LIMITS.inspector.max, width - library - PANEL_LIMITS.canvasMin) };
  }, []);

  const consoleBounds = useCallback(
    () => ({ min: PANEL_LIMITS.console.min, max: Math.max(PANEL_LIMITS.console.min, window.innerHeight * PANEL_LIMITS.console.maxShare) }),
    [],
  );

  const workspaceStyle = {
    ...(panelSizes.library !== undefined && { '--library-width': `${panelSizes.library}px` }),
    ...(panelSizes.inspector !== undefined && { '--inspector-width': `${panelSizes.inspector}px` }),
  } as CSSProperties;
  const consoleStyle = (panelSizes.console !== undefined ? { '--console-height': `${panelSizes.console}px` } : {}) as CSSProperties;

  return (
    <div className={styles.page}>
      <DesignerToolbar
        homeTo={routes.home}
        name={diagram.name}
        locked={locked}
        running={sim.running}
        timeLabel={formatTime(sim.state.time)}
        speed={sim.speed}
        speeds={SPEEDS}
        onNameChange={(name) => update((d) => renameDiagram(d, name))}
        onImportFile={importFile}
        onExport={exportFile}
        onNew={newDiagram}
        onLoadExample={loadExample}
        onToggleRunning={() => {
          if (!sim.running) setConsoleTab('events');
          sim.toggleRunning();
        }}
        onStep={sim.step}
        onReset={sim.reset}
        onSpeedChange={sim.setSpeed}
        theme={theme}
        onThemeChange={setTheme}
      />
      <div ref={workspaceRef} className={styles.workspace} style={workspaceStyle}>
        <LibraryPanel id={PANEL_IDS.library} items={LIBRARY} disabled={locked} onAdd={(type) => add(type)} />
        <ResizeHandle
          orientation="vertical"
          controls={PANEL_IDS.library}
          label="Ridimensiona la libreria"
          grow={1}
          bounds={libraryBounds}
          onResize={(size) => setPanelSize('library', size)}
          onReset={() => setPanelSize('library', undefined)}
        />
        <main className={styles.canvas}>
          {locked && <div className={styles.lockBanner}>Simulazione in corso · modifica bloccata</div>}
          {diagram.nodes.length === 0 && (
            <div className={styles.emptyState}>
              <strong>Il diagramma è vuoto</strong>
              <span>Trascina un componente dalla libreria, o cliccalo per aggiungerlo al centro.</span>
              <button type="button" className={styles.emptyAction} onClick={loadExample}>
                Oppure parti dall’esempio
              </button>
            </div>
          )}
          <DesignerCanvas
            nodes={nodes}
            edges={edges}
            locked={locked}
            isValidConnection={isValidConnection}
            onConnect={connect}
            onInvalidConnection={explainInvalid}
            onMoveNode={(nodeId, position) => update((d) => moveNode(d, nodeId, position))}
            onSelect={select}
            onDeleteNode={deleteNode}
            onDeleteEdge={deleteEdge}
            onDropComponent={add}
            onReady={handleCanvasReady}
          />
          {notice && <Notice {...notice} />}
        </main>
        <ResizeHandle
          orientation="vertical"
          controls={PANEL_IDS.inspector}
          label="Ridimensiona il pannello dei dettagli"
          grow={-1}
          bounds={inspectorBounds}
          onResize={(size) => setPanelSize('inspector', size)}
          onReset={() => setPanelSize('inspector', undefined)}
        />
        <InspectorPanel id={PANEL_IDS.inspector}>{renderInspector()}</InspectorPanel>
      </div>
      <ResizeHandle
        orientation="horizontal"
        controls={PANEL_IDS.console}
        label="Ridimensiona la console di stato"
        grow={-1}
        bounds={consoleBounds}
        onResize={(size) => setPanelSize('console', size)}
        onReset={() => setPanelSize('console', undefined)}
      />
      <div id={PANEL_IDS.console} className={styles.console} style={consoleStyle}>
        <EventConsole
          activeTab={consoleTab}
          events={buildConsoleEvents(sim.state)}
          topics={buildTopicSections(diagram, sim.state)}
          databases={buildDatabaseSections(diagram, sim.state)}
          onTabChange={setConsoleTab}
        />
      </div>
    </div>
  );
}
