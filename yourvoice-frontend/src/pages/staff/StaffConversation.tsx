import { useParams } from "react-router-dom";
import { ChatTimelineStaff } from "@/components/chat/ChatTimlineStaff";
import { MessageComposer } from "@/components/chat/MessageComposer";
import { staffQueriesService } from "@/api/services/staffQueries.service";
import { useQueryThread } from "@/hook/useQueryThread";
import { useState } from "react";
import toast from "react-hot-toast";
import { ChatConnectionStatus } from "@/components/chat/ChatConnectionStatus";
import { useChatConnectionStatus } from "@/hook/useChatConnectionStatus";

export function StaffConversation() {
    const { queryId } = useParams<{ queryId: string }>();

    if (!queryId) {
        return null;
    }

    return <StaffConversationThread queryId={queryId} />;
}

function StaffConversationThread({ queryId }: { queryId: string }) {
    const [flagged, setFlagged] = useState(false);
    const { messages, loading, setMessages, query } = useQueryThread(queryId);
    const connectionStatus = useChatConnectionStatus(queryId, (message) => {
        setMessages((previous) =>
            previous.some((existing) => existing.id === message.id)
                ? previous
                : [...previous, message]
        );
    });

    async function handleFlag() {
        const reason = window.prompt(
            "Please describe why you are flagging this conversation:"
        );
        
        if (!reason || !reason.trim() || reason.trim().length<10) {
            toast.error("Flag reason must be at least 10 characters long");
            return;
        }

        try {
            await staffQueriesService.flagQuery(queryId,
                reason.trim());
            setFlagged(true);
            toast.success("Conversation flagged for review");
        } catch {
            toast.error("Conversation flagged already");
        }
    }



    async function sendWithId(content: string, clientMessageId: string) {
        setMessages((previous) =>
            previous.map((message) =>
                message.id === clientMessageId
                    ? { ...message, sendStatus: "sending" }
                    : message
            )
        );
        try {
            const savedMessage = await staffQueriesService.sendReply(
                queryId,
                content,
                clientMessageId
            );
            setMessages((previous) => {
                const withoutOptimistic = previous.filter(
                    (message) => message.id !== clientMessageId
                );

                return withoutOptimistic.some(
                    (message) => message.id === savedMessage.id
                )
                    ? withoutOptimistic
                    : [...withoutOptimistic, savedMessage];
            });
        } catch {
            setMessages((previous) => previous.map((message) =>
                message.id === clientMessageId
                    ? { ...message, sendStatus: "failed" }
                    : message
            ));
            toast.error("Message could not be sent. Retry when you’re back online.", {
                position: "top-center",
            });
        }
    }

    async function handleSend(content: string) {
        const clientMessageId = crypto.randomUUID();
        setMessages((previous) => [
            ...previous,
            {
                id: clientMessageId,
                clientMessageId,
                sender: "staff",
                content,
                createdAt: new Date().toISOString(),
                sendStatus: "sending",
            },
        ]);

        await sendWithId(content, clientMessageId);
    }

    async function handleRetry(messageId: string) {
        const failedMessage = messages.find(
            (message) => message.id === messageId && message.sendStatus === "failed"
        );

        if (!failedMessage?.clientMessageId) {
            return;
        }

        await sendWithId(failedMessage.content, failedMessage.clientMessageId);
    }

    return (
        <div className="flex h-[calc(100vh-180px)] flex-col rounded-xl border border-slate-200 bg-bg-surface shadow-card">

            <div className="flex items-center justify-between px-3 py-2">
                <ChatConnectionStatus status={connectionStatus} />
                <button
                    onClick={handleFlag}
                    disabled={flagged}
                    className="
            rounded-md px-3 py-1.5
            text-xs font-medium
            border
            text-rose-600 border-rose-200
            hover:bg-rose-50
            disabled:opacity-50
            disabled:cursor-not-allowed
            transition
        "
                >
                    {flagged ? "Flagged" : "Flag conversation"}
                </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-4 scrollbar-hide">
                {loading ? (
                    <div className="flex h-full items-center justify-center text-sm text-text-muted">
                        Loading conversation…
                    </div>
                ) : (
                    <ChatTimelineStaff
                        messages={messages}
                        queryId={queryId}
                        query={query}
                        onRetry={handleRetry}
                    />
                )}
            </div>

            <div className="border-t border-slate-200/70 bg-bg-surface">
                <MessageComposer onSend={handleSend} />
            </div>

        </div>
    );

}
