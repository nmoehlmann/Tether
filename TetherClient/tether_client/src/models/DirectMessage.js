import Account from "./Account";

export default class DirectMessage {
    constructor(data) {
        this.id = data.id;
        this.threadId = data.threadId;
        this.senderId = data.senderId;
        this.content = data.content;
        this.embedUrl = data.embedUrl;
        this.embedType = data.embedType;
        this.embedTitle = data.embedTitle;
        this.sentAt = data.sentAt;
    }
}

export class DirectMessageWithSender extends DirectMessage {
    constructor(data) {
        super(data);
        this.sender = data.sender ? new Account(data.sender) : null;
    }
}