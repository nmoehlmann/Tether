import Account from './Account';

export default class DirectMessageThread {
    constructor(data) {
        this.id = data.id;
        this.userOneId = data.userOneId;
        this.userTwoId = data.userTwoId;
    }
}

export class DirectMessageThreadWithParticipant extends DirectMessageThread {
    constructor(data) {
        super(data);
        this.otherParticipant = data.otherParticipant ? new Account(data.otherParticipant) : null;
    }
}