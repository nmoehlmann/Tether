export default class ServerMember {
    constructor(data) {
        this.id = data.id
        this.userId = data.userId
        this.serverId = data.serverId
        this.isAdmin = data.isAdmin
        this.isModerator = data.isModerator
        this.joinDate = data.joinDate
    }
}