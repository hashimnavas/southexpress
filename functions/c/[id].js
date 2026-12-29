// A challenge sent to a friend. The work is in play/card.mjs.
import { card } from '../../play/card.mjs';
export const onRequestGet = ({ request, env }) => card(env.DB, new URL(request.url));
