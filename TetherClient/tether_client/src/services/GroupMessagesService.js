import {GroupMessageWithSender} from "../models/GroupMessage";
import { api } from "./AxiosService";

class GroupMessagesService {
    async createMessageForGroup(message) {
        try {
            let groupMessage = await api.post(`/api/groupmessages`, {
                senderid: message.senderId,
                groupchatid: message.groupChatId,
                content: message.content,
                embedurl: message.embedUrl,
                embedtype: message.embedType,
                embedtitle: message.embedTitle
            })
            return groupMessage.data
        } catch (error) {
            console.error('Failed to create message for groupchat', error)
            throw error
        }
    }

    async getMessagesForGroupChat(groupChatId) {
        try {
            let res = await api.get(`/api/groupmessages/groupchat/${groupChatId}`)
            let messages = res.data.map(m => new GroupMessageWithSender(m))
            return messages
        } catch (error) {
            console.error(`Failed to get messages for groupChatId: ${groupChatId}, with error: ${error.message}`)
            throw error
        }
    }

    async deleteMessage(messageId) {
        try {
            await api.delete(`/api/groupmessages/${messageId}`)
            return
        } catch (error) {
            console.error('Failed to delete group message', error)
            throw error
        }
    }
}

export const groupMessagesService = new GroupMessagesService()