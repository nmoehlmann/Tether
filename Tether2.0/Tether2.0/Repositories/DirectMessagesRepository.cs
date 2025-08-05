using Npgsql;
using Tether2._0.Models;
using System.Collections.Generic;

namespace Tether2._0.Repositories
{
    public class DirectMessagesRepository
    {
        private readonly string _connStr;

        public DirectMessagesRepository()
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
        }

        private DirectMessage ReadMessage(NpgsqlDataReader reader)
        {
            return new DirectMessage
            {
                Id = reader.GetInt32(reader.GetOrdinal("id")),
                ThreadId = reader.GetInt32(reader.GetOrdinal("direct_message_thread_id")),
                SenderId = reader.GetInt32(reader.GetOrdinal("sender_id")),
                Content = reader["content"] as string ?? string.Empty,
                EmbedUrl = reader["embed_url"] as string,
                EmbedType = reader["embed_type"] as string,
                EmbedTitle = reader["embed_title"] as string,
                SentAt = reader.GetDateTime(reader.GetOrdinal("sent_at"))
            };
        }

        private DirectMessageWithSender ReadMessageWithSender(NpgsqlDataReader reader)
        {
            return new DirectMessageWithSender
            {
                Id = reader.GetInt32(reader.GetOrdinal("id")),
                ThreadId = reader.GetInt32(reader.GetOrdinal("direct_message_thread_id")),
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

        public DirectMessage CreateMessage(DirectMessage message)
        {
            string sql = @"
                INSERT INTO direct_messages (direct_message_thread_id, sender_id, content, embed_url, embed_type, embed_title)
                VALUES (@direct_message_thread_id, @sender_id, @content, @embed_url, @embed_type, @embed_title)
                RETURNING id, direct_message_thread_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@direct_message_thread_id", message.ThreadId);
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

        public DirectMessageWithSender CreateMessageWithSender(DirectMessage message)
        {
            string sql = @"
                WITH inserted_message AS (
                    INSERT INTO direct_messages (direct_message_thread_id, sender_id, content, embed_url, embed_type, embed_title)
                    VALUES (@direct_message_thread_id, @sender_id, @content, @embed_url, @embed_type, @embed_title)
                    RETURNING id, direct_message_thread_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
                )
                SELECT 
                    dm.id, 
                    dm.direct_message_thread_id, 
                    dm.sender_id, 
                    dm.content, 
                    dm.embed_url, 
                    dm.embed_type, 
                    dm.embed_title, 
                    dm.sent_at,
                    a.id as sender_account_id,
                    a.name as sender_name,
                    a.username as sender_username,
                    a.email as sender_email,
                    a.birthday as sender_birthday,
                    a.profile_picture_url as sender_profile_picture_url
                FROM inserted_message dm
                JOIN accounts a ON dm.sender_id = a.id
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@direct_message_thread_id", message.ThreadId);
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

        public DirectMessage GetMessageById(int id)
        {
            string sql = @"
                SELECT id, direct_message_thread_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
                FROM direct_messages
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

        public IEnumerable<DirectMessageWithSender> GetMessagesForThread(int threadId)
        {
            var messages = new List<DirectMessageWithSender>();
            string sql = @"
                SELECT 
                    dm.id, 
                    dm.direct_message_thread_id, 
                    dm.sender_id, 
                    dm.content, 
                    dm.embed_url, 
                    dm.embed_type, 
                    dm.embed_title, 
                    dm.sent_at,
                    a.id as sender_account_id,
                    a.name as sender_name,
                    a.username as sender_username,
                    a.email as sender_email,
                    a.birthday as sender_birthday,
                    a.profile_picture_url as sender_profile_picture_url
                FROM direct_messages dm
                JOIN accounts a ON dm.sender_id = a.id
                WHERE dm.direct_message_thread_id = @thread_id
                ORDER BY dm.sent_at
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@thread_id", threadId);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                messages.Add(ReadMessageWithSender(reader));
            }
            return messages;
        }

        public DirectMessage UpdateMessage(DirectMessage message)
        {
            string sql = @"
                UPDATE direct_messages
                SET content = @content,
                    embed_url = @embed_url,
                    embed_type = @embed_type,
                    embed_title = @embed_title
                WHERE id = @id
                RETURNING id, direct_message_thread_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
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
            string sql = "DELETE FROM direct_messages WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);
            int affected = cmd.ExecuteNonQuery();
            return affected > 0;
        }
    }
}