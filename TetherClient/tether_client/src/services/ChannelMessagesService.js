import {api} from './AxiosService'
import { ChannelMessageWithSender } from '../models/ChannelMessage'

class ChannelMessagesService {
    async createMessageForChannel(message) {
        try {
            let channelMessage = await api.post(`/api/channelmessages`, {
                channelid: message.channelId,
                senderid: message.senderId,
                content: message.content,
                embedurl: message.embedUrl,
                embedtype: message.embedType,
                embedtitle: message.embedTitle
            })
            return channelMessage
        } catch (error) {
            console.error('Failed to create message for channel', error)
            throw error
        }
    }

    async getMessagesForChannel(channelId) {
        try {
            let res = await api.get(`/api/channelmessages/channel/${channelId}`)
            let messages = res.data.map(m => new ChannelMessageWithSender(m))
            return messages
        } catch (error) {
            console.error(`Failed to get messages for channelId: ${channelId}, with error: ${error.message}`)
            throw error
        }
    }

    async deleteMessage(messageId) {
        try {
            await api.delete(`/api/channelmessages/${messageId}`)
            return
        } catch (error) {
            console.error('Failed to delete channel message', error)
            throw error
        }
    }
}

export const channelMessagesService = new ChannelMessagesService()