import {api} from './AxiosService'
import Channel from '../models/Channel'

class ChannelsService {
    async getChannelsForServer(serverId) {
        try {
            const res = await api.get(`/api/channels/server/${serverId}`)
            let channels = res.data.map(c => new Channel(c))
            return channels
        } catch (error) {
            console.error(`Failed to get channels for serverId: ${serverId}, with error: ${error.message}`)
            throw error
        }
    }

    async createChannel(channelData) {
        try {
            const res = await api.post('/api/channels', {
                name: channelData.name,
                server_id: channelData.serverId,
                type: channelData.type,
                isPrivate: channelData.isPrivate
            })
            return new Channel(res.data)
        } catch (error) {
            console.error('Failed to create channel:', error.message)
            throw error
        }
    }

    async deleteChannel(channelId) {
        try {
            const res = await api.delete(`/api/channels/${channelId}`)
            return res.data
        } catch (error) {
            console.error('Failed to delete channel:', error.message)
            throw error
        }
    }
}

export const channelsService = new ChannelsService()