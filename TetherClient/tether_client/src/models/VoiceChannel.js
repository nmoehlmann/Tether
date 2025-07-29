/**
 * Voice Channel Model
 * Represents a voice channel in the Tether application
 */
class VoiceChannel {
  constructor(data = {}) {
    this.id = data.id || data.Id || null;
    this.name = data.name || data.Name || '';
    this.serverId = data.server_id || data.ServerId || data.serverId || null;
    this.isPrivate = data.isPrivate || data.IsPrivate || false;
    this.type = data.type || data.Type || 'voice';
    this.participants = data.participants || data.Participants || [];
    this.createdAt = data.createdAt || data.CreatedAt || new Date();
    this.isActive = data.isActive || data.IsActive || false;
  }

  /**
   * Convert to plain object for API calls
   */
  toApiObject() {
    return {
      id: this.id,
      name: this.name,
      server_id: this.serverId,
      isPrivate: this.isPrivate,
      type: this.type
    };
  }

  /**
   * Check if this voice channel is active (has participants)
   */
  get hasParticipants() {
    return this.participants && this.participants.length > 0;
  }

  /**
   * Get participant count
   */
  get participantCount() {
    return this.participants ? this.participants.length : 0;
  }

  /**
   * Add a participant to the channel
   */
  addParticipant(userId) {
    if (!this.participants.includes(userId)) {
      this.participants.push(userId);
    }
  }

  /**
   * Remove a participant from the channel
   */
  removeParticipant(userId) {
    this.participants = this.participants.filter(id => id !== userId);
  }

  /**
   * Check if a user is a participant
   */
  hasParticipant(userId) {
    return this.participants.includes(userId);
  }
}

export default VoiceChannel;
