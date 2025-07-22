import Account from "./Account";

export default class ChannelMessage {
    constructor(data) {
        this.id = data.id;
        this.channelId = data.channelId;
        this.senderId = data.senderId;
        this.content = data.content;
        this.embedUrl = data.embedUrl;
        this.embedType = data.embedType;
        this.embedTitle = data.embedTitle;
        this.sentAt = data.sentAt;
    }
}

export class ChannelMessageWithSender extends ChannelMessage {
    constructor(data) {
        super(data);
        this.sender = data.sender ? new Account(data.sender) : null;
    }
}