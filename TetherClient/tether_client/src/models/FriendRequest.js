import Account from "./Account";

export default class FriendRequest {
    constructor(data = {}) {
        this.id = data.id;
        this.senderId = data.sender_id;
        this.receiverId = data.receiver_id;
    }
}

export class FriendRequestWithSender extends FriendRequest {
    constructor(data = {}) {
        super(data)
        this.sender = data.sender ? new Account(data.sender) : null
    }
}

export class FriendRequestWithReceiver extends FriendRequest {
    constructor(data = {}) {
        super(data)
        this.receiver = data.receiver ? new Account(data.receiver) : null
    }
}