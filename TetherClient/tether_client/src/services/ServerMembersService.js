import {api} from './AxiosService'
import ServerMember from '../models/ServerMember'

class ServerMembersService {
    async joinServer(serverId, userId) {
        try {
            let res = await api.post(`/api/servermembers`, {
                userid: userId,
                serverid: serverId,
                isadmin: false,
                ismoderator: false
            })
            return res.data
        } catch (err) {
            console.error('Failed to join server', err)
            throw err
        }
    }

    async leaveServer(serverId, userId) {
        try {
            // Use query parameters to find and delete the membership
            let memberRemoved = await api.delete(`/api/servermembers/server/${serverId}/user/${userId}`)
            return memberRemoved
        } catch (err) {
            console.error('Failed to remove member', err)
            throw err
        }
    }

    async getServerMember(serverId, userId) {
        try {
            const res = await api.get(`/api/servermembers/server/${serverId}/user/${userId}`)
            return new ServerMember(res.data)
        } catch (err) {
            console.error('Failed to get server member', err)
            throw err
        }
    }
}

export const serverMembersService = new ServerMembersService()