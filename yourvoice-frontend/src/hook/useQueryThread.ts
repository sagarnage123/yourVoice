import { useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { ChatMessage } from "@/types/chat";
import { queryChatService } from "@/api/services/queryChat.service";

const POLL_INTERVAL = 5000;
const PENDING_MESSAGES_KEY = "yourvoice:pending-messages";

function getPendingMessagesStorageKey(queryId: string): string {
    return `${PENDING_MESSAGES_KEY}:${queryId}`;
}

function isPendingChatMessage(value: unknown): value is ChatMessage {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    const message = value as Record<string, unknown>;
    return (
        typeof message.id === "string" &&
        typeof message.clientMessageId === "string" &&
        (message.sender === "student" || message.sender === "staff") &&
        typeof message.content === "string" &&
        typeof message.createdAt === "string" &&
        (message.sendStatus === "sending" || message.sendStatus === "failed")
    );
}

function readPendingMessages(queryId: string): ChatMessage[] {
    try {
        const stored = sessionStorage.getItem(getPendingMessagesStorageKey(queryId));
        if (!stored) {
            return [];
        }

        const parsed: unknown = JSON.parse(stored);
        if (!Array.isArray(parsed)) {
            throw new Error("Stored pending chat messages are not an array");
        }

        return parsed
            .filter(isPendingChatMessage)
            .map((message) => ({ ...message, sendStatus: "failed" }));
    } catch (error) {
        console.error("Could not restore pending chat messages:", error);
        return [];
    }
}

function persistPendingMessages(queryId: string, messages: ChatMessage[]): void {
    const pendingMessages = messages.filter(
        (message) => message.sendStatus === "sending" ||
            message.sendStatus === "failed"
    );
    const storageKey = getPendingMessagesStorageKey(queryId);

    try {
        if (pendingMessages.length === 0) {
            sessionStorage.removeItem(storageKey);
        } else {
            sessionStorage.setItem(storageKey, JSON.stringify(pendingMessages));
        }
    } catch (error) {
        console.error("Could not persist pending chat messages:", error);
    }
}

export function useQueryThread(queryId: string) {
    const [messageState, setMessageState] = useState(() => ({
        queryId,
        messages: readPendingMessages(queryId),
    }));
    const [query, setQuery] = useState<ChatMessage | null>(null);
    const [loading, setLoading] = useState(true);

    const lastMessageIdRef = useRef<string | null>(null);
    const messages = messageState.queryId === queryId
        ? messageState.messages
        : readPendingMessages(queryId);

    const setMessages: Dispatch<SetStateAction<ChatMessage[]>> = (update) => {
        setMessageState((previous) => {
            const currentMessages = previous.queryId === queryId
                ? previous.messages
                : readPendingMessages(queryId);
            const nextMessages = typeof update === "function"
                ? update(currentMessages)
                : update;

            return { queryId, messages: nextMessages };
        });
    };

    useEffect(() => {
        if (messageState.queryId === queryId) {
            persistPendingMessages(queryId, messageState.messages);
        }
    }, [messageState, queryId]);

    async function fetchThread() {
        const res = await queryChatService.getMessages(queryId);
        const data = res.messages;
        const query = res.query;

        setQuery(query && {
            id: query.id,
            sender: "student",
            content: query.content,
            createdAt: query.createdAt,
        });

        

        const lastMessageId = data.at(-1)?.id ?? null;
        if (lastMessageId !== lastMessageIdRef.current) {
            lastMessageIdRef.current = lastMessageId;
            setMessages((previous) => {
                const pendingMessages = previous.filter(
                    (message) => message.sendStatus === "sending" ||
                        message.sendStatus === "failed"
                );
                const unsavedPendingMessages = pendingMessages.filter(
                    (pendingMessage) => !data.some(
                        (savedMessage) =>
                            savedMessage.id === pendingMessage.id ||
                            savedMessage.clientMessageId === pendingMessage.clientMessageId
                    )
                );

                return [...data, ...unsavedPendingMessages];
            });
        }

        if (loading) setLoading(false);
    }

    useEffect(() => {
        fetchThread();

        const interval = setInterval(fetchThread, POLL_INTERVAL);
        return () => clearInterval(interval);
    }, [queryId]);

    return { messages, loading, setMessages, query };
}
