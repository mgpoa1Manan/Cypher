/**
 * @file stop_manager.ts
 * @description Central Stop & Emergency Cancellation Coordinator for CYPHER.
 * 
 * Highest Priority System: Immediately halts audio speech, microphone listening,
 * aborts pending Gemini requests, closes camera streams, cancels pending confirmations,
 * and restores the interface to a calm stopped/idle standby state.
 */

type StopListener = (reason?: string) => void;

class StopManager {
  private stopListeners: Set<StopListener> = new Set();
  private abortControllers: Set<AbortController> = new Set();
  private isCurrentlyStopping: boolean = false;

  /**
   * Registers an AbortController so active network/Gemini queries can be terminated.
   */
  public registerAbortController(controller: AbortController): () => void {
    this.abortControllers.add(controller);
    return () => {
      this.abortControllers.delete(controller);
    };
  }

  /**
   * Registers a cleanup callback that must run whenever STOP is invoked.
   */
  public registerStopCallback(listener: StopListener): () => void {
    this.stopListeners.add(listener);
    return () => {
      this.stopListeners.delete(listener);
    };
  }

  /**
   * Triggers immediate system-wide STOP.
   * This is synchronous and higher priority than any ongoing async task.
   */
  public triggerStop(source: string = 'User Command'): void {
    this.isCurrentlyStopping = true;

    // 1. Abort all active fetch / Gemini controllers
    for (const controller of this.abortControllers) {
      try {
        controller.abort();
      } catch (err) {
        console.error('[StopManager] Error aborting controller', err);
      }
    }
    this.abortControllers.clear();

    // 2. Notify all registered subsystems (speech, mic, camera, modals)
    for (const listener of this.stopListeners) {
      try {
        listener();
      } catch (err) {
        console.error('[StopManager] Error invoking stop callback', err);
      }
    }

    setTimeout(() => {
      this.isCurrentlyStopping = false;
    }, 100);
  }

  public isStopping(): boolean {
    return this.isCurrentlyStopping;
  }
}

export const stopManager = new StopManager();
