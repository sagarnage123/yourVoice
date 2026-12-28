
import { cn } from "@/utils/cn";

interface MessageBubbleProps {
    message: string;
    sender: "student" | "staff";
    timestamp: string;
    sendStatus?: "sending" | "failed";
    onRetry?: () => void;
}

export function MessageBubble({
    message,
    sender,
    timestamp,
    sendStatus,
    onRetry,
}: MessageBubbleProps) {
    const isStudent = sender === "student";

    return (
        <div
            className={cn(
                "flex w-full",
                isStudent ? "justify-end" : "justify-start",
                "transition-colors duration-200"
            )}
        >
            <div
                className={cn(
                    "max-w-[88%] sm:max-w-[75%] rounded-2xl px-3 sm:px-4 py-2.5 text-sm leading-relaxed",
                    isStudent
                        ? "bg-indigo-50 border border-indigo-100 text-text-primary rounded-br-sm"
                        : "bg-slate-100 border border-slate-200 text-text-primary rounded-bl-sm"
                )}
            >
                <p className="wrap-break-words whitespace-pre-wrap">
                    {message}
                </p>
                <span
                    className={cn(
                        "mt-1.5 block text-[10px] text-text-muted",
                        isStudent ? "text-right" : "text-left"
                    )}
                >
                    {sendStatus === "sending" ? "Sending…" : timestamp}
                </span>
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
