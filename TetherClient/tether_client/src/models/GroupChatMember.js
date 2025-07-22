export default class GroupChatMember {
    constructor(data) {
        this.id = data.id;
        this.userId = data.user_id;
        this.groupChatId = data.group_chat_id;
    }
}