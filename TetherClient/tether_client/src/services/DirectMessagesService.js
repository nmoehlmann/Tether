import {api} from './AxiosService'
import { DirectMessageWithSender } from '../models/DirectMessage'

class DirectMessagesService {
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
}

export const directMessagesService = new DirectMessagesService()