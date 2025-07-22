import Server from '../models/Server'
import {api} from './AxiosService'

class ServersService {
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

}

export const serversService = new ServersService()