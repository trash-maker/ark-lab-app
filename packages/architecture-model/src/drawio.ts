import { endpointLabel, getPorts, hasHandler, PORT_DB, PORT_HTTP } from './ports';
import type { ArchitectureEdge, ArchitectureNode, Diagram, MicroserviceNode } from './types';

/**
 * Esportazione nel formato di draw.io (diagrams.net): un file `.drawio` con il modello mxGraph in XML
 * non compresso, apribile e modificabile in draw.io.
 *
 * Ogni componente diventa una forma con i suoi attacchi (pallini) come elementi figli: i collegamenti
 * partono e arrivano esattamente sull'ingresso o sull'uscita giusta, come nel designer.
 * Codice delle funzioni, messaggi dei trigger e dati iniziali dei database diventano tooltip.
 */

/** Dimensioni delle forme esportate, vicine a quelle del canvas del designer. */
export const DRAWIO_LAYOUT = {
  microservice: { width: 220, header: 44, row: 24, padding: 6, apiHeader: 22, dbRow: 26 },
  topic: { width: 180, height: 56 },
  database: { width: 160, height: 76 },
  trigger: { width: 180, height: 52 },
  port: 10,
} as const;

const COLORS = {
  text: '#0f172a',
  muted: '#64748b',
  port: '#475569',
  edge: '#64748b',
  microservice: { fill: '#eef2ff', stroke: '#6366f1', body: '#ffffff', out: '#4f46e5' },
  topic: { fill: '#ffedd5', stroke: '#fb923c' },
  database: { fill: '#ccfbf1', stroke: '#0f766e' },
  rest: { stroke: '#0284c7' },
  trigger: { fill: '#ede9fe', stroke: '#7c3aed' },
} as const;

interface Size {
  width: number;
  height: number;
}

/** Testo sicuro dentro un'etichetta HTML di draw.io. */
function html(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Testo sicuro come valore di un attributo XML (a capo e tabulazioni conservati). */
function attr(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\r?\n/g, '&#10;')
    .replace(/\t/g, '&#9;');
}

const style = (entries: Record<string, string | number>): string =>
  Object.entries(entries)
    .map(([k, v]) => (v === '' ? k : `${k}=${v}`))
    .join(';') + ';';

const title = (name: string, subtitle: string): string =>
  `<b>${html(name)}</b><br><font style="font-size: 10px;" color="${COLORS.muted}">${html(subtitle)}</font>`;

export const drawioIds = {
  node: (nodeId: string) => `n-${nodeId}`,
  port: (nodeId: string, portId: string) => `p-${nodeId}-${portId}`,
  label: (nodeId: string, portId: string) => `l-${nodeId}-${portId}`,
  edge: (edgeId: string) => `e-${edgeId}`,
};

const portRows = (node: MicroserviceNode) => Math.max(node.inputs.length, node.outputs.length, 1);
/** Inizio della sezione degli endpoint (o del piede, se non ce ne sono). */
const microserviceApiTop = (node: MicroserviceNode) => {
  const m = DRAWIO_LAYOUT.microservice;
  return m.header + m.padding * 2 + portRows(node) * m.row;
};
const endpointsHeight = (node: MicroserviceNode) => {
  const m = DRAWIO_LAYOUT.microservice;
  return node.endpoints.length > 0 ? m.apiHeader + node.endpoints.length * m.row + m.padding : 0;
};

/** Dimensioni della forma di un componente. */
export function drawioNodeSize(node: ArchitectureNode): Size {
  const L = DRAWIO_LAYOUT;
  switch (node.type) {
    case 'microservice': {
      const m = L.microservice;
      return { width: m.width, height: microserviceApiTop(node) + endpointsHeight(node) + m.dbRow };
    }
    case 'topic':
      return { ...L.topic };
    case 'database':
      return { ...L.database };
    case 'manualTrigger':
    case 'intervalTrigger':
      return { ...L.trigger };
  }
}

class XmlCells {
  private readonly lines: string[] = [];

