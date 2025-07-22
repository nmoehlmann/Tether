export default class Channel {
    constructor(data) {
        this.id = data.id
        this.serverId = data.server_id
        this.name = data.name
        this.isPrivate = data.isPrivate
        this.type = data.type
    }
}