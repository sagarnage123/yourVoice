import { apiClient } from "@/api/axios";
import type { ApiResponse } from "@/api/types";
import type { ChatMessage, QueryChatServiceGetData } from "@/types/chat";

export const queryChatService = {
    async getMessages(queryId: string): Promise<QueryChatServiceGetData> {
        const res = await apiClient.get<ApiResponse<QueryChatServiceGetData>>(
            `/api/queries/${queryId}/thread`);
       
        return res.data.data;
    },

    async sendMessage(
        queryId: string,
        content: string,
        clientMessageId: string
    ): Promise<ChatMessage> {
        const res = await apiClient.post<ApiResponse<ChatMessage>>(
            `/api/queries/${queryId}/replies`,
            {
                content,
                clientMessageId,
            }
        );

        return res.data.data;
    },
};
