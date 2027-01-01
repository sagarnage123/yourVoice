import { useEffect, useRef, useState } from "react";
import {
    createChatWebSocket,
    type ChatWebSocketMessage,
} from "@/api/chatWebSocket";
import type { ChatMessage } from "@/types/chat";

export type ChatConnectionStatus =
    | "connecting"
    | "connected"
    | "disconnected";

export function useChatConnectionStatus(
    queryId: string,
    onNewReply?: (message: ChatMessage) => void
): ChatConnectionStatus {
    const onNewReplyRef = useRef(onNewReply);

    useEffect(() => {
        onNewReplyRef.current = onNewReply;
    }, [onNewReply]);

    const [connection, setConnection] = useState<{
        queryId: string;
        status: ChatConnectionStatus;
    }>({ queryId, status: "connecting" });

    useEffect(() => {
        let active = true;
        let socket: WebSocket | null = null;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let retryAttempt = 0;

        const updateStatus = (status: ChatConnectionStatus) => {
            if (active) setConnection({ queryId, status });
        };

        const scheduleReconnect = () => {
            if (!active || reconnectTimer) return;

            const delay = Math.min(1000 * 2 ** retryAttempt, 30000);
            retryAttempt += 1;
            reconnectTimer = setTimeout(() => {
                reconnectTimer = null;
                connect();
            }, delay);
        };

        const connect = () => {
            if (!active) return;

            let currentSocket: WebSocket;
            try {
                currentSocket = createChatWebSocket();
                socket = currentSocket;
            } catch (error) {
                console.error("Could not start chat WebSocket:", error);
                updateStatus("disconnected");
                scheduleReconnect();
                return;
            }

            currentSocket.addEventListener("open", () => {
                retryAttempt = 0;
                updateStatus("connected");
            });

            currentSocket.addEventListener("message", (event) => {
                try {
                    const message = JSON.parse(event.data) as ChatWebSocketMessage;

                    if (
                        message.type === "NEW_REPLY" &&
                        message.queryId === queryId
                    ) {
                        onNewReplyRef.current?.({
                            id: message.replyId,
                            sender: message.senderRole,
                            content: message.content,
                            createdAt: message.createdAt,
                        });

                        currentSocket.send(JSON.stringify({
                            type: "REPLY_RECEIVED",
                            replyId: message.replyId,
                        }));
                    }
                } catch (error) {
                    console.error("Could not process chat WebSocket message:", error);
                }
            });

            currentSocket.addEventListener("error", (event) => {
                console.error("Chat WebSocket connection failed:", event);
                updateStatus("disconnected");
                currentSocket.close();
                scheduleReconnect();
            });

            currentSocket.addEventListener("close", () => {
                if (socket === currentSocket) {
                    socket = null;
                }
                updateStatus("disconnected");
                scheduleReconnect();
            });
        };

        connect();

        return () => {
            active = false;
            if (reconnectTimer) {
                clearTimeout(reconnectTimer);
            }
            socket?.close();
        };
    }, [queryId]);

    return connection.queryId === queryId
        ? connection.status
        : "connecting";
}
