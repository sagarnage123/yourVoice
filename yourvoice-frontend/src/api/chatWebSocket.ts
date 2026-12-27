import { API_BASE_URL } from "./env";

export interface SendReplyMessage {
    type: "SEND_REPLY";
    queryId: string;
    content: string;
    clientMessageId: string;
}

export interface ReplyReceivedMessage {
    type: "REPLY_RECEIVED";
    replyId: string;
}

export type ChatWebSocketMessage =
    | { type: "PONG" }
    | {
          type: "REPLY_SAVED";
          clientMessageId: string;
          replyId: string;
      }
    | {
          type: "NEW_REPLY";
          queryId: string;
          replyId: string;
          clientMessageId: string;
          content: string;
          senderRole: "student" | "staff";
          createdAt: string;
      }
    | {
          type: "DELIVERY_CONFIRMED";
          replyId: string;
          deliveryStatus: "pending" | "delivered";
          deliveredAt?: string;
      }
    | {
          type: "ERROR";
          message: string;
          clientMessageId?: string;
          replyId?: string;
      };

export function getChatWebSocketUrl(): string {
    const url = new URL(API_BASE_URL);

    if (url.protocol === "https:") {
        url.protocol = "wss:";
    } else if (url.protocol === "http:") {
        url.protocol = "ws:";
    } else {
        throw new Error(`Unsupported API URL protocol: ${url.protocol}`);
    }

    url.pathname = "/";
    url.search = "";
    url.hash = "";

    return url.toString();
}

export function createChatWebSocket(): WebSocket {
    return new WebSocket(getChatWebSocketUrl());
}