  /** Una cella, con tooltip facoltativo (in draw.io il tooltip richiede un UserObject). */
  add(cell: {
    id: string;
    value?: string;
    style: string;
    parent: string;
    vertex?: boolean;
    source?: string;
    target?: string;
    geometry: string;
    tooltip?: string;
  }): void {
    const kind = cell.vertex === false ? 'edge="1"' : 'vertex="1"';
    const ends = `${cell.source ? ` source="${attr(cell.source)}"` : ''}${cell.target ? ` target="${attr(cell.target)}"` : ''}`;
    const value = attr(cell.value ?? '');
    if (cell.tooltip !== undefined) {
      this.lines.push(
        `<UserObject label="${value}" tooltip="${attr(cell.tooltip)}" id="${attr(cell.id)}">` +
          `<mxCell style="${attr(cell.style)}" parent="${attr(cell.parent)}" ${kind}${ends}>${cell.geometry}</mxCell>` +
          `</UserObject>`,
      );
    } else {
      this.lines.push(
        `<mxCell id="${attr(cell.id)}" value="${value}" style="${attr(cell.style)}" parent="${attr(cell.parent)}" ${kind}${ends}>${cell.geometry}</mxCell>`,
      );
    }
  }

  toString(): string {
    return this.lines.map((l) => `        ${l}`).join('\n');
  }
}

const geometry = (x: number, y: number, width: number, height: number): string =>
  `<mxGeometry x="${x}" y="${y}" width="${width}" height="${height}" as="geometry" />`;

const PORT_BASE = { ellipse: '', html: 1, aspect: 'fixed', fillColor: '#ffffff', strokeWidth: 2, resizable: 0, movable: 0, rotatable: 0 };

function addPortDot(cells: XmlCells, node: ArchitectureNode, portId: string, x: number, y: number, color: string, extra: Record<string, string | number> = {}, tooltip?: string) {
  const d = DRAWIO_LAYOUT.port;
  cells.add({
    id: drawioIds.port(node.id, portId),
    style: style({ ...PORT_BASE, strokeColor: color, ...extra }),
    parent: drawioIds.node(node.id),
    geometry: geometry(x - d / 2, y - d / 2, d, d),
    tooltip,
  });
}

