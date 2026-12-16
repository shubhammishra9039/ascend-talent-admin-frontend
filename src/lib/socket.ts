import { io, type Socket } from 'socket.io-client';
import { env } from '@/lib/env';

/**
 * Socket.IO is only a signal: events tell the panel *that* something changed, and the panel
 * re-fetches from REST. The access token goes in the handshake; a new one is used on every reconnect.
 */
export function createSocket(getToken: () => string | null): Socket {
  return io(env.socketUrl, {
    autoConnect: false,
    transports: ['websocket'],
    withCredentials: true,
    auth: (cb) => cb({ token: getToken() }),
    reconnectionDelayMax: 10_000,
  });
}
