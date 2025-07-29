import {api} from './AxiosService'
import GroupChat from '../models/GroupChat'

class GroupChatsService {
    async createGroupChat(groupChatData, userId) {
        try {
            let res = await api.post(`/api/groupchats`, groupChatData)
            // makes creator a member of new groupchat
            let newGroupChat = res.data
            await api.post(`/api/groupchatmembers`, {
                user_id: userId,
                group_chat_id: newGroupChat.id
            })
            return newGroupChat
        } catch (error) {
            console.error(`Failed to create groupchat`, error)
            throw error
        }
    }

    async getGroupChatsForUser(userId) {
        try {
            let res = await api.get(`/api/groupchats/user/${userId}`)
            let groupchats = res.data.map(g => new GroupChat(g))
            return groupchats
        } catch (error) {
            console.error(`Failed to get groupchats for userId: ${userId}, with error: ${error.message}`)
            throw error
        }
    }

    async leaveGroupChat(groupChatId, userId) {
        try {
            // Use query parameters to find and delete the membership
            let memberRemoved = await api.delete(`/api/groupchatmembers/groupchat/${groupChatId}/user/${userId}`)
            return memberRemoved
        } catch (error) {
            console.error(`Failed to leave group chat`, error)
            throw error
        }
    }

    async getAllGroupChats() {
        try {
            let res = await api.get(`/api/groupchats`)
            let groupchats = res.data.map(g => new GroupChat(g))
            return groupchats
        } catch (error) {
            console.error('Failed to get all group chats', error)
            throw error
        }
    }

    async joinGroupChat(groupChatId, userId) {
        try {
            let res = await api.post(`/api/groupchatmembers`, {
                user_id: userId,
                group_chat_id: groupChatId
            })
            return res.data
        } catch (error) {
            console.error('Failed to join group chat', error)
            throw error
        }
    }
}

export const groupChatsService = new GroupChatsService()