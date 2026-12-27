import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { sendResponse } from "../../utils/apiResponse";
import { ReplyService } from "./reply.service";
import { replyPresenter } from "./reply.presenter";
import { getSingleParam } from "../../utils/param";
import { QueryService } from "./query.services";
import { getConnectionsForUser } from "../../websocket/connectionManager";
import { WebSocket } from "ws";

export const createReply = asyncHandler(
    async (req: Request, res: Response) => {
        const queryId = getSingleParam(
            req.params.queryId,
            "queryId"
        );

        const recipientId = await QueryService.getReplyRecipient(
            queryId,
            req.user!
        );

        const reply = await ReplyService.createReply(
            queryId,
            req.body,
            req.user!
        );

        const event = JSON.stringify({
            type: "NEW_REPLY",
            queryId,
            replyId: reply._id.toString(),
            clientMessageId: reply.clientMessageId,
            content: reply.content,
            senderRole: reply.senderRole,
            createdAt: reply.createdAt,
        });

        for (const recipientWs of getConnectionsForUser(recipientId)) {
            if (recipientWs.readyState !== WebSocket.OPEN) {
                continue;
            }

            try {
                recipientWs.send(event);
            } catch (error) {
                console.error("Failed to deliver reply over WebSocket:", error);
            }
        }

        return sendResponse(res, {
            statusCode: 201,
            message: "Reply sent",
            data: replyPresenter(reply),
        });
    }
);

export const getReplies = asyncHandler(
    async (req: Request, res: Response) => {
        const queryId = getSingleParam(
            req.params.queryId,
            "queryId"
        );
        
        const replies = await ReplyService.getReplies(
            queryId,
            req.user!
        );

        return sendResponse(res, {
            statusCode: 200,
            message: "Replies fetched",
            data: replies.map(replyPresenter),
        });
    }
);
