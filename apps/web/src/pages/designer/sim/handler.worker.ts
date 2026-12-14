/// <reference lib="webworker" />
import { executeService, type ExecutionRequest } from '@ark-lab/sim-engine';

interface WorkerRequest {
  id: number;
  request: ExecutionRequest;
}

const scope = self as unknown as DedicatedWorkerGlobalScope;

scope.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { id, request } = event.data;
  const result = await executeService(request);
  scope.postMessage({ id, result });
};
