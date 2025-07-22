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
}

export const channelsService = new ChannelsService()