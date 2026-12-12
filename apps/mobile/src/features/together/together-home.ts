import { currencyOf, type Currency } from '@6pm/domain';

import type { SqlDatabase } from '../../data/table';
import type { InHome } from '../../data/together-moves';
import type { ApiClient } from '../api/api-client';

/**
 * How this phone counts a contribution to a pot kept in another currency against its own plan.
 * Travel/FX and the upstream server are gone, so there is no rate source left: a pot in the home
 * currency counts as itself, and a foreign-currency contribution waits (null) rather than count
 * on a guess. The parameters stay so the together provider keeps its shape until together is cut.
 */
export function inHomeFor(_db: SqlDatabase, _api: ApiClient, home: Currency): InHome {
  return (amount, code) => (currencyOf(code).code === home.code ? amount : null);
}
