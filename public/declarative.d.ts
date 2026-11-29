// webmcp-types 0.2.1 covers document.modelContext but not the declarative
// form API. These two members come from developer.chrome.com/docs/ai/webmcp/declarative-api.
interface SubmitEvent {
  /** True when an agent, not a person, submitted the form. */
  readonly agentInvoked?: boolean;
  /** Hands the agent a result for an agent-invoked submit. Call preventDefault() first. */
  respondWith?(result: Promise<unknown>): void;
}
