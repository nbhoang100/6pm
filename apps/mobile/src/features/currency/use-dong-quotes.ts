/**
 * Đồng quotes for changing the plan's currency. Travel/FX and the upstream server are gone, so
 * there is no rate source left: every lookup is null and a planned currency change is refused
 * with the existing "no rate" message. SpendMate counts đồng only. The hook stays so the old
 * currency sheet keeps its shape until that route is cut.
 */
export function useDongQuotes(): (code: string) => string | null {
  return () => null;
}
