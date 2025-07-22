import {api} from './AxiosService'
import GroupChat from '../models/GroupChat'

class GroupChatsService {
    async getGroupChatsForUser(userId) {
        try {
            let res = await api.get(`/api/groupchats/user/${userId}`)
            let groupchats = res.data.map(g => new GroupChat(g))
            return groupchats
        } catch (error) {
            console.error(`Failed to get groupchats for userId: ${userId}, with error: ${error.message}`)
        }
    }
}

export const groupChatsService = new GroupChatsService()