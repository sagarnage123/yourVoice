import { useParams } from "react-router-dom";
import { ChatTimeline } from "@/components/chat/ChatTimeline";
import { MessageComposer } from "@/components/chat/MessageComposer";
import { queryChatService } from "@/api/services/queryChat.service";
import { useQueryThread } from "@/hook/useQueryThread";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { studentQueriesService } from "@/api/services/studentQueries.service";
import { RateStaffCard } from "@/components/ratings/RateStaffCard";
import { ChatConnectionStatus } from "@/components/chat/ChatConnectionStatus";
import { useChatConnectionStatus } from "@/hook/useChatConnectionStatus";
export function StudentConversation() {
    const { queryId } = useParams<{ queryId: string }>();

    if (!queryId) {
        return null;
    }

    return <StudentConversationThread queryId={queryId} />;
}

function StudentConversationThread({ queryId }: { queryId: string }) {
    const [showRating, setShowRating] = useState(true);

    useEffect(() => {
        const checkIfRated = async () => {
            try {
                const res=await studentQueriesService.checkIfRated(queryId);
                setShowRating(!res);
            } catch {
                setShowRating(false);
            }
        };

        checkIfRated();
    }, [queryId]);
    const { messages, loading, setMessages, query } = useQueryThread(queryId);
    const connectionStatus = useChatConnectionStatus(queryId, (message) => {
        setMessages((previous) =>
            previous.some((existing) => existing.id === message.id)
                ? previous
                : [...previous, message]
        );
    });


    async function handleSend(content: string) {
        const optimisticId = crypto.randomUUID();
        setMessages((prev) => [
            ...prev,
            {
                id: optimisticId,
                sender: "student",
                content,
                createdAt: new Date().toISOString(),
            },
        ]);

        try {
            const savedMessage = await queryChatService.sendMessage(queryId, content);
            setMessages((previous) => {
                const withoutOptimistic = previous.filter(
                    (message) => message.id !== optimisticId
                );

                return withoutOptimistic.some(
                    (message) => message.id === savedMessage.id
                )
                    ? withoutOptimistic
                    : [...withoutOptimistic, savedMessage];
            });
        } catch {
            setMessages((previous) =>
                previous.filter((message) => message.id !== optimisticId)
            );
            toast.error("Message could not be sent. Please try again.", {
                position: "top-center",
            });
        }
    }
    async function handleRate(value: number) {
        try {
            await studentQueriesService.rateQuery(queryId, value);
            toast.success("Thanks for your feedback!");
            setShowRating(false); 
        } catch {
            setShowRating(false); 
            toast.error("You already rated this query");
        }
    }


    return (
        <div className="page-enter flex h-[calc(100vh-120px)] sm:h-[calc(100vh-180px)] flex-col rounded-xl bg-bg-surface border border-slate-200 shadow-sm">
            <div className="flex justify-start border-b border-slate-200 px-3 py-2">
                <ChatConnectionStatus status={connectionStatus} />
            </div>

            <div className=" flex-1 overflow-y-auto px-2 sm:px-3 py-3 sm:py-4 scrollbar-hide">

                {loading ? (
                    <div className="flex h-full items-center justify-center trounded-xl bg-slate-50 px-4 py-3 text-sm text-text-muted">
                        Loading conversation…
                    </div>
                ) : (
                    <ChatTimeline
                        messages={messages}
                        queryId={queryId}
                        query={query}
                    />
                )}
            </div>

            
            <div className="border-t border-slate-200/70 bg-bg-surface">
                <MessageComposer onSend={handleSend} />
            </div>

            {showRating && (
                <div className="border-t border-slate-200 bg-bg-surface px-2 sm:px-3 py-3 sm:py-4">
                    <RateStaffCard onRate={handleRate} />
                </div>
            )}

        </div>
    );
}
