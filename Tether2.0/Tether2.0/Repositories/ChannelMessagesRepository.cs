using Npgsql;
using Tether2._0.Models;
using System.Collections.Generic;

namespace Tether2._0.Repositories
{
    public class ChannelMessagesRepository
    {
        private readonly string _connStr;

        public ChannelMessagesRepository()
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
        }
        
        // Messages are kinda lengthy (lots of properties) so helper function to read them out.
        private ChannelMessage ReadMessage(NpgsqlDataReader reader)
        {
            return new ChannelMessage
            {
                Id = reader.GetInt32(reader.GetOrdinal("id")),
                ChannelId = reader.GetInt32(reader.GetOrdinal("channel_id")),
                SenderId = reader.GetInt32(reader.GetOrdinal("sender_id")),
                Content = reader["content"] as string ?? string.Empty,
                EmbedUrl = reader["embed_url"] as string,
                EmbedType = reader["embed_type"] as string,
                EmbedTitle = reader["embed_title"] as string,
                SentAt = reader.GetDateTime(reader.GetOrdinal("sent_at"))
            };
        }

        private ChannelMessageWithSender ReadMessageWithSender(NpgsqlDataReader reader)
        {
            return new ChannelMessageWithSender
            {
                Id = reader.GetInt32(reader.GetOrdinal("id")),
                ChannelId = reader.GetInt32(reader.GetOrdinal("channel_id")),
                SenderId = reader.GetInt32(reader.GetOrdinal("sender_id")),
                Content = reader["content"] as string ?? string.Empty,
                EmbedUrl = reader["embed_url"] as string,
                EmbedType = reader["embed_type"] as string,
                EmbedTitle = reader["embed_title"] as string,
                SentAt = reader.GetDateTime(reader.GetOrdinal("sent_at")),
                Sender = new Account
                {
                    Id = reader.GetInt32(reader.GetOrdinal("sender_account_id")),
                    Name = reader.IsDBNull(reader.GetOrdinal("sender_name")) ? null : reader.GetString(reader.GetOrdinal("sender_name")),
                    Username = reader.IsDBNull(reader.GetOrdinal("sender_username")) ? null : reader.GetString(reader.GetOrdinal("sender_username")),
                    Email = reader.IsDBNull(reader.GetOrdinal("sender_email")) ? null : reader.GetString(reader.GetOrdinal("sender_email")),
                    Birthday = reader.IsDBNull(reader.GetOrdinal("sender_birthday")) ? null : reader.GetString(reader.GetOrdinal("sender_birthday")),
                    ProfilePictureUrl = reader.IsDBNull(reader.GetOrdinal("sender_profile_picture_url")) ? null : reader.GetString(reader.GetOrdinal("sender_profile_picture_url")),
                    // Don't include password for security
                    Password = null
                }
            };
        }

        public ChannelMessage CreateMessage(ChannelMessage message)
        {
            string sql = @"
                INSERT INTO channel_messages (channel_id, sender_id, content, embed_url, embed_type, embed_title)
                VALUES (@channel_id, @sender_id, @content, @embed_url, @embed_type, @embed_title)
                RETURNING id, channel_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@channel_id", message.ChannelId);
            cmd.Parameters.AddWithValue("@sender_id", message.SenderId);
            cmd.Parameters.AddWithValue("@content", message.Content ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_url", message.EmbedUrl ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_type", message.EmbedType ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_title", message.EmbedTitle ?? (object)DBNull.Value);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return ReadMessage(reader);
            }
            return null;
        }

        // New method that returns message with sender information
        public ChannelMessageWithSender CreateMessageWithSender(ChannelMessage message)
        {
            string sql = @"
                WITH inserted_message AS (
                    INSERT INTO channel_messages (channel_id, sender_id, content, embed_url, embed_type, embed_title)
                    VALUES (@channel_id, @sender_id, @content, @embed_url, @embed_type, @embed_title)
                    RETURNING id, channel_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
                )
                SELECT 
                    cm.id, 
                    cm.channel_id, 
                    cm.sender_id, 
                    cm.content, 
                    cm.embed_url, 
                    cm.embed_type, 
                    cm.embed_title, 
                    cm.sent_at,
                    a.id as sender_account_id,
                    a.name as sender_name,
                    a.username as sender_username,
                    a.email as sender_email,
                    a.birthday as sender_birthday,
                    a.profile_picture_url as sender_profile_picture_url
                FROM inserted_message cm
                JOIN accounts a ON cm.sender_id = a.id
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@channel_id", message.ChannelId);
            cmd.Parameters.AddWithValue("@sender_id", message.SenderId);
            cmd.Parameters.AddWithValue("@content", message.Content ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_url", message.EmbedUrl ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_type", message.EmbedType ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_title", message.EmbedTitle ?? (object)DBNull.Value);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return ReadMessageWithSender(reader);
            }
            return null;
        }

        public ChannelMessage GetMessageById(int id)
        {
            string sql = @"
                SELECT id, channel_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
                FROM channel_messages
                WHERE id = @id
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return ReadMessage(reader);
            }
            return null;
        }

        public IEnumerable<ChannelMessageWithSender> GetMessagesForChannel(int channelId)
        {
            var messages = new List<ChannelMessageWithSender>();
            string sql = @"
                SELECT 
	                cm.id, 
	                cm.channel_id, 
	                cm.sender_id, 
	                cm.content, 
	                cm.embed_url, 
	                cm.embed_type, 
	                cm.embed_title, 
	                cm.sent_at,
	                a.id as sender_account_id,
	                a.name as sender_name,
	                a.username as sender_username,
	                a.email as sender_email,
	                a.birthday as sender_birthday,
	                a.profile_picture_url as sender_profile_picture_url
                FROM channel_messages cm
                JOIN accounts a ON cm.sender_id = a.id
                WHERE cm.channel_id = @channelId
                ORDER BY cm.sent_at
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@channelId", channelId);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                messages.Add(ReadMessageWithSender(reader));
            }
            return messages;
        }

        public ChannelMessage UpdateMessage(ChannelMessage message)
        {
            string sql = @"
                UPDATE channel_messages
                SET content = @content,
                    embed_url = @embed_url,
                    embed_type = @embed_type,
                    embed_title = @embed_title
                WHERE id = @id
                RETURNING id, channel_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", message.Id);
            cmd.Parameters.AddWithValue("@content", message.Content ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_url", message.EmbedUrl ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_type", message.EmbedType ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_title", message.EmbedTitle ?? (object)DBNull.Value);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return ReadMessage(reader);
            }
            return null;
        }

        public bool DeleteMessage(int id)
        {
            string sql = "DELETE FROM channel_messages WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);
            int affected = cmd.ExecuteNonQuery();
            return affected > 0;
        }
    }
}