'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { browserApiUrl } from '@/shared/config/env';
import type { CallSignal, MatchedPayload, QueuePreferences, ReportReason } from '@/shared/types/contracts';
import { useStrangerSession } from '@/modules/stranger/hooks/use-stranger-session';

export type MicState = 'idle' | 'requesting' | 'ready' | 'denied' | 'unsupported';
export type CallState = 'idle' | 'connecting' | 'connected' | 'unstable' | 'failed';

const FALLBACK_ICE: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];

async function loadIceServers(): Promise<RTCIceServer[]> {
  try {
    const res = await fetch(`${browserApiUrl()}/api/v1/call/ice-servers`);
    if (!res.ok) throw new Error();
    const json = (await res.json()) as { iceServers: RTCIceServer[] };
    return json.iceServers.length ? json.iceServers : FALLBACK_ICE;
  } catch {
    return FALLBACK_ICE;
  }
}

/**
 * Anonymous 1:1 voice call. Matchmaking/session handling comes from useStrangerSession;
 * this hook adds microphone capture and a WebRTC peer connection signaled over Socket.IO.
 * The peer that waited longer (initiator) sends the offer.
 */
export function useVoiceCall() {
  const session = useStrangerSession('voice');
  const { socket, start: startSession, next: nextSession, leave: leaveSession, stop: stopSession, report: reportSession } = session;

  const [micState, setMicState] = useState<MicState>('idle');
  const [callState, setCallState] = useState<CallState>('idle');
  const [muted, setMuted] = useState(false);
  const [partnerMuted, setPartnerMuted] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localRef = useRef<MediaStream | null>(null);
  const iceServersRef = useRef<RTCIceServer[]>(FALLBACK_ICE);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const mutedRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const teardownPeer = useCallback(() => {
    const pc = pcRef.current;
    pcRef.current = null;
    pendingIce.current = [];
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.close();
    }
    if (audioRef.current) audioRef.current.srcObject = null;
    setRemoteStream(null);
    setPartnerMuted(false);
    setCallState('idle');
  }, []);

  const releaseMic = useCallback(() => {
    localRef.current?.getTracks().forEach((t) => t.stop());
    localRef.current = null;
    setLocalStream(null);
    setMicState('idle');
  }, []);

  useEffect(() => {
    if (!socket) return;

    const flushIce = async (pc: RTCPeerConnection) => {
      const queued = pendingIce.current;
      pendingIce.current = [];
      for (const candidate of queued) await pc.addIceCandidate(candidate).catch(() => undefined);
    };

    const createPeer = (match: MatchedPayload) => {
      teardownPeer();
      const stream = localRef.current;
      if (!stream) return;

      const pc = new RTCPeerConnection({ iceServers: iceServersRef.current });
      pcRef.current = pc;
      setCallState('connecting');
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      pc.onicecandidate = (e) => {
        if (e.candidate) socket.emit('call:signal', { kind: 'ice', payload: e.candidate.toJSON() });
      };
      pc.ontrack = (e) => {
        const [remote] = e.streams;
        if (!remote) return;
        setRemoteStream(remote);
        if (audioRef.current) {
          audioRef.current.srcObject = remote;
          void audioRef.current.play().catch(() => undefined);
        }
      };
      pc.onconnectionstatechange = () => {
        const s = pc.connectionState;
        if (s === 'connected') {
          setCallState('connected');
          if (mutedRef.current) socket.emit('call:signal', { kind: 'mute', payload: { muted: true } });
        } else if (s === 'disconnected') setCallState('unstable');
        else if (s === 'failed') setCallState('failed');
      };

      if (match.initiator) {
        void (async () => {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('call:signal', { kind: 'offer', payload: offer });
        })().catch(() => setCallState('failed'));
      }
    };

    const onMatched = (match: MatchedPayload) => {
      if (match.mode === 'voice') createPeer(match);
    };

    const onSignal = async (signal: CallSignal) => {
      const pc = pcRef.current;
      if (!pc) return;
      try {
        switch (signal.kind) {
          case 'offer': {
            await pc.setRemoteDescription(signal.payload);
            await flushIce(pc);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit('call:signal', { kind: 'answer', payload: answer });
            break;
          }
          case 'answer':
            await pc.setRemoteDescription(signal.payload);
            await flushIce(pc);
            break;
          case 'ice':
            if (pc.remoteDescription) await pc.addIceCandidate(signal.payload).catch(() => undefined);
            else pendingIce.current.push(signal.payload);
            break;
          case 'mute':
            setPartnerMuted(Boolean(signal.payload?.muted));
            break;
        }
      } catch {
        setCallState('failed');
      }
    };

    const onEnded = () => teardownPeer();

    socket.on('session:matched', onMatched);
    socket.on('call:signal', onSignal);
    socket.on('session:ended', onEnded);
    return () => {
      socket.off('session:matched', onMatched);
      socket.off('call:signal', onSignal);
      socket.off('session:ended', onEnded);
      teardownPeer();
      localRef.current?.getTracks().forEach((t) => t.stop());
      localRef.current = null;
    };
  }, [socket, teardownPeer]);

  const start = useCallback(
    async (prefs: Omit<QueuePreferences, 'mode'>) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMicState('unsupported');
        return;
      }
      setMicState('requesting');
      try {
        const [iceServers, stream] = await Promise.all([
          loadIceServers(),
          localRef.current ??
            navigator.mediaDevices.getUserMedia({
              audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
              video: false,
            }),
        ]);
        iceServersRef.current = iceServers;
        localRef.current = stream;
        stream.getAudioTracks().forEach((t) => (t.enabled = !mutedRef.current));
        setLocalStream(stream);
        setMicState('ready');
        startSession(prefs);
      } catch {
        setMicState('denied');
      }
    },
    [startSession],
  );

  const next = useCallback(() => {
    teardownPeer();
    nextSession();
  }, [nextSession, teardownPeer]);

  const hangUp = useCallback(() => {
    teardownPeer();
    leaveSession();
  }, [leaveSession, teardownPeer]);

  const stop = useCallback(() => {
    teardownPeer();
    stopSession();
    releaseMic();
  }, [stopSession, teardownPeer, releaseMic]);

  /** Callback ref for the hidden <audio> element that plays the stranger's voice. */
  const bindAudio = useCallback((el: HTMLAudioElement | null) => {
    audioRef.current = el;
  }, []);

  const toggleMute = useCallback(() => {
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    setMuted(nextMuted);
    localRef.current?.getAudioTracks().forEach((t) => (t.enabled = !nextMuted));
    if (pcRef.current) socket?.emit('call:signal', { kind: 'mute', payload: { muted: nextMuted } });
  }, [socket]);

  const report = useCallback(
    async (reason: ReportReason) => {
      teardownPeer();
      await reportSession(reason);
    },
    [reportSession, teardownPeer],
  );

  return {
    session,
    bindAudio,
    micState,
    callState,
    muted,
    partnerMuted,
    localStream,
    remoteStream,
    start,
    next,
    hangUp,
    stop,
    toggleMute,
    report,
  };
}
