import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ClientMessage,
  RoomState,
  ServerMessage,
  TeamId,
} from '../shared/types';

export interface CheerToast {
  id: string;
  playerName: string;
  team: TeamId;
  message: string;
}

export function useMultiplayerRoom() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playerIdRef = useRef<string | null>(null);
  const blockedFullRef = useRef<boolean>(false);

  const [connectionStatus, setConnectionStatus] = useState<
    'connecting' | 'connected' | 'disconnected'
  >('connecting');
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cheers, setCheers] = useState<CheerToast[]>([]);
  const [serverOffsetMs, setServerOffsetMs] = useState<number>(0);

  const connect = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    blockedFullRef.current = false;
    setConnectionStatus('connecting');
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnectionStatus('connected');
      setErrorMessage(null);
      if (playerIdRef.current) {
        const rejoinMsg: ClientMessage = {
          type: 'arena:rejoin',
          playerId: playerIdRef.current,
        };
        ws.send(JSON.stringify(rejoinMsg));
      } else {
        const enterMsg: ClientMessage = { type: 'arena:enter' };
        ws.send(JSON.stringify(enterMsg));
      }
    };

    ws.onmessage = (event) => {
      let msg: ServerMessage;
      try {
        msg = JSON.parse(event.data as string) as ServerMessage;
      } catch {
        return;
      }

      if (msg.type === 'session:joined') {
        blockedFullRef.current = false;
        playerIdRef.current = msg.playerId;
        setPlayerId(msg.playerId);
        setRoomState(msg.state);
        setErrorMessage(null);
        setServerOffsetMs(msg.state.serverNow - Date.now());
      } else if (msg.type === 'room:state') {
        setRoomState(msg.state);
        setServerOffsetMs(msg.state.serverNow - Date.now());
      } else if (msg.type === 'cheer:received') {
        setCheers((prev) => [
          ...prev.slice(-4),
          {
            id: msg.id,
            playerName: msg.playerName,
            team: msg.team,
            message: msg.message,
          },
        ]);
      } else if (msg.type === 'error') {
        blockedFullRef.current = true;
        setErrorMessage(msg.message);
      }
    };

    ws.onclose = () => {
      setConnectionStatus('disconnected');
      wsRef.current = null;
      if (!blockedFullRef.current) {
        reconnectTimerRef.current = setTimeout(() => {
          connect();
        }, 1200);
      }
    };

    ws.onerror = () => {
      setConnectionStatus('disconnected');
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  const send = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  const retryEnter = useCallback(() => {
    setErrorMessage(null);
    blockedFullRef.current = false;
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'arena:enter' }));
    } else {
      connect();
    }
  }, [connect]);

  const switchTeam = useCallback(
    (team: TeamId) => send({ type: 'player:switch_team', team }),
    [send],
  );

  const submitAnswer = useCallback(
    (questionId: number, optionIndex: number, team?: TeamId) =>
      send({ type: 'match:answer', questionId, optionIndex, team }),
    [send],
  );

  const nextQuestion = useCallback(() => send({ type: 'match:next' }), [send]);

  const restartMatch = useCallback(
    () => send({ type: 'match:restart' }),
    [send],
  );

  const sendCheer = useCallback(
    (message: string) => send({ type: 'cheer:send', message }),
    [send],
  );

  return {
    connectionStatus,
    playerId,
    roomState,
    errorMessage,
    cheers,
    serverOffsetMs,
    retryEnter,
    switchTeam,
    submitAnswer,
    nextQuestion,
    restartMatch,
    sendCheer,
  };
}