function addMicroservice(cells: XmlCells, node: MicroserviceNode, size: Size) {
  const m = DRAWIO_LAYOUT.microservice;
  const c = COLORS.microservice;
  cells.add({
    id: drawioIds.node(node.id),
    value: title(node.name, 'Microservizio'),
    style: style({
      swimlane: '',
      html: 1,
      whiteSpace: 'wrap',
      rounded: 1,
      arcSize: 6,
      startSize: m.header,
      fillColor: c.fill,
      swimlaneFillColor: c.body,
      strokeColor: c.stroke,
      fontColor: COLORS.text,
      fontSize: 12,
      align: 'left',
      spacingLeft: 12,
      collapsible: 0,
      container: 1,
    }),
    parent: '1',
    geometry: geometry(node.position.x, node.position.y, size.width, size.height),
    tooltip: node.sharedCode.trim() ? `Codice comune:\n${node.sharedCode}` : undefined,
  });

  const rowY = (i: number) => m.header + m.padding + i * m.row;
  const labelStyle = (align: 'left' | 'right', extra: Record<string, string | number> = {}) =>
    style({ text: '', html: 1, align, verticalAlign: 'middle', [align === 'left' ? 'spacingLeft' : 'spacingRight']: 12, fontSize: 11, fontColor: '#334155', strokeColor: 'none', fillColor: 'none', connectable: 0, movable: 0, resizable: 0, ...extra });

  node.inputs.forEach((port, i) => {
    const handler = hasHandler(node, port.id) ? node.handlers[port.id] : undefined;
    const tooltip = handler !== undefined ? `Funzione per «${port.name}»:\n${handler}` : `«${port.name}»: nessuna funzione, i messaggi vengono ignorati.`;
    cells.add({
      id: drawioIds.label(node.id, port.id),
      value: html(port.name),
      style: labelStyle('left', handler === undefined ? { fontStyle: 2, fontColor: COLORS.muted } : {}),
      parent: drawioIds.node(node.id),
      geometry: geometry(0, rowY(i), size.width / 2, m.row),
      tooltip,
    });
    addPortDot(cells, node, port.id, 0, rowY(i) + m.row / 2, handler === undefined ? COLORS.muted : COLORS.port, handler === undefined ? { dashed: 1, dashPattern: '2 2' } : {}, tooltip);
  });

  node.outputs.forEach((port, i) => {
    cells.add({
      id: drawioIds.label(node.id, port.id),
      value: html(port.name),
      style: labelStyle('right'),
      parent: drawioIds.node(node.id),
      geometry: geometry(size.width / 2, rowY(i), size.width / 2, m.row),
    });
    addPortDot(cells, node, port.id, size.width, rowY(i) + m.row / 2, c.out);
  });

  const muted = { text: '', html: 1, verticalAlign: 'middle', strokeColor: 'none', fillColor: 'none', connectable: 0, movable: 0, resizable: 0 };
  const rhombus = { shape: 'rhombus', aspect: 'fixed' };

  if (node.endpoints.length > 0) {
    const top = microserviceApiTop(node);
    cells.add({
      id: drawioIds.label(node.id, 'endpoints'),
      value: 'API REST',
      style: style({ ...muted, align: 'left', spacingLeft: 12, fontSize: 10, fontStyle: 1, fontColor: COLORS.rest.stroke }),
      parent: drawioIds.node(node.id),
      geometry: geometry(0, top, size.width, m.apiHeader),
    });
    node.endpoints.forEach((endpoint, i) => {
      const handler = hasHandler(node, endpoint.id) ? node.handlers[endpoint.id] : undefined;
      const label = endpointLabel(endpoint);
      const tooltip = handler !== undefined ? `Funzione per ${label}:\n${handler}` : `${label}: nessuna funzione, risponde 501.`;
      const y = top + m.apiHeader + i * m.row;
      cells.add({
        id: drawioIds.label(node.id, endpoint.id),
        value: `<b>${html(endpoint.method)}</b> ${html(endpoint.path)}`,
        style: labelStyle('left', { fontFamily: 'monospace', ...(handler === undefined ? { fontStyle: 2, fontColor: COLORS.muted } : {}) }),
        parent: drawioIds.node(node.id),
        geometry: geometry(0, y, size.width, m.row),
        tooltip,
      });
      addPortDot(cells, node, endpoint.id, 0, y + m.row / 2, handler === undefined ? COLORS.muted : COLORS.rest.stroke, handler === undefined ? { ...rhombus, dashed: 1, dashPattern: '2 2' } : rhombus, tooltip);
    });
  }

  const footer = size.height - m.dbRow;
  cells.add({
    id: drawioIds.label(node.id, PORT_DB),
    value: 'database',
    style: style({ ...muted, align: 'center', fontSize: 10, fontColor: COLORS.database.stroke }),
    parent: drawioIds.node(node.id),
    geometry: geometry(0, footer, size.width / 2, m.dbRow - 6),
  });
  addPortDot(cells, node, PORT_DB, size.width / 4, size.height, COLORS.database.stroke);
  cells.add({
    id: drawioIds.label(node.id, PORT_HTTP),
    value: 'chiamate REST',
    style: style({ ...muted, align: 'right', spacingRight: 12, fontSize: 10, fontColor: COLORS.rest.stroke }),
    parent: drawioIds.node(node.id),
    geometry: geometry(size.width / 2, footer, size.width / 2, m.dbRow),
  });
  addPortDot(cells, node, PORT_HTTP, size.width, footer + m.dbRow / 2, COLORS.rest.stroke, rhombus, 'chiamate REST: si collega agli endpoint degli altri microservizi');
}

