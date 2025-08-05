using Npgsql;
using Tether2._0.Models;
using System.Collections.Generic;

namespace Tether2._0.Repositories
{
    public class GroupMessagesRepository
    {
        private readonly string _connStr;

        public GroupMessagesRepository()
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
        }

        private GroupMessage ReadMessage(NpgsqlDataReader reader)
        {
            return new GroupMessage
            {
                Id = reader.GetInt32(reader.GetOrdinal("id")),
                GroupChatId = reader.GetInt32(reader.GetOrdinal("group_chat_id")),
                SenderId = reader.GetInt32(reader.GetOrdinal("sender_id")),
                Content = reader["content"] as string ?? string.Empty,
                EmbedUrl = reader["embed_url"] as string,
                EmbedType = reader["embed_type"] as string,
                EmbedTitle = reader["embed_title"] as string,
                SentAt = reader.GetDateTime(reader.GetOrdinal("sent_at"))
            };
        }

        private GroupMessageWithSender ReadMessageWithSender(NpgsqlDataReader reader)
        {
            return new GroupMessageWithSender
            {
                Id = reader.GetInt32(reader.GetOrdinal("id")),
                GroupChatId = reader.GetInt32(reader.GetOrdinal("group_chat_id")),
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

        public GroupMessage CreateMessage(GroupMessage message)
        {
            string sql = @"
                INSERT INTO group_messages (group_chat_id, sender_id, content, embed_url, embed_type, embed_title)
                VALUES (@group_chat_id, @sender_id, @content, @embed_url, @embed_type, @embed_title)
                RETURNING id, group_chat_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@group_chat_id", message.GroupChatId);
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
        public GroupMessageWithSender CreateMessageWithSender(GroupMessage message)
        {
            string sql = @"
                WITH inserted_message AS (
                    INSERT INTO group_messages (group_chat_id, sender_id, content, embed_url, embed_type, embed_title)
                    VALUES (@group_chat_id, @sender_id, @content, @embed_url, @embed_type, @embed_title)
                    RETURNING id, group_chat_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
                )
                SELECT 
                    gm.id, 
                    gm.group_chat_id, 
                    gm.sender_id, 
                    gm.content, 
                    gm.embed_url, 
                    gm.embed_type, 
                    gm.embed_title, 
                    gm.sent_at,
                    a.id as sender_account_id,
                    a.name as sender_name,
                    a.username as sender_username,
                    a.email as sender_email,
                    a.birthday as sender_birthday,
                    a.profile_picture_url as sender_profile_picture_url
                FROM inserted_message gm
                JOIN accounts a ON gm.sender_id = a.id
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@group_chat_id", message.GroupChatId);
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

        public GroupMessage GetMessageById(int id)
        {
            string sql = @"
                SELECT id, group_chat_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
                FROM group_messages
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

        public IEnumerable<GroupMessageWithSender> GetMessagesForGroupChat(int groupChatId)
        {
            var messages = new List<GroupMessageWithSender>();
            string sql = @"
                SELECT 
	                gm.id, 
	                gm.group_chat_id, 
	                gm.sender_id, 
	                gm.content, 
	                gm.embed_url, 
	                gm.embed_type, 
	                gm.embed_title, 
	                gm.sent_at,
	                a.id as sender_account_id,
	                a.name as sender_name,
	                a.username as sender_username,
	                a.email as sender_email,
	                a.birthday as sender_birthday,
	                a.profile_picture_url as sender_profile_picture_url
                FROM group_messages gm
                JOIN accounts a ON gm.sender_id = a.id
                WHERE gm.group_chat_id = @groupChatId
                ORDER BY gm.sent_at
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@groupChatId", groupChatId);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                messages.Add(ReadMessageWithSender(reader));
            }
            return messages;
        }

        public GroupMessage UpdateMessage(GroupMessage message)
        {
            string sql = @"
                UPDATE group_messages
                SET content = @content,
                    embed_url = @embed_url,
                    embed_type = @embed_type,
                    embed_title = @embed_title
                WHERE id = @id
                RETURNING id, group_chat_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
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
            string sql = "DELETE FROM group_messages WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);
            int affected = cmd.ExecuteNonQuery();
            return affected > 0;
        }
    }
}