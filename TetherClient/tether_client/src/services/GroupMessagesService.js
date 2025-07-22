import {GroupMessageWithSender} from "../models/GroupMessage";
import { api } from "./AxiosService";

class GroupMessagesService {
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
}

export const groupMessagesService = new GroupMessagesService()