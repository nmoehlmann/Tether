export default class Account {
    constructor(data) {
        this.id = data.id || data.Id
        this.displayName = data.name || data.Name || data.displayName
        this.email = data.email
        this.username = data.username || data.Username
        this.birthday = data.birthday
        this.password = data.password
        this.profilePictureUrl = data.profilePictureUrl || data.profile_picture_url
    }
}