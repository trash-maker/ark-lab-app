/// <reference lib="webworker" />
import { executeHandler, type HandlerRequest } from '@ark-lab/sim-engine';

interface WorkerRequest {
  id: number;
  request: HandlerRequest;
}

const scope = self as unknown as DedicatedWorkerGlobalScope;

scope.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { id, request } = event.data;
  const result = await executeHandler(request);
  scope.postMessage({ id, result });
};