function addNode(cells: XmlCells, node: ArchitectureNode): void {
  const size = drawioNodeSize(node);
  const geo = geometry(node.position.x, node.position.y, size.width, size.height);
  const shape = { html: 1, whiteSpace: 'wrap', fontColor: COLORS.text, fontSize: 12, container: 1, collapsible: 0, strokeWidth: 2 };
  switch (node.type) {
    case 'microservice':
      addMicroservice(cells, node, size);
      return;
    case 'topic':
      cells.add({
        id: drawioIds.node(node.id),
        value: title(node.name, `Topic Kafka · ultimi ${node.retention} messaggi`),
        style: style({ rounded: 1, arcSize: 50, fillColor: COLORS.topic.fill, strokeColor: COLORS.topic.stroke, ...shape }),
        parent: '1',
        geometry: geo,
      });
      for (const port of getPorts(node)) {
        addPortDot(cells, node, port.id, port.direction === 'in' ? 0 : size.width, size.height / 2, port.direction === 'in' ? COLORS.port : COLORS.microservice.out);
      }
      return;
    case 'database':
      cells.add({
        id: drawioIds.node(node.id),
        value: title(node.name, 'Database'),
        style: style({ shape: 'cylinder3', boundedLbl: 1, backgroundOutline: 1, size: 10, fillColor: COLORS.database.fill, strokeColor: COLORS.database.stroke, ...shape }),
        parent: '1',
        geometry: geo,
        tooltip: `Dati iniziali:\n${node.initialData}`,
      });
      addPortDot(cells, node, 'db', size.width / 2, 0, COLORS.database.stroke);
      return;
    case 'manualTrigger':
    case 'intervalTrigger': {
      const subtitle = node.type === 'manualTrigger' ? 'Trigger manuale' : `Trigger · ogni ${node.intervalMs / 1000} s`;
      cells.add({
        id: drawioIds.node(node.id),
        value: title(`${node.type === 'manualTrigger' ? '▶' : '↻'} ${node.name}`, subtitle),
        style: style({ rounded: 1, arcSize: 50, fillColor: COLORS.trigger.fill, strokeColor: COLORS.trigger.stroke, ...shape }),
        parent: '1',
        geometry: geo,
        tooltip: `Messaggio inviato:\n${node.payload}`,
      });
      addPortDot(cells, node, 'out', size.width, size.height / 2, COLORS.trigger.stroke);
      return;
    }
  }
}

function addEdge(cells: XmlCells, edge: ArchitectureEdge): void {
  const isDb = edge.kind === 'database';
  const isRest = edge.kind === 'rest';
  cells.add({
    id: drawioIds.edge(edge.id),
    style: style({
      edgeStyle: 'orthogonalEdgeStyle',
      rounded: 1,
      orthogonalLoop: 1,
      jettySize: 'auto',
      html: 1,
      strokeWidth: 2,
      strokeColor: isDb ? COLORS.database.stroke : isRest ? COLORS.rest.stroke : COLORS.edge,
      endArrow: isDb ? 'none' : 'block',
      endFill: 1,
      ...(isDb ? { dashed: 1, dashPattern: '6 5' } : {}),
    }),
    parent: '1',
    vertex: false,
    source: drawioIds.port(edge.source.nodeId, edge.source.portId),
    target: drawioIds.port(edge.target.nodeId, edge.target.portId),
    geometry: '<mxGeometry relative="1" as="geometry" />',
  });
}

/** Converte il diagramma in un file `.drawio` (XML non compresso). */
export function exportDrawio(diagram: Diagram): string {
  const cells = new XmlCells();
  const nodeIds = new Set(diagram.nodes.map((n) => n.id));
  for (const node of diagram.nodes) addNode(cells, node);
  for (const edge of diagram.edges) {
    // Un collegamento verso un componente inesistente renderebbe il file non valido per draw.io.
    if (nodeIds.has(edge.source.nodeId) && nodeIds.has(edge.target.nodeId)) addEdge(cells, edge);
  }
  return [
    '<mxfile host="Ark Lab" agent="Ark Lab" type="device">',
    `  <diagram id="ark-lab" name="${attr(diagram.name || 'Diagramma')}">`,
    '    <mxGraphModel grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" math="0" shadow="0">',
    '      <root>',
    '        <mxCell id="0" />',
    '        <mxCell id="1" parent="0" />',
    cells.toString(),
    '      </root>',
    '    </mxGraphModel>',
    '  </diagram>',
    '</mxfile>',
    '',
  ].join('\n');
}
