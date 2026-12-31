// The address of one family notice or classified. The work is in play/notice-link.mjs.
import { noticeLink } from '../../play/notice-link.mjs';
export const onRequestGet = ({ request, env }) => noticeLink(env.DB, new URL(request.url));
