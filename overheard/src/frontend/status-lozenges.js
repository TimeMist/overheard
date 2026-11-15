// How each code-computed status is shown. "Possible" and "New" never claim anything to players.
export const STATUS = {
  fixed: ['success', 'Fixed'],
  in_beta: ['inprogress', 'In beta'],
  planned: ['new', 'Planned'],
  known: ['default', 'Known'],
  'regression?': ['removed', 'Regression?'],
  caused: ['moved', 'Caused by a change'],
  possible: ['default', 'Possible match, check it'],
  new: ['moved', 'New'],
  checking: ['default', 'Checking…'],
};

// Forge prefixes resolver errors with its own sentence; show only ours.
export const errorText = (e) => String(e?.message ?? e).replace(/^There was an error invoking the function - /, '');
