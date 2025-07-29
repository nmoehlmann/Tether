using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Npgsql;
using Tether2._0.Hubs;
using Tether2._0.Models;
using Tether2._0.Services;
using System.Collections.Generic;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/voicechannels")]
    public class VoiceChannelsController : ControllerBase
    {
        private readonly ChannelsService _channelsService;
        private readonly IHubContext<ChatHub> _hubContext;

        public VoiceChannelsController(ChannelsService channelsService, IHubContext<ChatHub> hubContext)
        {
            _channelsService = channelsService;
            _hubContext = hubContext;
        }

        // Get all voice channels for a server
        [HttpGet("server/{serverId}")]
        public ActionResult<IEnumerable<Channel>> GetVoiceChannelsForServer(int serverId)
        {
            try
            {
                var channels = _channelsService.GetChannelsForServer(serverId);
                var voiceChannels = ((IEnumerable<Channel>)channels).Where(c => c.Type == "voice");
                return Ok(voiceChannels);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Create a new voice channel
        [HttpPost]
        public ActionResult<Channel> CreateVoiceChannel([FromBody] Channel channel)
        {
            try
            {
                // Force the type to be voice
                channel.Type = "voice";
                var created = _channelsService.CreateChannel(channel);
                return Ok(created);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Get voice channel by ID
        [HttpGet("{id}")]
        public ActionResult<Channel> GetVoiceChannelById(int id)
        {
            try
            {
                var channel = _channelsService.GetChannelById(id);
                if (channel == null || ((Channel)channel).Type != "voice")
                    return NotFound();
                return Ok(channel);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Update a voice channel
        [HttpPut("{id}")]
        public ActionResult<Channel> UpdateVoiceChannel(int id, [FromBody] Channel channel)
        {
            try
            {
                channel.Id = id;
                channel.Type = "voice"; // Ensure it remains a voice channel
                var updated = _channelsService.UpdateChannel(channel);
                if (updated == null)
                    return NotFound();
                return Ok(updated);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Delete a voice channel
        [HttpDelete("{id}")]
        public ActionResult DeleteVoiceChannel(int id)
        {
            try
            {
                // First, disconnect all users from the voice channel
                _hubContext.Clients.Group($"voice_channel_{id}").SendAsync("VoiceChannelDeleted", id);
                
                var deleted = _channelsService.DeleteChannel(id);
                if (!deleted)
                    return NotFound();
                return Ok();
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }
    }
}