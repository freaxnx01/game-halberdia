/** One direct connection between two browsers (WebRTC). Only finds its way through the internet with the help of STUN; there is no TURN, so some company and mobile networks stay out. */
const STUN = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
const GATHER_MS = 5000;
const CONNECT_MS = 20_000;

export interface Link {
  /** The host begins. */
  offer(): Promise<string>;
  answer(sdp: string): Promise<string>;
  accept(sdp: string): Promise<void>;
  send(text: string): void;
  close(): void;
}
export interface LinkEvents { open(): void; message(text: string): void; /** Could not connect, or the connection is gone; said once. */ closed(ever: boolean): void }

export function createLink(on: LinkEvents): Link {
  const pc = new RTCPeerConnection({ iceServers: STUN });
  let channel: RTCDataChannel | null = null;
  let [ever, done] = [false, false];
  let timer = 0;
  const end = (tell: boolean) => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    try { pc.close(); } catch { /* gone already */ }
    if (tell) on.closed(ever);
  };
  const use = (made: RTCDataChannel) => {
    channel = made;
    made.addEventListener('open', () => { if (done) return; ever = true; clearTimeout(timer); on.open(); });
    made.addEventListener('message', (e) => { if (!done && typeof e.data === 'string') on.message(e.data); });
    made.addEventListener('close', () => end(true));
  };
  pc.addEventListener('datachannel', (e) => use(e.channel));
  pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') end(true); });
  /** All ways this browser can be reached go into one message. */
  const gathered = () => new Promise<void>((resolve) => {
    const check = () => { if (pc.iceGatheringState === 'complete') resolve(); };
    pc.addEventListener('icegatheringstatechange', check);
    setTimeout(resolve, GATHER_MS);
    check();
  });
  const patience = () => { timer = setTimeout(() => { if (!ever) end(true); }, CONNECT_MS) as unknown as number; };
  return {
    offer: async () => {
      use(pc.createDataChannel('game'));
      await pc.setLocalDescription(await pc.createOffer());
      await gathered();
      patience();
      return pc.localDescription!.sdp;
    },
    answer: async (sdp) => {
      await pc.setRemoteDescription({ type: 'offer', sdp });
      await pc.setLocalDescription(await pc.createAnswer());
      await gathered();
      patience();
      return pc.localDescription!.sdp;
    },
    accept: (sdp) => pc.setRemoteDescription({ type: 'answer', sdp }),
    send: (text) => { if (channel?.readyState === 'open') channel.send(text); },
    close: () => end(false),
  };
}
