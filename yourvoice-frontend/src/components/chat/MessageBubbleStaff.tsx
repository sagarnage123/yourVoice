
import { cn } from "@/utils/cn";

interface MessageBubbleProps {
    message: string;
    sender: "student" | "staff";
    timestamp: string;
    sendStatus?: "sending" | "failed";
    onRetry?: () => void;
}

export function MessageBubbleStaff({
    message,
    sender,
    timestamp,
    sendStatus,
    onRetry,
}: MessageBubbleProps) {
    const isStaff = sender === "staff";

    return (
        <div
            className={cn(
                "flex w-full",
                isStaff ? "justify-end" : "justify-start"
            )}
        >
            <div
                className={cn(
                    "max-w-[75%] rounded-2xl px-4 py-2 text-sm leading-relaxed",
                    isStaff
                        ? "bg-indigo-50 text-text-primary rounded-br-sm"
                        : "bg-slate-100 text-text-primary rounded-bl-sm"
                )}
            >
                <p>{message}</p>
                <span
                    className={cn(
                        "mt-1 block text-[10px] text-text-muted",
                        isStaff ? "text-right" : "text-left"
                    )}
                >
                    {sendStatus === "sending" ? "Sending…" : timestamp}
                </ span>
                {sendStatus === "failed" && (
                    <div className="mt-1 flex items-center justify-between gap-3 text-xs text-rose-700">
                        <span>Not sent</span>
                        {onRetry && (
                            <button
                                type="button"
                                onClick={onRetry}
                                className="font-semibold underline underline-offset-2 hover:text-rose-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                            >
                                Retry
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
