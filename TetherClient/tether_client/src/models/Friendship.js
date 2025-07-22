import Account from "./Account";

export default class Friendship {
    constructor(data) {
        this.id = data.friendship_id;
        this.userOneId = data.user_one_id;
        this.userTwoId = data.user_two_id;
    }
}

export class FriendshipWithFriend extends Friendship{
    constructor(data) {
        super(data)
        this.friend = data.friend ? new Account(data.friend) : null
    }
}