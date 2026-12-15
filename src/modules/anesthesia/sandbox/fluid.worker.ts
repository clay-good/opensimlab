/// <reference lib="webworker" />
/**
 * The fluid view's run, off the page (see `fluid-run.ts` for why). The page
 * sends a checked state and the patient built from its lesson; the worker
 * answers with the run, or the error, tagged with the request it answers.
 */
import type { PatientProfile } from '@anesthesia/physiology';
import { runFluidOnProfile } from './fluid-run';
import type { FluidState } from './fluid-sandbox';

self.onmessage = (event: MessageEvent<{ id: number; profile: PatientProfile; state: FluidState }>) => {
  const { id, profile, state } = event.data;
  try {
    self.postMessage({ id, run: runFluidOnProfile(profile, state) });
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
  }
};
