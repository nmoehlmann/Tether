import {api} from './AxiosService'
import { DirectMessageThreadWithParticipant } from '../models/DirectMessageThread'
import DirectMessageThread from '../models/DirectMessageThread'

class DirectMessageThreadsService {
    async deleteThread(threadId) {
        try {
            await api.delete(`/api/directmessagethreads/${threadId}`)
        } catch (error) {
            console.error('Failed to delete thread', error)
            throw error
        }
    }

    async createThread(userOneId, userTwoId) {
        try {
            const dmThread = await api.post(`/api/directmessagethreads`, {
                useroneid: userOneId,
                usertwoid: userTwoId
            })
            return new DirectMessageThread(dmThread.data)
        }
        catch (error) {
            console.error('Failed to create dm thread', error)
            throw error
        }
    }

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