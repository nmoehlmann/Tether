import { api } from './AxiosService';
import VoiceChannel from '../models/VoiceChannel';

class VoiceChannelsService {
    /**
     * Get voice channels for a server
     */
    async getVoiceChannelsForServer(serverId) {
        try {
            const response = await api.get(`/api/voicechannels/server/${serverId}`);
            return response.data.map(channel => new VoiceChannel(channel));
        } catch (error) {
            console.error(`Failed to get voice channels for server ${serverId}:`, error.message);
            throw error;
        }
    }

    /**
     * Create a new voice channel
     */
    async createVoiceChannel(channelData) {
        try {
            const response = await api.post('/api/voicechannels', {
                name: channelData.name,
                server_id: channelData.serverId,
                isPrivate: channelData.isPrivate,
                type: 'voice'
            });
            return new VoiceChannel(response.data);
        } catch (error) {
            console.error('Failed to create voice channel:', error.message);
            throw error;
        }
    }

    /**
     * Get a specific voice channel
     */
    async getVoiceChannel(voiceChannelId) {
        try {
            const response = await api.get(`/api/voicechannels/${voiceChannelId}`);
            return new VoiceChannel(response.data);
        } catch (error) {
            console.error(`Failed to get voice channel ${voiceChannelId}:`, error.message);
            throw error;
        }
    }

    /**
     * Update a voice channel
     */
    async updateVoiceChannel(voiceChannelId, updateData) {
        try {
            const response = await api.put(`/api/voicechannels/${voiceChannelId}`, {
                name: updateData.name,
                isPrivate: updateData.isPrivate
            });
            return new VoiceChannel(response.data);
        } catch (error) {
            console.error(`Failed to update voice channel ${voiceChannelId}:`, error.message);
            throw error;
        }
    }

    /**
     * Delete a voice channel
     */
    async deleteVoiceChannel(voiceChannelId) {
        try {
            await api.delete(`/api/voicechannels/${voiceChannelId}`);
            console.log(`Voice channel ${voiceChannelId} deleted successfully`);
        } catch (error) {
            console.error(`Failed to delete voice channel ${voiceChannelId}:`, error.message);
            throw error;
        }
    }
}

export const voiceChannelsService = new VoiceChannelsService();
export default VoiceChannelsService;
