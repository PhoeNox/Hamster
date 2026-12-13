import { createHistoryGuard } from './historyGuard';

export const { onBack, warnBeforeUnload } = createHistoryGuard(window.history, window);
