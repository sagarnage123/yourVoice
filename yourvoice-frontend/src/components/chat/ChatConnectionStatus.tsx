import type { ChatConnectionStatus as Status } from "@/hook/useChatConnectionStatus";

interface ChatConnectionStatusProps {
    status: Status;
}

const statusPresentation: Record<
    Status,
    { label: string; className: string; dotClassName: string }
> = {
    connecting: {
        label: "Connecting to chat",
        className: "text-amber-700",
        dotClassName: "bg-amber-500",
    },
    connected: {
        label: "Chat socket connected",
        className: "text-emerald-700",
        dotClassName: "bg-emerald-500",
    },
    disconnected: {
        label: "Socket unavailable — chat still works",
        className: "text-slate-500",
        dotClassName: "bg-slate-400",
    },
};

export function ChatConnectionStatus({
    status,
}: ChatConnectionStatusProps) {
    const presentation = statusPresentation[status];

    return (
        <div
            aria-live="polite"
            className={`flex items-center gap-2 text-xs ${presentation.className}`}
        >
            <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${presentation.dotClassName}`}
            />
            {presentation.label}
        </div>
    );
}
