import {api} from './AxiosService'
import { DirectMessageThreadWithParticipant } from '../models/DirectMessageThread'

class DirectMessageThreadsService {
    async getThreadsForUser(userId) {
        try {
            let res = await api.get(`/api/directmessagethreads/user/${userId}`)
            let threads = res.data.map(t => new DirectMessageThreadWithParticipant(t))
            return threads
        } catch (error) {
            console.error(`Failed to get dm threads for userId: ${userId}, with error: ${error.message}`)
            throw error
        }
    }
}

export const directMessageThreadsService = new DirectMessageThreadsService()