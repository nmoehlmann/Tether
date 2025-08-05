export default class Server {
    constructor(data) {
        this.id = data.id
        this.name = data.name
        this.inviteOnly = data.inviteOnly
        this.heroImgUrl = data.heroImgUrl || data.HeroImgUrl || data.heroimgurl
        this.iconImgUrl = data.iconImgUrl || data.IconImgUrl || data.iconimgurl
    }
}