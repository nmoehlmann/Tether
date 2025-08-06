import { api } from './AxiosService'
import Account from '../models/Account'
import { authService } from './AuthService'

class FileUploadService {
    async uploadProfilePicture(userId, file) {
        try {
            // Create FormData for file upload
            const formData = new FormData()
            formData.append('file', file)

            // Upload the file - use the correct AccountsController endpoint
            const response = await api.post(`/api/account/profile-picture`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            })

            console.log('Upload response:', response.data)

            // Get the profile picture URL from the response
            const { profilePictureUrl } = response.data
            
            console.log('Profile picture URL from server:', profilePictureUrl)
            
            // Update the current user's profile picture URL
            const currentUser = authService.getCurrentUser()
            if (currentUser && currentUser.id === userId) {
                const updatedUser = new Account({
                    ...currentUser,
                    profilePictureUrl: profilePictureUrl
                })
                console.log('Updated user object:', updatedUser)
                authService.updateUserData(updatedUser)
                return updatedUser
            }
            
            // If not current user, still return updated user object
            return new Account({
                id: userId,
                profilePictureUrl: profilePictureUrl
            })
        } catch (error) {
            console.error('Failed to upload profile picture:', error)
            
            // Handle specific error responses
            if (error.response?.status === 400) {
                throw new Error(error.response.data?.message || 'Invalid file. Please check file size and format.')
            } else if (error.response?.status === 413) {
                throw new Error('File is too large. Maximum size is 5MB.')
            } else if (error.response?.status === 415) {
                throw new Error('File type not supported. Please use JPG, PNG, or GIF.')
            } else {
                throw new Error('Failed to upload profile picture. Please try again.')
            }
        }
    }

    async deleteProfilePicture(userId) {
        try {
            const response = await api.delete(`/api/account/profile-picture`)
            
            console.log('Delete response:', response.data)
            
            // Update the current user's profile picture URL to null
            const currentUser = authService.getCurrentUser()
            if (currentUser && currentUser.id === userId) {
                const updatedUser = new Account({
                    ...currentUser,
                    profilePictureUrl: null
                })
                console.log('Updated user object after delete:', updatedUser)
                authService.updateUserData(updatedUser)
                return updatedUser
            }
            
            // If not current user, still return updated user object
            return new Account({
                id: userId,
                profilePictureUrl: null
            })
        } catch (error) {
            console.error('Failed to delete profile picture:', error)
            
            if (error.response?.status === 404) {
                throw new Error('Profile picture not found.')
            } else {
                throw new Error('Failed to delete profile picture. Please try again.')
            }
        }
    }

    /**
     * Get the full URL for a profile picture
     * @param {string} profilePictureUrl - The relative URL from the database
     * @returns {string|null} - The full URL or null if no picture
     */
    getProfilePictureUrl(profilePictureUrl) {
        if (!profilePictureUrl) return null
        
        const baseUrl = process.env.REACT_APP_API_BASE_URL || 'https://tether-nm.com:7136'
        return `${baseUrl}${profilePictureUrl}`
    }

    /**
     * Get user's profile picture URL
     * @param {Object} user - User object with profilePictureUrl property
     * @returns {string|null} - The full URL or null if no picture
     */
    getUserProfilePictureUrl(user) {
        return this.getProfilePictureUrl(user?.profilePictureUrl)
    }

    /**
     * Get the full URL for a server icon
     * @param {string} iconImgUrl - The relative URL from the database
     * @returns {string|null} - The full URL or null if no icon
     */
    getServerIconUrl(iconImgUrl) {
        if (!iconImgUrl) return null
        
        const baseUrl = process.env.REACT_APP_API_BASE_URL || 'https://tether-nm.com:7136'
        return `${baseUrl}${iconImgUrl}`
    }

    /**
     * Get server's icon URL
     * @param {Object} server - Server object with iconImgUrl property
     * @returns {string|null} - The full URL or null if no icon
     */
    getServerIconImageUrl(server) {
        return this.getServerIconUrl(server?.iconImgUrl)
    }

    /**
     * Get the full URL for a server hero image
     * @param {string} heroImgUrl - The relative URL from the database
     * @returns {string|null} - The full URL or null if no hero image
     */
    getServerHeroUrl(heroImgUrl) {
        if (!heroImgUrl) return null
        
        const baseUrl = process.env.REACT_APP_API_BASE_URL || 'https://tether-nm.com:7136'
        return `${baseUrl}${heroImgUrl}`
    }

    /**
     * Get server's hero image URL
     * @param {Object} server - Server object with heroImgUrl property
     * @returns {string|null} - The full URL or null if no hero image
     */
    getServerHeroImageUrl(server) {
        return this.getServerHeroUrl(server?.heroImgUrl)
    }

    async uploadServerHeroImage(serverId, file) {
        try {
            // Create FormData for file upload
            const formData = new FormData()
            formData.append('file', file)

            // Upload the file to the server hero image endpoint
            const response = await api.post(`/api/servers/${serverId}/hero-image`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            })

            console.log('Server hero image upload response:', response.data)

            // Get the hero image URL from the response
            const { heroImageUrl } = response.data
            
            console.log('Server hero image URL from server:', heroImageUrl)
            
            return {
                success: true,
                heroImageUrl: heroImageUrl,
                message: 'Hero image uploaded successfully'
            }
        } catch (error) {
            console.error('Failed to upload server hero image:', error)
            return {
                success: false,
                message: error.response?.data || 'Failed to upload hero image'
            }
        }
    }

    async uploadServerIconImage(serverId, file) {
        try {
            // Create FormData for file upload
            const formData = new FormData()
            formData.append('file', file)

            // Upload the file to the server icon image endpoint
            const response = await api.post(`/api/servers/${serverId}/icon-image`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            })

            console.log('Server icon image upload response:', response.data)

            // Get the icon image URL from the response
            const { iconImageUrl } = response.data
            
            console.log('Server icon image URL from server:', iconImageUrl)
            
            return {
                success: true,
                iconImageUrl: iconImageUrl,
                message: 'Icon image uploaded successfully'
            }
        } catch (error) {
            console.error('Failed to upload server icon image:', error)
            return {
                success: false,
                message: error.response?.data || 'Failed to upload icon image'
            }
        }
    }
}

export const fileUploadService = new FileUploadService()
