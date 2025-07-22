export default class Account {
    constructor(data) {
        this.id = data.id
        this.displayName = data.name
        this.email = data.email
        this.username = data.username
        this.birthday = data.birthday
        this.password = data.password
    }
}