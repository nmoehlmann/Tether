import {api} from './AxiosService'
import { ChannelMessageWithSender } from '../models/ChannelMessage'

class ChannelMessagesService {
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
}

export const channelMessagesService = new ChannelMessagesService()