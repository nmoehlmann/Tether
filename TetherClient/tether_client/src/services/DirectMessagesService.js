import {api} from './AxiosService'
import { DirectMessageWithSender } from '../models/DirectMessage'

class DirectMessagesService {
    async createMessageForThread(message) {
        try {
            let dmMessage = await api.post(`/api/directmessages`, {
                threadid: message.threadId,
                senderid: message.senderId,
                content: message.content,
                embedurl: message.embedUrl,
                embedtype: message.embedType,
                embedtitle: message.embedTitle
            })
            return dmMessage.data
        } catch (error) {
            console.error('Failed to create message for thread', error)
            throw error
        }
    }

    async getMessagesForThread(threadId) {
        try {
            let res = await api.get(`/api/directmessages/thread/${threadId}`)
            let messages = res.data.map(m => new DirectMessageWithSender(m))
            console.log("messages: ", messages)
            return messages
        } catch (error) {
            console.error(`Failed to get messages for threadId: ${threadId}, with error: ${error.message}`)
            throw error
        }
    }

    async deleteMessage(messageId) {
        try {
            await api.delete(`/api/directmessages/${messageId}`)
            return
        } catch (error) {
            console.error(`Failed to delete message with id: ${messageId}`, error)
            throw error
        }
    }
}

export const directMessagesService = new DirectMessagesService()