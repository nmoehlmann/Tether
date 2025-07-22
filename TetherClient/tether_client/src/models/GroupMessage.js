import Account from "./Account"

export default class GroupMessage {
    constructor(data) {
        this.id = data.id
        this.senderId = data.senderId
        this.groupChatId = data.groupChatId
        this.content = data.content
        this.embedUrl = data.embedUrl
        this.embedType = data.embedType
        this.embedTitle = data.embedTitle
        this.sentAt = data.sentAt
    }
}

export class GroupMessageWithSender extends GroupMessage {
    constructor(data) {
        super(data)
        this.sender = data.sender ? new Account(data.sender) : null
    }
}