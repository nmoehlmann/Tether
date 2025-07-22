import { FriendRequestWithReceiver, FriendRequestWithSender } from "../models/FriendRequest"
import { FriendshipWithFriend } from "../models/Friendship"
import { api } from "./AxiosService"

class FriendsService {
    async createFriend(userOneId, userTwoId, requestId) {
        try {
            await api.post(`/api/friendships`, {
                user_one_id: userOneId,
                user_two_id: userTwoId
            })
            return
        } catch (error) {
            console.error('Error creating friend', error)
            throw error
        }
    }

    async removeSentRequest(requestId) {
        try {
            await api.delete(`/api/friendrequests/${requestId}`)
            return
        }
        catch (error) {
            console.error('Error removing sent request', error)
            throw error
        }
    }

    async addFriend(senderId, receiverId, status) {
        try {
            await api.post(`/api/friendrequests`, {
                sender_id: senderId,
                receiver_id: receiverId,
                status: status
            })
            return
        }
        catch (error) {
            console.error(`Error creating friend request`, error)
            throw error
        }
    }

    async removeFriend(friendId) {
        try {
            await api.delete(`/api/friendships/${friendId}`)
            return
        } catch (error) {
            console.error(`Error removing friend with id: ${friendId}`, error)
            throw error
        }
    }

    async getFriendsForUser(userId) {
        try {
            let res = await api.get(`/api/friendships/user/${userId}`)
            let friends = res.data.map(f => new FriendshipWithFriend(f))
            return friends
        } catch (error) {
            console.error(`Error getting friends for userId: ${userId} `, error)
            throw error
        }
    }

    async getSentFriendRequestsForUser(userId) {
        try {
            let res = await api.get(`/api/friendrequests/user/${userId}/sent`)
            let requests = res.data.map(r => new FriendRequestWithReceiver(r))
            return requests
        } catch (error) {
            console.error(`Error getting friend requests: `, error)
            throw error
        }
    }

    async getReceivedFriendRequestsForUser(userId) {
        try {
            let res = await api.get(`/api/friendrequests/user/${userId}/received`)
            let requests = res.data.map(r => new FriendRequestWithSender(r))
            console.log(requests)
            return requests
        } catch (error) {
            console.error(`Error getting friend requests: `, error)
            throw error
        }
    }

    async searchUsers(query) {
        try {
            const res = await api.get(`/api/account/search/${query}`)
            return res.data
        } catch (error) {
            console.error(`Error searching users with query: ${query}`, error)
            throw error
        }
    }
}

export const friendsService = new FriendsService()