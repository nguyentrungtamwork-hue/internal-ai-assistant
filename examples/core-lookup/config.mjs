// Every limit in one place. Sample values: set your own in templates/06.
export const LIMITS = {
  questionMax: 500, historyTurns: 6,
  modelCalls: 5, toolsPerReply: 3, toolsPerTurn: 6,
  toolMs: 10_000, turnMs: 60_000,
  rowsToModel: 20, rowsToView: 200,
  minYear: 2020, maxYear: 2100, timeZone: 'UTC',
};

// The only sentences the server itself says. No details, no data.
export const SAY = {
  bad_input: 'Invalid request.',
  inactive: "This account can't use the assistant right now.",
  quota: "You've used up your questions for now. Try again later.",
  no_permission: "You don't have permission to view this.",
  no_data_yet: 'There is no data for that period yet.',
  not_looked_up: "I couldn't look up the figures, please try again.",
  too_complex: 'This question is too complex, please ask something narrower.',
  stopped: 'Stopped.',
  timed_out: 'Out of time, please try again.',
  refused: "The assistant can't answer this question.",
  failed: 'Something went wrong, please try again.',
  cut_off: 'The answer was cut off because it was too long.',
  partial: "Some of this couldn't be looked up, please try again.",
};
