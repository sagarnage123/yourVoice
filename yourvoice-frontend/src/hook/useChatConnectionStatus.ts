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
        const updateStatus = (status: ChatConnectionStatus) => {
            if (active) setConnection({ queryId, status });
        };

        let socket: WebSocket;
        try {
            socket = createChatWebSocket();
        } catch (error) {
            console.error("Could not start chat WebSocket:", error);
            queueMicrotask(() => updateStatus("disconnected"));
            return () => {
                active = false;
            };
        }

        socket.addEventListener("open", () => {
            updateStatus("connected");
        });

        socket.addEventListener("message", (event) => {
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

                    socket.send(JSON.stringify({
                        type: "REPLY_RECEIVED",
                        replyId: message.replyId,
                    }));
                }
            } catch (error) {
                console.error("Could not process chat WebSocket message:", error);
            }
        });

        socket.addEventListener("error", (event) => {
            console.error("Chat WebSocket connection failed:", event);
            updateStatus("disconnected");
        });

        socket.addEventListener("close", () => {
            updateStatus("disconnected");
        });

        return () => {
            active = false;
            socket.close();
        };
    }, [queryId]);

    return connection.queryId === queryId
        ? connection.status
        : "connecting";
}
