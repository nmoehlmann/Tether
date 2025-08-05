import Server from '../models/Server'
import {api} from './AxiosService'

class ServersService {
    async createServer(serverData, userId) {
        try {
            let res = await api.post(`/api/servers`, serverData)
            // makes creator a member of new server
            let newServer = res.data
            await api.post(`/api/servermembers`, {
                userid: userId,
                serverid: newServer.id,
                isadmin: true,
                ismoderator: true
            })
            // makes a general text channel for new server
            await api.post(`/api/channels`, {
                server_id: newServer.id,
                name: "general",
                isprivate: false,
                type: "text"
            })
            return newServer
        } catch (error) {
            console.error(`Failed to create server`, error)
            throw error
        }
    }

    async getServersForUser(userId) {
        try {
            let res = await api.get(`/api/servers/user/${userId}`)
            let servers = res.data.map(s => new Server(s))
            return servers
        } catch (error) {
            console.error('Failed to get servers for user: ' + userId + 
                'with error: ' + error.message)
        }
    }

    async deleteServer(serverId) {
        try {
            await api.delete(`/api/servers/${serverId}`)
        } catch (error) {
            console.error('Failed to delete server', error)
            throw error
        }
    }

    async getAllServers() {
        try {
            let res = await api.get(`/api/servers`)
            let servers = res.data.map(s => new Server(s))
            return servers
        } catch (error) {
            console.error('Failed to get all servers', error)
            throw error
        }
    }
}

export const serversService = new ServersService()